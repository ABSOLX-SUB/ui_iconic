import asyncio

import httpx
import pytest
from sqlalchemy import func, insert, select, update

from api import app
from db import (
    agents,
    auth_sessions,
    callbacks,
    calls,
    engine,
    jobs,
    members,
    one,
    tenants,
    transaction,
)
from voice_worker import claim, heartbeat_and_recover, process

pytestmark = pytest.mark.asyncio
TENANT = "local-voice-lab"
CONFIG = {
    "name": "Test agent",
    "greeting": "Hello from revision one.",
    "instructions": "Use approved knowledge only. Ask before callbacks.",
    "languages": ["en", "si", "ta", "si-en", "ta-en"],
}


async def published(client):
    response = await client.post("/v1/agents", json={"tenant_id": TENANT, "config": CONFIG})
    assert response.status_code == 200, response.text
    a = response.json()
    response = await client.post(f"/v1/agents/{a['id']}/publish", json={"expected_revision": 1})
    assert response.status_code == 200, response.text
    return a["id"]


async def start(client, agent_id, key="start-0001", language="en", mode="mock"):
    return await client.post(
        "/v1/voice/sessions", json={"agent_id": agent_id, "language": language, "mode": mode, "key": key}
    )


async def active(client, language="en"):
    await heartbeat_and_recover()
    aid = await published(client)
    response = await start(client, aid, language=language)
    assert response.status_code == 200, response.text
    call = response.json()
    await process(await claim())
    return aid, call


async def send(client, cid, text="Hello", key="turn-0001", language="en"):
    return await client.post(f"/v1/calls/{cid}/turns", json={"text": text, "key": key, "language": language})


async def ev(client, cid, after=0):
    response = await client.get(f"/v1/calls/{cid}/events?after={after}")
    assert response.status_code == 200, response.text
    return response.json()


async def test_complete_durable_conversation_and_immutable_version(client):
    aid, c = await active(client)
    changed = {**CONFIG, "greeting": "New greeting"}
    assert (
        await client.put(
            f"/v1/agents/{aid}", json={"tenant_id": TENANT, "config": changed, "expected_revision": 1}
        )
    ).status_code == 200
    conflict = await client.put(
        f"/v1/agents/{aid}", json={"tenant_id": TENANT, "config": changed, "expected_revision": 1}
    )
    assert conflict.status_code == 409
    assert (await send(client, c["id"])).status_code == 200
    await process(await claim())
    data = await ev(client, c["id"])
    assert any("revision one" in e["payload"].get("text", "") for e in data["items"])
    timing = [e["payload"] for e in data["items"] if e["type"] == "timing"][0]
    assert timing["useful_audible_ms"] is None and timing["worker_total_ms"] > 0
    assert (await client.post(f"/v1/calls/{c['id']}/end", json={})).json()["state"] == "completed"
    assert (await client.post(f"/v1/calls/{c['id']}/end", json={})).status_code == 200
    # Re-open a database connection and fetch history; no browser storage involved.
    async with engine.connect() as conn:
        saved = await one(conn, select(calls).where(calls.c.id == c["id"]))
        assert saved["snapshot"]["greeting"] == CONFIG["greeting"] and saved["state"] == "completed"
    assert len((await client.get("/v1/calls", params={"tenant_id": TENANT})).json()["items"]) == 1


async def test_auth_csrf_origin_and_request_limits(client):
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app, client=("127.0.0.1", 5)), base_url="http://localhost"
    ) as unauth:
        assert (await unauth.get("/v1/me")).status_code == 401
        assert (await unauth.post("/v1/dev/session", json={})).status_code == 403
    assert (await client.get("/v1/me", headers={"x-voice-csrf": "wrong"})).status_code == 401
    assert (
        await client.post("/v1/dev/session", json={}, headers={"origin": "https://evil.invalid"})
    ).status_code == 403
    assert (await client.post("/v1/agents", content="x" * 32001)).status_code == 413
    assert (await client.get("/v1/me", headers={"host": "evil.invalid"})).status_code == 403
    async with transaction() as conn:
        await conn.execute(update(auth_sessions).values(expires=0))
    assert (await client.get("/v1/me")).status_code == 401


