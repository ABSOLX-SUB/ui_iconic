import pytest
from test_call_activity import event
from test_client_operations import PROFILE
from test_client_portal import CAMPAIGN, member

from api import app
from auth import Actor, actor

BASE = "/v1/client-workspaces/company"
SOURCE = dict(
    name="Service handbook",
    department_id="team",
    text="Our service desk opens at nine. Appointments can be booked by phone.",
    state="Approved",
)
AGENT = dict(
    name="Soul",
    department_id="team",
    job="Answer service enquiries",
    instructions="Private operator instruction",
)


async def setup(client):
    assert (await client.put(BASE, json=PROFILE)).status_code == 200
    r = await client.post(BASE + "/agent-operations/sources", json=SOURCE)
    assert r.status_code == 200, r.text
    return r.json()["id"]


@pytest.mark.asyncio
async def test_publish_read_search_and_revision(client):
    source = await setup(client)
    a = await client.post(BASE + "/agent-operations/agents", json=AGENT | {"source_ids": [source]})
    assert a.status_code == 200, a.text
    agent = a.json()["id"]
    await member("company", "reader")
    app.dependency_overrides[actor] = lambda: Actor("reader")
    try:
        r = (await client.get("/v1/client-portal/company/dashboard")).json()
        assert r["agents"][0]["id"] == agent
        assert "instructions" not in r["agents"][0]
        assert "text" not in r["knowledge"][0]
        assert not r["records"]
        result = await client.post(
            "/v1/client-portal/company/knowledge-test",
            json={"question": "When does the service desk open?", "agent_id": agent},
        )
        assert result.status_code == 200, result.text
        assert result.json()["matches"][0]["source_id"] == source
        assert result.json()["mode"] == "source-excerpts"
        assert (await client.post(BASE + "/agent-operations/agents", json=AGENT)).status_code == 403
        assert (
            await client.post("/v1/client-portal/another/knowledge-test", json={"question": "service"})
        ).status_code in (403, 404)
    finally:
        app.dependency_overrides.clear()
    assert (await client.put(BASE + "/agent-operations/sources/" + source, json=SOURCE)).status_code == 409
    assert (
        await client.put(
            BASE + "/agent-operations/sources/" + source, json=SOURCE | {"revision": 1, "state": "Withdrawn"}
        )
    ).status_code == 200
    r = await client.post(BASE + "/knowledge-test", json={"question": "service"})
    assert r.json()["matches"] == []


@pytest.mark.asyncio
async def test_scope_expiry_and_no_unapproved_leak(client):
    source = await setup(client)
    for patch in [{"state": "Draft"}, {"review_on": "2000-01-01"}, {"department_id": "private"}]:
        assert (
            await client.post(
                BASE + "/agent-operations/sources",
                json=SOURCE | patch | {"text": "Hidden confidential pricing information."},
            )
        ).status_code == 200
    await member("company", "scoped")
    assert (
        await client.put(
            BASE + "/access/inv-companyscoped", json={"mode": "selected", "department_ids": ["team"]}
        )
    ).status_code == 200
    app.dependency_overrides[actor] = lambda: Actor("scoped")
    try:
        result = (
            await client.post(
                "/v1/client-portal/company/knowledge-test", json={"question": "confidential pricing"}
            )
        ).json()
        assert result["matches"] == []
        assert (
            await client.post(
                "/v1/client-portal/company/knowledge-test",
                json={"question": "service", "department": "private"},
            )
        ).status_code == 403
        data = (await client.get("/v1/client-portal/company/dashboard")).json()
        assert len(data["knowledge"]) == 3
        assert all(s["department_id"] == "team" for s in data["knowledge"])
    finally:
        app.dependency_overrides.clear()
    assert (
        await client.post(
            BASE + "/agent-operations/agents",
            json=AGENT | {"department_id": "private", "source_ids": [source]},
        )
    ).status_code == 422
    assert (
        await client.put(
            BASE + "/agent-operations/sources/" + source,
            json=SOURCE | {"revision": 1, "department_id": "private"},
        )
    ).status_code == 422


@pytest.mark.asyncio
async def test_call_links_verified_and_stable(client):
    await setup(client)
    await member("company", "manager", "workspace_admin")
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        r = await client.post(
            "/v1/client-portal/company/campaigns", json=CAMPAIGN | {"department_id": "team"}
        )
        assert r.status_code == 200, r.text
        campaign = r.json()["id"]
    finally:
        app.dependency_overrides.clear()
    a = (await client.post(BASE + "/agent-operations/agents", json=AGENT)).json()["id"]
    body = event(agent_id=a, campaign_id=campaign, direction="Outbound", reported_credits=20)
    assert (
        await client.post(BASE + "/call-events", json=body | {"campaign_id": "another-company-campaign"})
    ).status_code == 422
    assert (
        await client.post(BASE + "/call-events", json=body | {"department_id": "private"})
    ).status_code == 422
    r = await client.post(BASE + "/call-events", json=body)
    assert r.status_code == 200, r.text
    rows = (await client.get(BASE + "/call-activity?mode=test")).json()["items"]
    assert (
        rows[0]["agent_id"] == a and rows[0]["campaign_id"] == campaign and rows[0]["reported_credits"] == 20
    )
    assert (await client.post(BASE + "/call-events", json=body)).json()["duplicate"]


@pytest.mark.asyncio
async def test_unknown_workspace_is_not_created(client):
    assert (await client.get(BASE + "/agent-operations")).json() == {"agents": [], "sources": []}
    assert (await client.post(BASE + "/agent-operations/agents", json=AGENT)).status_code == 404


@pytest.mark.asyncio
async def test_attention_is_optional_in_saved_overview(client):
    await setup(client)
    widgets = ['attention', 'metrics', 'activity', 'resolution', 'pipeline', 'focus', 'followups', 'outreach', 'summaries']
    body = {'widgets': widgets, 'metrics': ['calls', 'resolved']}
    response = await client.put(BASE + '/overview-preferences', json=body)
    assert response.status_code == 200, response.text
    assert 'attention' in response.json()['widgets']
    response = await client.put(BASE + '/overview-preferences', json=body | {'widgets': ['metrics']})
    assert response.status_code == 200, response.text
    assert response.json()['widgets'] == ['metrics']
