import pytest
from sqlalchemy import insert
from test_client_portal import CAMPAIGN, SUPPORT, member

from api import app
from auth import Actor, actor
from db import client_records, transaction

PROFILE = {
    "name": "AMW Capital Leasing and Finance PLC",
    "short_name": "AMW Capital",
    "monogram": "AC",
    "departments": [{"id": "loans", "name": "Loans"}, {"id": "care", "name": "Customer care"}],
    "services": [
        {"id": "loan-enquiry", "department_id": "loans", "name": "Loan enquiries"},
        {"id": "complaint", "department_id": "care", "name": "Complaint follow-up"},
    ],
}


async def setup(client):
    assert (await client.put("/v1/client-workspaces/bank", json=PROFILE)).status_code == 200
    await member("bank", "manager", "workspace_admin")
    result = await client.put(
        "/v1/client-workspaces/bank/access/inv-bankmanager",
        json={"mode": "selected", "department_ids": ["loans"], "enabled": True},
    )
    assert result.status_code == 200


@pytest.mark.asyncio
async def test_department_boundary_filters_records_and_services(client):
    await setup(client)
    async with transaction() as conn:
        for i, dept in enumerate(["loans", "care", ""]):
            await conn.execute(
                insert(client_records).values(
                    id=str(i),
                    org_id="bank",
                    kind="support",
                    payload={**SUPPORT, "department_id": dept},
                    state="Open",
                    subject="staff",
                    created=i,
                )
            )
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        result = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert result["workspace"]["name"] == PROFILE["name"]
        assert [r["id"] for r in result["records"]] == ["0"]
        assert [s["id"] for s in result["branding"]["services"]] == ["loan-enquiry"]
        assert [d["id"] for d in result["branding"]["departments"]] == ["loans"]
        assert result["members"] == []
        assert (await client.get("/v1/client-portal/bank/dashboard?department=care")).status_code == 403
        assert (await client.get("/v1/client-workspaces/bank/preview")).status_code == 403
        assert (await client.put("/v1/client-workspaces/bank", json=PROFILE)).status_code == 403
        assert (await client.get("/v1/client-workspaces/bank/access")).status_code == 403
        assert (
            await client.put("/v1/client-workspaces/bank/access/inv-bankmanager", json={"mode": "all"})
        ).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_scoped_writes_require_approved_department_and_service(client):
    await setup(client)
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        for path, body in [("support", SUPPORT), ("campaigns", CAMPAIGN)]:
            base = "/v1/client-portal/bank/" + path
            assert (await client.post(base, json=body)).status_code == 403
            assert (await client.post(base, json={**body, "department_id": "care"})).status_code == 403
            assert (
                await client.post(base, json={**body, "department_id": "loans", "service_id": "complaint"})
            ).status_code == 422
            assert (
                await client.post(base, json={**body, "department_id": "loans", "service_id": "loan-enquiry"})
            ).status_code == 200
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_suspension_and_department_removal_fail_closed(client):
    await setup(client)
    assert (
        await client.put("/v1/client-workspaces/bank", json={**PROFILE, "departments": [], "services": []})
    ).status_code == 200
    app.dependency_overrides[actor] = lambda: Actor("manager")
    result = (await client.get("/v1/client-portal/bank/dashboard")).json()
    assert result["branding"]["departments"] == []
    assert (
        await client.post("/v1/client-portal/bank/support", json={**SUPPORT, "department_id": "loans"})
    ).status_code == 403
    app.dependency_overrides.clear()
    assert (
        await client.put(
            "/v1/client-workspaces/bank/access/inv-bankmanager", json={"mode": "all", "enabled": False}
        )
    ).status_code == 200
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        assert (await client.get("/v1/client-portal/bank/dashboard")).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_invalid_configs_and_cross_company_access_rejected(client):
    await setup(client)
    for config in [
        {**PROFILE, "departments": []},
        {**PROFILE, "logo": "javascript:alert(1)"},
        {**PROFILE, "departments": PROFILE["departments"] * 2},
    ]:
        assert (await client.put("/v1/client-workspaces/bank", json=config)).status_code == 422
    for scope in [
        {"mode": "selected", "department_ids": []},
        {"mode": "selected", "department_ids": ["missing"]},
        {"mode": "all", "department_ids": ["loans"]},
    ]:
        assert (
            await client.put("/v1/client-workspaces/bank/access/inv-bankmanager", json=scope)
        ).status_code == 422
    assert (
        await client.put("/v1/client-workspaces/other/access/inv-bankmanager", json={"mode": "all"})
    ).status_code == 404