async def test_cross_tenant_and_role_boundaries(client):
    async with transaction() as conn:
        await conn.execute(
            insert(tenants).values(id="other", name="Other", state="active", concurrency=2, synthetic=True)
        )
        await conn.execute(
            insert(agents).values(
                id="secret", tenant_id="other", name="Secret", draft=CONFIG, revision=1, active=True
            )
        )
    assert (await client.get("/v1/agents?tenant_id=other")).status_code == 403
    assert (await start(client, "secret")).status_code == 403
    assert (await client.post("/v1/agents", json={"tenant_id": "other", "config": CONFIG})).status_code == 403
    async with transaction() as conn:
        await conn.execute(update(members).values(role="viewer"))
    assert (await client.get("/v1/agents?tenant_id=" + TENANT)).status_code == 200
    assert (await client.post("/v1/agents", json={"tenant_id": TENANT, "config": CONFIG})).status_code == 403


async def test_admission_idempotency_capacity_and_provider_gate(client):
    aid = await published(client)
    assert (await start(client, aid)).status_code == 503  # Worker absent.
    await heartbeat_and_recover()
    c = await start(client, aid)
    retry = await start(client, aid)
    assert c.json()["id"] == retry.json()["id"]
    assert (await start(client, aid, language="si")).status_code == 409
    concurrent = await asyncio.gather(start(client, aid, "start-0002"), start(client, aid, "start-0003"))
    assert sorted(r.status_code for r in concurrent) == [200, 429]
    assert (await start(client, aid, "real-00001", mode="real")).status_code == 503
    matrix = (await client.get("/v1/providers")).json()
    assert matrix["real_enabled"] is False
    assert all(item["tested"] == "NOT TESTED" for item in matrix["languages"])


async def test_interrupt_cancels_old_generation(client):
    _, c = await active(client)
    await send(client, c["id"])
    task = asyncio.create_task(process(await claim()))
    await asyncio.sleep(0.13)
    assert (await client.post(f"/v1/calls/{c['id']}/interrupt", json={})).status_code == 200
    before = await ev(client, c["id"])
    await task
    after = await ev(client, c["id"], before["cursor"])
    assert not any(e["type"] == "transcript" for e in after["items"])
    assert (await send(client, c["id"], "New turn", key="turn-0002")).status_code == 200
    await process(await claim())
    assert any(e["payload"].get("final") for e in (await ev(client, c["id"], before["cursor"]))["items"])


async def test_confirmed_synthetic_tool_is_deduplicated(client):
    _, c = await active(client)
    first = await send(client, c["id"], "confirm synthetic callback")
    duplicate = await send(client, c["id"], "confirm synthetic callback")
    assert first.json()["job_id"] == duplicate.json()["job_id"]
    assert (await send(client, c["id"], "Changed with same key")).status_code == 409
    await process(await claim())
    await send(client, c["id"], "confirm synthetic callback")
    async with engine.connect() as conn:
        assert (await conn.execute(select(func.count()).select_from(callbacks))).scalar_one() == 1
    data = await ev(client, c["id"])
    assert [e["payload"]["external_action"] for e in data["items"] if e["type"] == "tool"] == [False]


@pytest.mark.parametrize("language", ["en", "si", "ta", "si-en", "ta-en"])
async def test_language_text_fixtures_only(client, language):
    _, c = await active(client, language)
    await send(client, c["id"], language=language)
    await process(await claim())
    data = await ev(client, c["id"])
    assert any(e["payload"].get("language") == language and e["payload"].get("final") for e in data["items"])


@pytest.mark.parametrize("reason", ["membership", "agent", "tenant", "duration", "lease"])
async def test_revocation_and_worker_recovery(client, reason):
    aid, c = await active(client)
    await send(client, c["id"])
    job = await claim()
    async with transaction() as conn:
        if reason == "membership":
            await conn.execute(update(members).values(revoked=True))
        if reason == "agent":
            await conn.execute(update(agents).where(agents.c.id == aid).values(active=False))
        if reason == "tenant":
            await conn.execute(update(tenants).where(tenants.c.id == TENANT).values(state="suspended"))
        if reason == "duration":
            await conn.execute(update(calls).where(calls.c.id == c["id"]).values(deadline=0))
        if reason == "lease":
            await conn.execute(update(jobs).where(jobs.c.id == job["id"]).values(lease=0))
    await heartbeat_and_recover()
    await process(job)
    async with engine.connect() as conn:
        saved = await one(conn, select(calls).where(calls.c.id == c["id"]))
        assert saved["state"] == "failed"
        pending = await one(
            conn, select(jobs).where(jobs.c.call_id == c["id"], jobs.c.state.in_(["queued", "running"]))
        )
        assert not pending


async def test_logout_stops_active_calls(client):
    _, c = await active(client)
    assert (await client.post("/v1/logout", json={})).status_code == 200
    assert (await client.get(f"/v1/calls/{c['id']}/events")).status_code == 401
    async with engine.connect() as conn:
        assert (await one(conn, select(calls).where(calls.c.id == c["id"])))["state"] == "completed"
