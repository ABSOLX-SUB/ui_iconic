import pytest
from test_client_portal import member

from api import app
from auth import Actor, actor
from workspace_insights import executive_answer
from workspace_samples import sample_activity

PROFILE = {
    "name": "Asiri Health",
    "short_name": "Asiri Health",
    "monogram": "AH",
    "business_focus": "healthcare",
    "departments": [
        {"id": "appointments", "name": "Appointments & channelling"},
        {"id": "reports", "name": "Laboratories & reports"},
    ],
    "services": [],
}


def test_healthcare_outcomes_are_scoped_and_confirmations_have_evidence():
    sample = sample_activity(PROFILE)
    m = sample["outcomes"]["metrics"]
    assert (m["appointments"], m["confirmed"], m["reports"], m["callbacks"]) == (2, 1, 2, 3)
    assert sample["outcomes"]["outreach"] == []
    for c in sample["outcomes"]["cases"]:
        if c["stage"] == "confirmed":
            assert "Fictional scheduling acknowledgement" in c["evidence"]
    scoped = sample_activity(PROFILE, "reports")
    assert scoped["outcomes"]["metrics"]["appointments"] == 0
    assert all(c["department_id"] == "reports" for c in scoped["calls"])
    answer = executive_answer(
        "How many appointments were confirmed?", {"branding": PROFILE, "sample": sample}, ""
    )
    assert "fictional" in answer["answer"] and "1 hospital confirmations" in answer["answer"]
    answer = executive_answer("How are report requests handled?", {"branding": PROFILE, "sample": sample}, "")
    assert "No patient results" in answer["answer"]


@pytest.mark.asyncio
async def test_healthcare_profile_and_department_access(client):
    assert (await client.put("/v1/client-workspaces/asiri", json=PROFILE)).status_code == 200
    await member("asiri", "lab", "workspace_admin")
    assert (
        await client.put(
            "/v1/client-workspaces/asiri/access/inv-asirilab",
            json={"mode": "selected", "department_ids": ["reports"], "enabled": True},
        )
    ).status_code == 200
    app.dependency_overrides[actor] = lambda: Actor("lab")
    try:
        r = await client.get("/v1/client-portal/asiri/dashboard?sample=true")
        assert r.status_code == 200
        data = r.json()
        assert data["outcome_focus"] == "healthcare"
        assert data["sample"] is None  # Real members never receive fictional activity.
        scoped = sample_activity(data["branding"])
        assert scoped["outcomes"]["metrics"]["appointments"] == 0
        assert len(scoped["calls"]) == 2
        assert (
            await client.get("/v1/client-portal/asiri/dashboard?department=appointments&sample=true")
        ).status_code == 403
        prefs = {"widgets": ["metrics", "followups"], "metrics": ["reports", "callbacks"]}
        assert (
            await client.put("/v1/client-portal/asiri/overview-preferences", json=prefs)
        ).status_code == 200
    finally:
        app.dependency_overrides.clear()