@pytest.mark.asyncio
async def test_invitation_scope_saved_before_acceptance(client):
    await setup(client)
    body = {
        "org_id": "bank",
        "org_name": "AMW Capital",
        "name": "Loan manager",
        "email": "loans@example.com",
        "role": "supervisor",
        "department_ids": ["loans"],
    }
    result = await client.post("/v1/client-invitations", json=body)
    assert result.status_code == 200, result.text
    access = (await client.get("/v1/client-workspaces/bank/access")).json()["items"]
    assert next(a for a in access if a["id"] == result.json()["id"])["scope"]["department_ids"] == ["loans"]
    assert (
        await client.post(
            "/v1/client-invitations", json={**body, "email": "other@example.com", "department_ids": ["bad"]}
        )
    ).status_code == 422


@pytest.mark.asyncio
async def test_admin_preview_does_not_create_membership(client):
    await setup(client)
    preview = await client.get("/v1/client-workspaces/bank/preview?department=loans")
    assert preview.status_code == 200
    assert preview.json()["workspace"]["preview"] is True
    assert preview.json()["workspace"]["role"] == "viewer"
    assert (await client.get("/v1/client-portal/bank/dashboard")).status_code == 403


@pytest.mark.asyncio
async def test_scope_is_applied_before_result_limit(client):
    await setup(client)
    async with transaction() as conn:
        await conn.execute(
            insert(client_records),
            [
                dict(
                    id=str(i),
                    org_id="bank",
                    kind="support",
                    payload={**SUPPORT, "department_id": "loans" if i == 0 else "care"},
                    state="Open",
                    subject="staff",
                    created=i,
                )
                for i in range(205)
            ],
        )
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        result = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert [r["id"] for r in result["records"]] == ["0"]
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_company_branding_persists_and_rejects_style_injection(client):
    branded = {
        **PROFILE,
        "brand_enabled": True,
        "brand_color": "#092B55",
        "brand_accent": "#E31B3A",
        "banner_enabled": True,
    }
    assert (await client.put("/v1/client-workspaces/bank", json=branded)).status_code == 200
    result = (await client.get("/v1/client-workspaces/bank/preview")).json()["branding"]
    assert result["brand_color"] == "#092B55" and result["banner_enabled"] is True
    for value in ["red;display:none", "url(https://bad)", "#123"]:
        assert (
            await client.put("/v1/client-workspaces/bank", json={**branded, "brand_color": value})
        ).status_code == 422


@pytest.mark.asyncio
async def test_managed_brand_logo_paths_are_same_origin_and_bounded(client):
    assert (
        await client.put(
            "/v1/client-workspaces/gic", json={**PROFILE, "logo": "/assets/client-branding/gic-1919.png"}
        )
    ).status_code == 200
    for path in [
        "https://example.com/logo.png",
        "//example.com/logo.png",
        "/assets/client-branding/../private.png",
        "/assets/client-branding/x.svg",
        "/assets/client-branding/x.png?redirect=1",
    ]:
        assert (
            await client.put("/v1/client-workspaces/gic", json={**PROFILE, "logo": path})
        ).status_code == 422


@pytest.mark.asyncio
async def test_personal_overview_preferences_are_validated_and_isolated(client):
    await setup(client)
    prefs = {"widgets": ["metrics", "summaries"], "metrics": ["sales", "leads"]}
    preview = "/v1/client-workspaces/bank/overview-preferences"
    assert (await client.put(preview, json=prefs)).status_code == 200
    assert (await client.get("/v1/client-workspaces/bank/preview")).json()["overview_preferences"] == prefs
    assert (await client.put(preview, json={**prefs, "widgets": []})).status_code == 422
    assert (await client.put(preview, json={**prefs, "widgets": ["secrets"]})).status_code == 422
    assert (await client.put(preview, json={**prefs, "metrics": ["sales", "sales"]})).status_code == 422
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        data = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert data["overview_preferences"] is None
        assert (
            await client.put("/v1/client-portal/other/overview-preferences", json=prefs)
        ).status_code == 403
        assert (await client.put(preview, json=prefs)).status_code == 403
        assert (
            await client.put("/v1/client-portal/bank/overview-preferences", json=prefs)
        ).status_code == 200
        data = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert data["overview_preferences"] == prefs
        assert [d["id"] for d in data["branding"]["departments"]] == ["loans"]
    finally:
        app.dependency_overrides.clear()
    await client.put(
        "/v1/client-workspaces/bank/access/inv-bankmanager", json={"mode": "all", "enabled": False}
    )
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        assert (
            await client.put("/v1/client-portal/bank/overview-preferences", json=prefs)
        ).status_code == 403
    finally:
        app.dependency_overrides.clear()
