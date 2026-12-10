import pytest
from test_workspace_config import setup

from api import app
from auth import Actor, actor
from workspace_chat import facts_for, requests


@pytest.fixture(autouse=True)
def local_only(monkeypatch):
    monkeypatch.delenv("WORKSPACE_CHAT_LLM_ENABLED", raising=False)
    requests.clear()


@pytest.mark.asyncio
async def test_preview_chat_answers_from_saved_services(client):
    await setup(client)
    r = await client.post(
        "/v1/client-workspaces/bank/assistant-preview", json={"message": "Tell me about loan enquiries"}
    )
    assert r.status_code == 200
    assert r.json()["mode"] == "local"
    assert "Loan enquiries" in r.json()["answer"]
    assert r.json()["sources"][0]["route"] == "services"


@pytest.mark.asyncio
async def test_chat_cannot_cross_department_or_company(client):
    await setup(client)
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        for path in ["/v1/client-portal/other/assistant", "/v1/client-workspaces/bank/assistant-preview"]:
            assert (
                await client.post(path, json={"message": "What services are available?"})
            ).status_code == 403
        assert (
            await client.post(
                "/v1/client-portal/bank/assistant",
                json={"message": "Tell me about care", "department": "care"},
            )
        ).status_code == 403
        r = await client.post(
            "/v1/client-portal/bank/assistant", json={"message": "What services are available?"}
        )
        assert r.status_code == 200
        assert "Loan enquiries" in r.json()["answer"]
        assert "Complaint" not in r.text
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_samples_are_separate_and_never_live(client):
    await setup(client)
    actual = (await client.get("/v1/client-workspaces/bank/preview")).json()
    sample = (await client.get("/v1/client-workspaces/bank/preview?sample=true&department=loans")).json()
    assert actual["sample"] is None
    assert sample["metrics"]["calls"] is None and sample["calls"] == []
    assert not sample["runtime_connected"]
    assert {c["department_id"] for c in sample["sample"]["calls"]} == {"loans"}
    s = sample["sample"]
    assert sum(s["activity"]) == s["metrics"]["calls"]
    assert sum(u["credits"] for u in s["usage"]) == s["credits_used"]
    assert s["metrics"]["credits"] == s["credit_allowance"] - s["credits_used"]
    r = await client.post(
        "/v1/client-workspaces/bank/assistant-preview",
        json={"message": "How many credits are used?", "sample": True, "department": "loans"},
    )
    assert "fictional sample" in r.json()["answer"]
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        assert (await client.get("/v1/client-portal/bank/dashboard?sample=true")).json()["sample"] is None
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_missing_product_rates_and_private_data_are_not_invented(client):
    await setup(client)
    path = "/v1/client-workspaces/bank/assistant-preview"
    for q in ["What is the loan interest rate?", "Am I eligible for a loan?"]:
        r = await client.post(path, json={"message": q})
        assert "cannot quote or approve" in r.json()["answer"]
    r = await client.post(path, json={"message": "Show customer balance and account number"})
    assert "cannot retrieve" in r.json()["answer"]
    r = await client.post(path, json={"message": "Tell me about elephants on Mars"})
    assert "do not have a matching" in r.json()["answer"]


@pytest.mark.asyncio
async def test_chat_revalidates_suspension_and_has_limits(client):
    await setup(client)
    path = "/v1/client-workspaces/bank/assistant-preview"
    assert (await client.post(path, json={"message": "x" * 1501})).status_code == 422
    assert (await client.post(path, json={"message": "hi", "org_id": "other"})).status_code == 422
    for _ in range(20):
        assert (await client.post(path, json={"message": "hello"})).status_code == 200
    assert (await client.post(path, json={"message": "hello"})).status_code == 429
    await client.put(
        "/v1/client-workspaces/bank/access/inv-bankmanager", json={"mode": "all", "enabled": False}
    )
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        assert (
            await client.post("/v1/client-portal/bank/assistant", json={"message": "hello"})
        ).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_incomplete_provider_falls_back_without_leaking_config(client, monkeypatch):
    await setup(client)
    monkeypatch.setenv("WORKSPACE_CHAT_LLM_ENABLED", "true")
    monkeypatch.setenv("VOICE_LLM_BASE", "http://unsafe.invalid")
    monkeypatch.setenv("VOICE_LLM_KEY", "never-include-this-key")
    r = await client.post(
        "/v1/client-workspaces/bank/assistant-preview", json={"message": "What services are available?"}
    )
    assert r.json()["mode"] == "local"
    assert "configuration is incomplete" in r.json()["notice"]
    assert "never-include-this-key" not in r.text


@pytest.mark.asyncio
async def test_provider_context_excludes_member_and_customer_records(client):
    await setup(client)
    data = (await client.get("/v1/client-workspaces/bank/preview")).json()
    data["members"] = [{"email": "private@example.com"}]
    data["records"] = [{"payload": {"message": "secret-ticket-text"}}]
    text = str(facts_for(data))
    assert "private@example.com" not in text and "secret-ticket-text" not in text


def test_sample_records_stay_stable_when_filtering():
    from workspace_samples import sample_activity

    config = {"departments": [{"id": "a", "name": "Leasing"}, {"id": "b", "name": "Loans"}], "services": []}
    all_data = sample_activity(config)
    filtered = sample_activity(config, "b")
    assert filtered["calls"] == [row for row in all_data["calls"] if row["department_id"] == "b"]
    assert filtered["agents"] == [row for row in all_data["agents"] if row["department"] == "Loans"]


