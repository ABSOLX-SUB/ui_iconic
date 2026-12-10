from datetime import datetime

import pytest
from pydantic import ValidationError
from test_healthcare import PROFILE

from api import app
from appointment_journey import (
    AppointmentJourney,
    AppointmentRehearsal,
    plan_appointment,
    reminder_still_valid,
)
from auth import Actor, actor

NOW = datetime.fromisoformat("2026-12-09T12:00:00+05:30")


def event(**changes):
    return AppointmentRehearsal.model_validate(
        {
            "appointment_at": "2026-12-11T10:30:00+05:30",
            "contact_verified": True,
            "confirmation_consent": True,
            "reminder_call_consent": True,
            **changes,
        }
    )


def test_two_reminder_calls_and_selected_confirmation_channel():
    result = plan_appointment(AppointmentJourney(), event(channel="email"), NOW)
    assert [r["channel"] for r in result["items"]] == ["email", "voice_call", "voice_call"]
    assert result["items"][1]["at"] == "2026-12-10T18:00:00+05:30"
    assert result["items"][2]["at"] == "2026-12-11T08:00:00+05:30"
    assert all(r["state"].startswith("Planned") and not r["dispatchable"] for r in result["items"])
    assert result["queued"] == result["sent"] == 0
    assert result == plan_appointment(AppointmentJourney(), event(channel="email"), NOW)


@pytest.mark.parametrize(
    "change",
    [
        {"booking_state": "requested"},
        {"booking_state": "cancelled"},
        {"booking_state": "completed"},
        {"booking_state": "no_show"},
        {"opted_out": True},
        {"contact_verified": False},
    ],
)
def test_unconfirmed_inactive_unverified_or_opted_out_never_schedule(change):
    assert all(
        r["state"] == "Suppressed"
        for r in plan_appointment(AppointmentJourney(), event(**change), NOW)["items"]
    )


def test_separate_permissions_and_disabled_channels():
    result = plan_appointment(
        AppointmentJourney(confirmation_channels=["email"]), event(reminder_call_consent=False), NOW
    )
    assert all(r["state"] == "Suppressed" for r in result["items"])
    result = plan_appointment(AppointmentJourney(), event(confirmation_consent=False), NOW)
    assert result["items"][0]["state"] == "Suppressed"
    assert result["items"][1]["state"].startswith("Planned")


def test_same_day_early_slots_quiet_hours_and_rescheduling():
    late = plan_appointment(AppointmentJourney(), event(appointment_at="2026-12-09T16:00:00+05:30"), NOW)
    assert all(r["state"] == "Suppressed" for r in late["items"][1:])
    early = plan_appointment(AppointmentJourney(), event(appointment_at="2026-12-11T08:30:00+05:30"), NOW)
    assert "Too close" in early["items"][2]["reason"]
    with pytest.raises(ValidationError):
        AppointmentJourney(same_day_time="06:00")
    with pytest.raises(ValidationError):
        event(appointment_at="2026-12-11T10:30:00")
    original = plan_appointment(AppointmentJourney(), event(), NOW)["items"][1]
    assert reminder_still_valid(original, "EXAMPLE-APPT-001", 1, "confirmed", False)
    assert not reminder_still_valid(original, "EXAMPLE-APPT-001", 2, "rescheduled", False)
    assert not reminder_still_valid(original, "EXAMPLE-APPT-001", 1, "cancelled", False)
    assert not reminder_still_valid(original, "EXAMPLE-APPT-001", 1, "confirmed", True)


@pytest.mark.asyncio
async def test_policy_is_saved_and_rehearsal_is_admin_only(client):
    assert (await client.put("/v1/client-workspaces/asiri", json=PROFILE)).status_code == 200
    base = "/v1/client-workspaces/asiri/appointment-journey"
    policy = AppointmentJourney(day_before_time="17:30").model_dump()
    assert (await client.put(base, json=policy)).status_code == 200
    saved = (await client.get("/v1/client-workspaces/asiri")).json()
    assert saved["appointment_journey"]["day_before_time"] == "17:30"
    body = event(appointment_at="2030-12-11T10:30:00+05:30").model_dump(mode="json")
    preview = await client.post(base + "/preview", json=body)
    assert preview.status_code == 200
    assert preview.json()["items"][1]["at"].endswith("17:30:00+05:30")
    assert preview.json()["queued"] == 0
    app.dependency_overrides[actor] = lambda: Actor("outside-user")
    try:
        assert (await client.put(base, json=policy)).status_code == 403
        assert (await client.post(base + "/preview", json=body)).status_code == 403
    finally:
        app.dependency_overrides.clear()
