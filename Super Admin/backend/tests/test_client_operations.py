import pytest
from test_client_portal import member

from api import app
from auth import Actor, actor
from service_playbooks import PLAYBOOKS

PROFILE = {
    "name": "Service company",
    "short_name": "Service company",
    "monogram": "SC",
    "departments": [{"id": "team", "name": "Service team"}, {"id": "private", "name": "Private team"}],
    "service_modules": [p["id"] for p in PLAYBOOKS],
}
BASE = "/v1/client-workspaces/company/operations"


def body(module="clinic", department="team", key="request-key-00000001"):
    p = next(p for p in PLAYBOOKS if p["id"] == module)
    return {
        "request_key": key,
        "module": module,
        "action": p["actions"][0]["id"],
        "department_id": department,
        "title": "Customer service request",
        "reference": "CASE-001",
        "owner": "Coordination team",
        "details": {f["key"]: f["options"][0] if f["options"] else "Approved reference" for f in p["fields"]},
        "start_at": "2027-01-10T10:00:00+05:30",
        "end_at": "2027-01-10T10:30:00+05:30",
        "resource": "calendar-1",
    }


def change(row, state="Confirmed", **extra):
    keys = [
        "module",
        "action",
        "department_id",
        "title",
        "reference",
        "owner",
        "priority",
        "language",
        "source_call",
        "start_at",
        "end_at",
        "resource",
        "next_action",
        "due_at",
        "details",
        "evidence",
        "evidence_reference",
        "revision",
    ]
    p = {k: row["payload"][k] for k in keys}
    return {
        **p,
        "state": state,
        "change_note": "Staff reviewed client-system acknowledgement",
        "evidence": "Staff checked acceptance in client system",
        "evidence_reference": "ACK-001",
        **extra,
    }


@pytest.mark.asyncio
@pytest.mark.parametrize("module", [p["id"] for p in PLAYBOOKS])
async def test_ten_services_save_confirm_complete_with_history(client, module):
    assert (await client.put("/v1/client-workspaces/company", json=PROFILE)).status_code == 200
    created = await client.post(BASE, json=body(module))
    assert created.status_code == 200, created.text
    row = created.json()
    assert row["state"] == "Requested"
    confirmed = await client.put(BASE + "/" + row["id"], json=change(row))
    assert confirmed.status_code == 200, confirmed.text
    done = await client.put(BASE + "/" + row["id"], json=change(confirmed.json(), "Completed"))
    assert done.status_code == 200, done.text
    assert len(done.json()["payload"]["history"]) == 3
    result = (await client.get(BASE)).json()
    assert result["items"][0]["state"] == "Completed"
    assert not result["external_connected"]
    assert (
        await client.put(BASE + "/" + row["id"], json=change(done.json(), "Confirmed"))
    ).status_code == 409


@pytest.mark.asyncio
async def test_idempotency_evidence_revision_and_booking_conflicts(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    row = (await client.post(BASE, json=body())).json()
    assert (await client.post(BASE, json=body())).json()["id"] == row["id"]
    assert (await client.post(BASE, json={**body(), "reference": "DIFFERENT"})).status_code == 409
    assert (await client.put(BASE + "/" + row["id"], json=change(row, evidence=""))).status_code == 422
    confirmed = (await client.put(BASE + "/" + row["id"], json=change(row))).json()
    assert (await client.put(BASE + "/" + row["id"], json=change(row))).status_code == 409
    second = (await client.post(BASE, json=body(key="request-key-00000002"))).json()
    assert (await client.put(BASE + "/" + second["id"], json=change(second))).status_code == 409
    # Cancelled appointments release the locally occupied slot.
    assert (await client.put(BASE + "/" + row["id"], json=change(confirmed, "Cancelled"))).status_code == 200
    assert (await client.put(BASE + "/" + second["id"], json=change(second))).status_code == 200


@pytest.mark.asyncio
async def test_department_and_tenant_isolation_viewer_and_disabled_modules(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    private = (await client.post(BASE, json=body(department="private"))).json()
    await member("company", "scoped", "supervisor")
    await member("company", "viewer", "viewer")
    await client.put(
        "/v1/client-workspaces/company/access/inv-companyscoped",
        json={"mode": "selected", "department_ids": ["team"]},
    )
    app.dependency_overrides[actor] = lambda: Actor("scoped")
    target = "/v1/client-portal/company/operations"
    try:
        assert (await client.get(target)).json()["items"] == []
        assert (await client.put(target + "/" + private["id"], json=change(private))).status_code == 404
        assert (await client.post(target, json=body(department="private"))).status_code == 403
        assert (await client.get("/v1/client-portal/other/operations")).status_code == 403
        assert (await client.get(BASE)).status_code == 403
        assert (await client.post(target, json=body(key="request-scoped-0001"))).status_code == 200
        assert (await client.get(target + "?department=private")).status_code == 403
        app.dependency_overrides[actor] = lambda: Actor("viewer")
        assert (await client.post(target, json=body(key="request-viewer-0001"))).status_code == 403
    finally:
        app.dependency_overrides.clear()
    await client.put("/v1/client-workspaces/company", json={**PROFILE, "service_modules": []})
    assert (await client.post(BASE, json=body(key="disabled-module-001"))).status_code == 422
    assert (
        await client.put(BASE + "/" + private["id"], json=change(private, "Cancelled"))
    ).status_code == 200


@pytest.mark.asyncio
async def test_validation_sample_is_read_only_and_dashboard_includes_work(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    for invalid in [
        dict(details={}),
        dict(start_at="2027-01-10T10:00:00"),
        dict(end_at="2027-01-10T09:00:00+05:30"),
        dict(due_at="2027-01-10T10:00:00+05:30", owner=""),
        dict(action="unsupported"),
    ]:
        assert (await client.post(BASE, json={**body(), **invalid})).status_code == 422
    preview = (await client.get(BASE + "?sample=true")).json()
    assert len(preview["catalogue"]) == 10
    assert len(preview["examples"]) >= 30
    assert preview["items"] == []
    assert (await client.get(BASE)).json()["examples"] == []
    row = (await client.post(BASE, json=body())).json()
    dashboard = (await client.get("/v1/client-workspaces/company/preview")).json()
    assert dashboard["operations"]["items"][0]["id"] == row["id"]
