import pytest
from sqlalchemy import func, select
from test_client_operations import PROFILE, body, change
from test_client_portal import member

from api import app
from auth import Actor, actor
from crm_sandbox import records
from db import engine

BASE = "/v1/client-workspaces/company/crm"
CONFIG = {"mode": "sandbox", "enabled": True}


async def setup(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    row = (await client.post("/v1/client-workspaces/company/operations", json=body())).json()
    assert (await client.put(BASE, json=CONFIG)).status_code == 200
    assert (await client.post(BASE + "/test")).json()["ok"]
    return row


@pytest.mark.asyncio
async def test_round_trip_mapping_idempotency_and_no_business_confirmation(client):
    row = await setup(client)
    path = BASE + "/records/" + row["id"]
    preview = (await client.get(path + "/preview")).json()
    assert preview["payload"]["external_id"] == row["id"]
    assert "details" not in preview["payload"]
    sent = await client.post(path + "/send", json={"fingerprint": preview["fingerprint"]})
    assert sent.status_code == 200, sent.text
    job = sent.json()
    assert job["state"] == "Synced"
    assert job["remote_id"].startswith("LOCAL-")
    assert job["remote_status"] == "accepted"
    assert (await client.post(path + "/send", json={"fingerprint": preview["fingerprint"]})).json()[
        "id"
    ] == job["id"]
    assert (await client.post(BASE + "/syncs/" + job["id"] + "/refresh")).json()[
        "remote_status"
    ] == "accepted"
    async with engine.connect() as conn:
        assert (await conn.execute(select(func.count()).select_from(records))).scalar() == 1
    work = (await client.get("/v1/client-workspaces/company/operations")).json()["items"][0]
    assert work["state"] == "Requested"


@pytest.mark.asyncio
async def test_mapping_save_invalidates_test_and_stale_export(client):
    row = await setup(client)
    path = BASE + "/records/" + row["id"]
    preview = (await client.get(path + "/preview")).json()
    await client.put("/v1/client-workspaces/company/operations/" + row["id"], json=change(row, "In review"))
    assert (
        await client.post(path + "/send", json={"fingerprint": preview["fingerprint"]})
    ).status_code == 409
    updated = await client.put(BASE, json={**CONFIG, "expected_revision": 1})
    assert updated.status_code == 200
    p = (await client.get(path + "/preview")).json()
    assert (await client.post(path + "/send", json={"fingerprint": p["fingerprint"]})).status_code == 422
    assert (await client.put(BASE, json=CONFIG)).status_code == 409


@pytest.mark.asyncio
async def test_no_arbitrary_network_targets_or_secret_configuration(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    for data in [
        {"mode": "custom", "base_url": "http://127.0.0.1"},
        {"mode": "custom", "base_url": "https://secret@example.com"},
        {"health_path": "//attacker"},
        {"records_path": "/a/../secret"},
        {"mapping": {"id": "same", "title": "same"}},
        {"mapping": {"details": "private"}},
        {"token": "secret"},
    ]:
        assert (await client.put(BASE, json=data)).status_code == 422
    assert (
        await client.put(BASE, json={"mode": "custom", "base_url": "https://example.com"})
    ).status_code == 200
    assert (await client.post(BASE + "/test")).status_code == 422
    assert "credential" in (await client.post(BASE + "/test")).text


@pytest.mark.asyncio
async def test_missing_ack_never_marks_synced_and_safe_retry(client, monkeypatch):
    import crm_connector

    row = await setup(client)
    real = crm_connector.exchange

    async def bad(*args, **kwargs):
        return {"status": "confirmed", "secret": "must not leak"}

    monkeypatch.setattr(crm_connector, "exchange", bad)
    path = BASE + "/records/" + row["id"]
    preview = (await client.get(path + "/preview")).json()
    job = (await client.post(path + "/send", json={"fingerprint": preview["fingerprint"]})).json()
    assert job["state"] == "Needs review"
    assert "must not leak" not in str(job)
    assert (await client.put(BASE, json={**CONFIG, "expected_revision": 1})).status_code == 409
    monkeypatch.setattr(crm_connector, "exchange", real)
    retried = (await client.post(path + "/send", json={"fingerprint": preview["fingerprint"]})).json()
    assert retried["id"] == job["id"] and retried["attempts"] == 2 and retried["state"] == "Synced"


@pytest.mark.asyncio
async def test_tenant_scope_roles_and_examples(client):
    row = await setup(client)
    await member("company", "viewer", "viewer")
    await member("company", "scoped", "workspace_admin")
    await client.put(
        "/v1/client-workspaces/company/access/inv-companyscoped",
        json={"mode": "selected", "department_ids": ["private"]},
    )
    for subject in ("viewer", "scoped"):
        app.dependency_overrides[actor] = lambda s=subject: Actor(s)
        try:
            base = "/v1/client-portal/company/crm"
            assert (await client.get(base)).status_code == 200
            assert "base_url" not in (await client.get(base)).json()["connection"]["config"]
            assert (await client.put(base, json=CONFIG)).status_code == 403
            assert (await client.get(base + "/records/" + row["id"] + "/preview")).status_code == 403
            assert (await client.get("/v1/client-portal/other/crm")).status_code == 403
            assert (await client.get(BASE)).status_code == 403
        finally:
            app.dependency_overrides.clear()
    assert (await client.get(BASE + "/records/example-clinic-0/preview")).status_code == 404


@pytest.mark.asyncio
async def test_two_workspaces_do_not_share_syncs(client):
    row = await setup(client)
    p = (await client.get(BASE + "/records/" + row["id"] + "/preview")).json()
    await client.post(BASE + "/records/" + row["id"] + "/send", json={"fingerprint": p["fingerprint"]})
    await client.put("/v1/client-workspaces/other", json=PROFILE)
    assert (await client.get("/v1/client-workspaces/other/crm")).json()["syncs"] == []
    assert (
        await client.get("/v1/client-workspaces/other/crm/records/" + row["id"] + "/preview")
    ).status_code == 404


@pytest.mark.asyncio
async def test_portal_link_validation_and_round_trip(client):
    await client.put("/v1/client-workspaces/company", json=PROFILE)
    for url in [
        "javascript:alert(1)",
        "http://example.com",
        "https://user:secret@example.com",
        "https://example.com/?token=secret",
    ]:
        response = await client.put(BASE, json={**CONFIG, "portal_url": url})
        assert response.status_code == 422
    url = "https://crm.example.com/workspace"
    response = await client.put(BASE, json={**CONFIG, "portal_url": url})
    assert response.status_code == 200
    assert (await client.get(BASE)).json()["connection"]["config"]["portal_url"] == url
