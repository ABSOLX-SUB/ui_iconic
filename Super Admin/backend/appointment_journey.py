"""Appointment communication policy and side-effect-free scheduling rehearsal.

No provider dispatch occurs here. Production must revalidate the booking revision,
recipient authorization, consent and delivery idempotency before every attempt.
"""

from datetime import datetime, timedelta, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

SL = timezone(timedelta(hours=5, minutes=30))
TIME = r"^(?:[01]\d|2[0-3]):[0-5]\d$"


class AppointmentJourney(BaseModel):
    model_config = ConfigDict(extra="forbid")
    confirmation_channels: list[Literal["whatsapp", "email"]] = Field(
        default_factory=lambda: ["whatsapp", "email"], min_length=1, max_length=2
    )
    day_before: bool = True
    day_before_time: str = Field(default="18:00", pattern=TIME)
    same_day: bool = True
    same_day_time: str = Field(default="08:00", pattern=TIME)
    quiet_start: str = Field(default="20:00", pattern=TIME)
    quiet_end: str = Field(default="08:00", pattern=TIME)
    minimum_lead_minutes: int = Field(default=60, ge=15, le=240)
    staff_team: str = Field(default="Appointment coordination team", min_length=2, max_length=120)

    @model_validator(mode="after")
    def valid_window(self):
        if len(set(self.confirmation_channels)) != len(self.confirmation_channels):
            raise ValueError("Choose each confirmation channel once.")
        if self.quiet_start <= self.quiet_end:
            raise ValueError("Quiet hours must run overnight, for example 20:00 to 08:00.")
        for enabled, value in [(self.day_before, self.day_before_time), (self.same_day, self.same_day_time)]:
            if enabled and not self.quiet_end <= value < self.quiet_start:
                raise ValueError("Reminder times must be outside quiet hours.")
        return self


class AppointmentRehearsal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    appointment_at: datetime
    booking_state: Literal["requested", "confirmed", "rescheduled", "cancelled", "completed", "no_show"] = (
        "confirmed"
    )
    booking_reference: str = Field(default="EXAMPLE-APPT-001", pattern=r"^[A-Za-z][A-Za-z0-9_-]{2,79}$")
    revision: int = Field(default=1, ge=1, le=1000000)
    contact_verified: bool = False
    confirmation_consent: bool = False
    reminder_call_consent: bool = False
    channel: Literal["whatsapp", "email"] = "whatsapp"
    opted_out: bool = False

    @model_validator(mode="after")
    def timezone_required(self):
        if self.appointment_at.utcoffset() is None:
            raise ValueError("Appointment time must include its timezone.")
        return self


def plan_appointment(policy, event, now=None):
    """Calculate only. Suppressed items stay visible with an explanation."""
    now = (now or datetime.now(timezone.utc)).astimezone(SL)
    appointment = event.appointment_at.astimezone(SL)
    items = []
    inactive = event.booking_state not in ("confirmed", "rescheduled")

    def item(kind, when, channel, consent, enabled=True):
        reason = ""
        if not enabled:
            reason = "Disabled in the saved policy"
        elif inactive:
            reason = "Booking is not active and hospital-confirmed"
        elif appointment <= now:
            reason = "Appointment has already started or passed"
        elif event.opted_out:
            reason = "Patient opted out"
        elif not event.contact_verified:
            reason = "Recipient has not been verified by the hospital"
        elif not consent:
            reason = "Permission for this communication has not been recorded"
        elif channel not in policy.confirmation_channels and kind == "confirmation":
            reason = "Selected confirmation channel is disabled"
        elif kind != "confirmation" and when <= now:
            reason = "Reminder time has passed; do not send a late duplicate"
        elif kind != "confirmation" and when > appointment - timedelta(minutes=policy.minimum_lead_minutes):
            reason = "Too close to the appointment; arrange staff follow-up if needed"
        items.append(
            {
                "kind": kind,
                "channel": channel,
                "at": when.isoformat(),
                "state": "Suppressed" if reason else "Planned · rehearsal only",
                "reason": reason or "Awaiting connected provider and production authorization",
                "idempotency_key": f"{event.booking_reference}:v{event.revision}:{kind}:{channel}",
                "dispatchable": False,
            }
        )

    item("confirmation", now, event.channel, event.confirmation_consent)
    for kind, days, value, enabled in [
        ("day_before", 1, policy.day_before_time, policy.day_before),
        ("appointment_morning", 0, policy.same_day_time, policy.same_day),
    ]:
        hour, minute = map(int, value.split(":"))
        when = (appointment - timedelta(days=days)).replace(hour=hour, minute=minute, second=0, microsecond=0)
        item(kind, when, "voice_call", event.reminder_call_consent, enabled)
    return {
        "mode": "rehearsal",
        "timezone": "Asia/Colombo",
        "appointment_at": appointment.isoformat(),
        "items": items,
        "sent": 0,
        "queued": 0,
        "next_step": "Hospital-authorized scheduling, contact verification, WhatsApp/email and voice providers must be connected before delivery.",
        "on_change": "Rescheduling invalidates every older revision; cancellation stops pending reminders. Re-read booking state and consent before dispatch.",
    }


def reminder_still_valid(job, current_reference, current_revision, state, opted_out):
    """Fail closed on stale booking events, opt-outs or completed appointments."""
    return bool(
        not opted_out
        and state in ("confirmed", "rescheduled")
        and job["idempotency_key"].startswith(f"{current_reference}:v{current_revision}:")
    )
