from datetime import datetime, timedelta, timezone

import pytest
from test_client_operations import PROFILE
from test_client_portal import member

from api import app
from auth import Actor, actor

BASE = "/v1/client-workspaces/company"


def event(**changes):
    start = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=10)
    return (
        dict(
            event_key="call-event-00000001",
            external_id="CALL-1",
            revision=1,
            department_id="team",
            mode="test",
            agent_name="Soul",
            direction="Inbound",
            language="English",
            state="Ended",
            started_at=start.isoformat(),
            ended_at=(start + timedelta(seconds=120)).isoformat(),
            outcome="Resolved",
            summary="Synthetic enquiry answered.",
            response_ms=450,
            input_tokens=100,
            output_tokens=40,
            **{},
        )
        | changes
    )


async def setup(client, **changes):
    assert (await client.put(BASE, json=PROFILE)).status_code == 200
    body = event(**changes)
    result = await client.post(BASE + "/call-events", json=body)
    assert result.status_code == 200, result.text
    return body, result.json()["id"]


@pytest.mark.asyncio
async def test_duplicate_conflict_terminal_and_metrics(client):
    body, cid = await setup(client)
    assert (await client.post(BASE + "/call-events", json=body)).json()["duplicate"]
    assert (await client.post(BASE + "/call-events", json=body | {"summary": "changed"})).status_code == 409
    assert (
        await client.post(
            BASE + "/call-events", json=body | {"event_key": "call-event-00000002", "revision": 2}
        )
    ).status_code == 409
    assert (await client.get(BASE + "/call-activity")).json()["items"] == []
    result = (await client.get(BASE + "/call-activity?mode=test")).json()
    assert result["metrics"]["seconds"] == 120
    assert result["metrics"]["response_p95_ms"] == 450
    assert result["metrics"]["input_tokens"] == 100
    assert result["metrics"]["credits"] is None
    assert result["items"][0]["id"] == cid
    assert result["items"][0]["recording_status"] == "Not connected"
    assert sum(h["inbound"] for h in result["metrics"]["hours"]) == 1


@pytest.mark.asyncio
async def test_lifecycle_revisions_identity_and_unknown_counters(client):
    body, _ = await setup(client, state="Ringing", ended_at=None, outcome="Unknown", input_tokens=None)
    next_event = body | {"event_key": "call-event-00000002", "revision": 2, "state": "Active"}
    assert (await client.post(BASE + "/call-events", json=next_event | {"revision": 3})).status_code == 409
    assert (
        await client.post(BASE + "/call-events", json=next_event | {"department_id": "private"})
    ).status_code == 409
    assert (await client.post(BASE + "/call-events", json=next_event)).status_code == 200
    assert (
        await client.post(
            BASE + "/call-events",
            json=next_event | {"event_key": "call-event-00000003", "revision": 3, "state": "Ringing"},
        )
    ).status_code == 409
    result = (await client.get(BASE + "/call-activity?mode=test")).json()["metrics"]
    assert result["average_seconds"] is None
    assert result["input_tokens"] is None
    assert result["active"] == 1


@pytest.mark.asyncio
async def test_department_tenant_and_note_access(client):
    _, cid = await setup(client, department_id="private")
    await member("company", "scoped", "supervisor")
    await member("company", "viewer")
    await client.put(
        BASE + "/access/inv-companyscoped", json={"mode": "selected", "department_ids": ["team"]}
    )
    target = "/v1/client-portal/company/call-activity"
    app.dependency_overrides[actor] = lambda: Actor("scoped")
    try:
        assert (await client.get(target + "?mode=test")).json()["items"] == []
        assert (await client.get(target + "?department=private")).status_code == 403
        assert (await client.get(target + "/" + cid)).status_code == 404
        assert (
            await client.put(target + "/" + cid + "/note", json={"revision": 0, "text": "Review"})
        ).status_code == 404
        assert (await client.get("/v1/client-portal/other/call-activity")).status_code == 403
        assert (await client.post(BASE + "/call-events", json=event())).status_code == 403
        app.dependency_overrides[actor] = lambda: Actor("viewer")
        assert (await client.get(target + "/" + cid)).status_code == 200
        assert (
            await client.put(target + "/" + cid + "/note", json={"revision": 0, "text": "Review"})
        ).status_code == 403
    finally:
        app.dependency_overrides.clear()
    path = BASE + "/call-activity/" + cid + "/note"
    assert (await client.put(path, json={"revision": 0, "text": "Reviewed locally"})).json()["revision"] == 1
    assert (await client.put(path, json={"revision": 0, "text": "Overwrite"})).status_code == 409
    assert (await client.get(BASE + "/call-activity/" + cid)).json()["call"][
        "summary"
    ] == "Synthetic enquiry answered."


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "change",
    [
        {"department_id": "foreign"},
        {"ended_at": None},
        {"state": "Failed"},
        {"input_tokens": -1},
        {"response_ms": -1},
        {"started_at": "2026-01-01T12:00:00"},
        {"ended_at": "2020-01-01T12:00:00Z"},
        {"untrusted_field": "ignored?"},
    ],
)
async def test_invalid_events_rejected(client, change):
    await client.put(BASE, json=PROFILE)
    assert (await client.post(BASE + "/call-events", json=event(**change))).status_code in (403, 422)


@pytest.mark.asyncio
async def test_preview_dashboard_uses_production_only(client):
    await setup(client)
    data = (await client.get(BASE + "/preview")).json()
    assert data["call_activity"]["items"] == []
    assert not data["runtime_connected"]