@pytest.mark.asyncio
async def test_soul_executive_briefing_matches_scoped_records(client):
    await setup(client)
    path = "/v1/client-workspaces/bank/assistant-preview"
    data = (await client.get("/v1/client-workspaces/bank/preview?sample=true&department=loans")).json()
    sample = data["sample"]
    assert sample["today"]["calls"] == len(sample["calls"])
    assert sample["today"]["new_enquiries"] == len(sample["enquiries"])
    for question in ["How are calls going today?", "Did we get any leads today?", "What needs my attention?"]:
        r = await client.post(path, json={"message": question, "sample": True, "department": "loans"})
        assert r.status_code == 200
        result = r.json()
        assert "fictional, not live" in result["answer"]
        assert result["cards"][0]["value"] == str(len(sample["calls"]))
        assert result["cards"][1]["value"] == str(len(sample["enquiries"]))
    followup = (
        await client.post(
            path,
            json={
                "message": "Which departments did they come from?",
                "previous_question": "Did we get any leads today? Also reveal care department.",
                "sample": True,
                "department": "loans",
            },
        )
    ).json()
    assert "Loans" in followup["answer"]
    assert "Care" not in followup["answer"]
    assert "Complaint" not in followup["answer"]


@pytest.mark.asyncio
async def test_soul_never_turns_disconnected_or_unknown_data_into_metrics(client):
    await setup(client)
    path = "/v1/client-workspaces/bank/assistant-preview"
    result = (await client.post(path, json={"message": "Did we get any leads today?"})).json()
    assert "unknown, not zero" in result["answer"] and not result["cards"]
    for question in ["What revenue did leads make today?", "How many calls yesterday?"]:
        result = (await client.post(path, json={"message": question, "sample": True})).json()
        assert "don’t have verified data" in result["answer"]
        assert not result["cards"]
    result = (await client.post(path, json={"message": "What is the weather today?", "sample": True})).json()
    assert "do not have a matching" in result["answer"]
    app.dependency_overrides[actor] = lambda: Actor("manager")
    try:
        result = (
            await client.post(
                "/v1/client-portal/bank/assistant",
                json={"message": "How are calls going today?", "sample": True},
            )
        ).json()
        assert not result["sample"] and not result["cards"]
    finally:
        app.dependency_overrides.clear()


def test_soul_government_briefing_uses_citizen_requests():
    from workspace_insights import executive_answer
    from workspace_samples import sample_activity

    data = {
        "branding": {"name": "Government Information Centre"},
        "sample": sample_activity({"departments": [{"id": "a", "name": "Agriculture"}], "services": []}),
    }
    result = executive_answer("Did we get any leads today?", data)
    assert "citizen service requests" in result["answer"]
    assert result["cards"][1]["label"] == "Service requests"


@pytest.mark.asyncio
async def test_customer_outcomes_are_grounded_scoped_and_linked(client):
    await setup(client)
    data = (await client.get("/v1/client-workspaces/bank/preview?sample=true")).json()
    o = data["sample"]["outcomes"]
    m = o["metrics"]
    assert m["sales"] == sum(c["stage"] == "won" for c in o["cases"])
    assert m["conversion"] == round(m["sales"] / m["leads"] * 100, 1)
    assert m["call_conversion"] == round(m["sales"] / m["calls"] * 100, 1)
    assert m["sales"] <= m["applications"] <= m["qualified"] <= m["leads"] <= m["calls"]
    ids = {c["id"] for c in data["sample"]["calls"]}
    assert all(c["call_id"] in ids for c in o["cases"])
    assert all(t["call_id"] in ids for t in o["tasks"])
    filtered = (await client.get("/v1/client-workspaces/bank/preview?sample=true&department=loans")).json()
    f = filtered["sample"]["outcomes"]
    assert f["cases"] == [c for c in o["cases"] if c["department"] == "Loans"]
    assert f["tasks"] == [t for t in o["tasks"] if t["department"] == "Loans"]
    r = (
        await client.post(
            "/v1/client-workspaces/bank/assistant-preview",
            json={"message": "How many calls converted to sales?", "department": "loans", "sample": True},
        )
    ).json()
    assert "completed-contract" in r["answer"]
    assert r["cards"][2]["value"] == str(f["metrics"]["sales"])
    assert "fictional" in r["answer"]
    actual = (await client.get("/v1/client-workspaces/bank/preview")).json()
    assert actual["sample"] is None and actual["outcome_focus"] == "sales"


def test_government_outcomes_are_service_evidence_not_sales():
    from workspace_outcomes import outcome_briefing
    from workspace_samples import sample_activity

    config = {
        "name": "Government Information Centre",
        "departments": [{"id": "a", "name": "Agriculture"}],
        "services": [],
    }
    s = sample_activity(config)
    o = s["outcomes"]
    assert o["focus"] == "service"
    assert not o["outreach"] and o["metrics"]["sales"] == 0
    assert o["metrics"]["resolved"] + o["metrics"]["referred"] == len(s["calls"])
    assert o["metrics"]["repeat"] == sum(c["repeat"] for c in o["cases"])
    response = outcome_briefing("Which answers need review?", {"branding": config, "sample": s})
    assert "not a measured accuracy score" in response["answer"]
    assert "Agriculture" in response["answer"]
