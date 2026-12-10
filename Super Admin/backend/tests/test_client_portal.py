import time

import pytest
from sqlalchemy import insert, select

from api import app
from auth import Actor, actor
from db import client_invites, client_members, client_records, engine, transaction

SUPPORT = {
    "subject": "Connect our phone line",
    "category": "Integration",
    "priority": "Normal",
    "message": "Please help configure our approved phone line.",
}
CAMPAIGN = {
    "name": "Appointment reminders",
    "purpose": "Appointment reminders",
    "language": "Sinhala",
    "audience": "Consenting appointment holders",
    "instructions": "Confirm the appointment time and offer a staff handover.",
}


async def member(org, subject, role="viewer"):
    async with transaction() as conn:
        iid = "inv-" + org + subject
        await conn.execute(
            insert(client_invites).values(
                id=iid,
                org_id=org,
                org_name="Company " + org,
                name="Member",
                email=subject + "@example.com",
                title="",
                role=role,
                state="accepted",
                delivery="sent",
                generation=1,
                created=time.time(),
                updated=time.time(),
                expires=time.time() + 60,
                created_by="platform",
                ttl_hours=48,
            )
        )
        await conn.execute(
            insert(client_members).values(
                org_id=org, subject=subject, role=role, invite_id=iid, created=time.time()
            )
        )


@pytest.mark.asyncio
async def test_local_workspace_never_exposes_real_company(client):
    await member("bank", "user")
    result = await client.get("/v1/client-portal/workspaces")
    assert [r["id"] for r in result.json()["items"]] == ["local-client-workspace"]
    assert (await client.get("/v1/client-portal/bank/dashboard")).status_code == 403
    assert (await client.post("/v1/client-portal/bank/support", json=SUPPORT)).status_code == 403


@pytest.mark.asyncio
async def test_local_records_persist_without_calls_or_billing(client):
    for kind, payload in [("support", SUPPORT), ("campaigns", CAMPAIGN)]:
        r = await client.post("/v1/client-portal/local-client-workspace/" + kind, json=payload)
        assert r.status_code == 200, r.text
    r = (await client.get("/v1/client-portal/local-client-workspace/dashboard")).json()
    assert len(r["records"]) == 2
    assert not r["runtime_connected"]
    assert r["metrics"]["credits"] is None
    assert r["calls"] == []
    assert {r["state"] for r in r["records"]} == {"Draft", "Open"}


@pytest.mark.asyncio
async def test_membership_scope_and_viewer_restrictions(client):
    await member("bank", "viewer")
    await member("hotel", "owner", "workspace_admin")
    app.dependency_overrides[actor] = lambda: Actor("viewer")
    try:
        assert [r["id"] for r in (await client.get("/v1/client-portal/workspaces")).json()["items"]] == [
            "bank"
        ]
        result = await client.get("/v1/client-portal/bank/dashboard")
        assert result.status_code == 200
        assert result.json()["members"] == []
        assert (await client.get("/v1/client-portal/hotel/dashboard")).status_code == 403
        assert (await client.post("/v1/client-portal/bank/campaigns", json=CAMPAIGN)).status_code == 403
        assert (await client.post("/v1/client-portal/bank/support", json=SUPPORT)).status_code == 200
        assert (await client.post("/v1/client-portal/hotel/support", json=SUPPORT)).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_admin_roster_and_supervisor_campaign(client):
    await member("bank", "owner", "workspace_admin")
    await member("bank", "manager", "supervisor")
    await member("hotel", "outsider", "workspace_admin")
    app.dependency_overrides[actor] = lambda: Actor("owner")
    try:
        data = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert len(data["members"]) == 2
        assert all(r["email"] != "outsider@example.com" for r in data["members"])
        app.dependency_overrides[actor] = lambda: Actor("manager")
        r = await client.post("/v1/client-portal/bank/campaigns", json=CAMPAIGN)
        assert r.status_code == 200
        assert r.json()["state"] == "Draft"
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_unknown_identity_has_no_workspaces(client):
    app.dependency_overrides[actor] = lambda: Actor("not-invited")
    try:
        assert (await client.get("/v1/client-portal/workspaces")).json()["items"] == []
        assert (await client.get("/v1/client-portal/local-client-workspace/dashboard")).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_injected_state_and_invalid_input_rejected(client):
    base = "/v1/client-portal/local-client-workspace/"
    for kind, data in [
        ("support", {**SUPPORT, "org_id": "bank"}),
        ("campaigns", {**CAMPAIGN, "state": "Running"}),
        ("support", {**SUPPORT, "message": "short"}),
        ("campaigns", {**CAMPAIGN, "purpose": "unrestricted"}),
    ]:
        assert (await client.post(base + kind, json=data)).status_code == 422
    async with engine.connect() as conn:
        assert not (await conn.execute(select(client_records))).all()


@pytest.mark.asyncio
async def test_support_reply_visible_only_to_correct_company_and_admin_gate(client):
    await member("bank", "viewer")
    app.dependency_overrides[actor] = lambda: Actor("viewer")
    try:
        record = (await client.post("/v1/client-portal/bank/support", json=SUPPORT)).json()
        assert (await client.get("/v1/client-support")).status_code == 403
        reply = {"message": "We are reviewing your phone configuration.", "state": "Investigating"}
        assert (await client.post(f"/v1/client-support/{record['id']}/reply", json=reply)).status_code == 403
        app.dependency_overrides.clear()
        assert (await client.post(f"/v1/client-support/{record['id']}/reply", json=reply)).status_code == 200
        app.dependency_overrides[actor] = lambda: Actor("viewer")
        dashboard = (await client.get("/v1/client-portal/bank/dashboard")).json()
        assert dashboard["records"][0]["state"] == "Investigating"
        assert dashboard["records"][0]["payload"]["replies"][0]["message"] == reply["message"]
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_personal_menu_is_scoped_and_preserves_overview(client):
    await member("xyz", "alice")
    await member("xyz", "bob")
    app.dependency_overrides[actor] = lambda: Actor("alice")
    try:
        path = "/v1/client-portal/xyz/"
        assert (
            await client.put(path + "menu-preferences", json={"hidden_pages": ["orders", "tracking"]})
        ).status_code == 200
        prefs = {"widgets": ["metrics"], "metrics": ["leads"]}
        result = await client.put(path + "overview-preferences", json=prefs)
        assert result.json()["hidden_pages"] == ["orders", "tracking"]
        assert (await client.put(path + "menu-preferences", json={"hidden_pages": []})).json()["widgets"] == [
            "metrics"
        ]
        assert (
            await client.put(path + "menu-preferences", json={"hidden_pages": ["settings"]})
        ).status_code == 422
        assert (
            await client.put(path + "menu-preferences", json={"hidden_pages": ["orders", "orders"]})
        ).status_code == 422
        assert (
            await client.put("/v1/client-portal/other/menu-preferences", json={"hidden_pages": []})
        ).status_code == 403
        app.dependency_overrides[actor] = lambda: Actor("bob")
        assert (await client.get(path + "dashboard")).json()["overview_preferences"] is None
        assert (
            await client.put("/v1/client-workspaces/xyz/menu-preferences", json={"hidden_pages": []})
        ).status_code == 403
    finally:
        app.dependency_overrides.clear()
