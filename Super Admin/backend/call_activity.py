"""Durable company call telemetry. No provider calls, recordings or customer charges."""

import hashlib
import json
import math
import time
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import JSON, Column, Float, Integer, String, Table, insert, select, update
from sqlalchemy.exc import IntegrityError

import settings
from auth import Actor, actor, fail
from client_operations import access
from db import engine, log, metadata, one, transaction
from invitations import administrator

router = APIRouter()
calls = Table(
    "company_call_activity",
    metadata,
    Column("id", String, primary_key=True),
    Column("org_id", String, nullable=False, index=True),
    Column("department_id", String, nullable=False),
    Column("external_id", String, nullable=False),
    Column("mode", String, nullable=False),
    Column("revision", Integer, nullable=False),
    Column("state", String, nullable=False),
    Column("started", Float, nullable=False, index=True),
    Column("updated", Float, nullable=False),
    Column("payload", JSON, nullable=False),
)
receipts = Table(
    "company_call_receipts",
    metadata,
    Column("id", String, primary_key=True),
    Column("call_id", String, nullable=False, index=True),
    Column("digest", String, nullable=False),
    Column("revision", Integer, nullable=False),
    Column("at", Float, nullable=False),
)
notes = Table(
    "company_call_notes",
    metadata,
    Column("call_id", String, primary_key=True),
    Column("revision", Integer, nullable=False),
    Column("text", String, nullable=False),
    Column("subject", String, nullable=False),
    Column("updated", Float, nullable=False),
)
SL = timezone(timedelta(hours=5, minutes=30))
TERMINAL = {"Ended", "Failed"}


class CallEvent(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    event_key: str = Field(pattern=r"^[a-zA-Z0-9_-]{16,100}$")
    external_id: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,100}$")
    revision: int = Field(ge=1)
    department_id: str = Field(min_length=1, max_length=80)
    mode: Literal["test", "production"] = "test"
    agent_id: str = Field(default="", max_length=100)
    campaign_id: str = Field(default="", max_length=100)
    reported_credits: float | None = Field(default=None, ge=0, le=100000000, allow_inf_nan=False)
    agent_name: str = Field(min_length=1, max_length=100)
    caller_ref: str = Field(default="Private caller", max_length=80)
    direction: Literal["Inbound", "Outbound"]
    language: Literal["Sinhala", "Tamil", "English", "Mixed"]
    state: Literal["Ringing", "Active", "Ended", "Failed"]
    started_at: datetime
    ended_at: datetime | None = None
    outcome: Literal["Unknown", "Resolved", "Follow-up", "Transferred", "Missed"] = "Unknown"
    summary: str = Field(default="", max_length=2000)
    next_action: str = Field(default="", max_length=500)
    lead_captured: bool = False
    response_ms: float | None = Field(default=None, ge=0, le=300000, allow_inf_nan=False)
    input_tokens: int | None = Field(default=None, ge=0, le=100000000)
    output_tokens: int | None = Field(default=None, ge=0, le=100000000)

    @model_validator(mode="after")
    def coherent(self):
        for value in (self.started_at, self.ended_at):
            if value and value.utcoffset() is None:
                raise ValueError("Include the timestamp timezone.")
            if value and value.timestamp() > time.time() + 60:
                raise ValueError("Call timestamps cannot be in the future.")
        if (self.state in TERMINAL) != bool(self.ended_at):
            raise ValueError("Only ended or failed calls require an end timestamp.")
        if self.ended_at and not 0 <= (self.ended_at - self.started_at).total_seconds() <= 86400:
            raise ValueError("Call duration must be between zero and 24 hours.")
        if self.state not in TERMINAL and self.outcome != "Unknown":
            raise ValueError("A call outcome requires a terminal event.")
        if self.state == "Failed" and self.outcome == "Resolved":
            raise ValueError("A failed call cannot be resolved.")
        return self


class Note(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    revision: int = Field(ge=0)
    text: str = Field(min_length=1, max_length=2000)


def key(*parts):
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False).encode()).hexdigest()


def public(row):
    p = row["payload"]
    return {
        "id": row["id"],
        "external_id": row["external_id"],
        "revision": row["revision"],
        "department_id": row["department_id"],
        "mode": row["mode"],
        "state": row["state"],
        **p,
        "recording_status": "Not connected",
        "duration_seconds": (
            round(
                (
                    datetime.fromisoformat(p["ended_at"]) - datetime.fromisoformat(p["started_at"])
                ).total_seconds(),
                2,
            )
            if p.get("ended_at")
            else None
        ),
    }


async def ingest(org_id, body, who):
    # An operator-authorized adapter endpoint, not an unauthenticated provider webhook.
    await administrator(who)
    if body.mode == "test" and not settings.DEV_AUTH:
        fail("TEST_DISABLED", "Test telemetry requires the local development environment.", 403)
    payload = body.model_dump(mode="json", exclude={"event_key", "revision", "external_id"})
    digest = key(body.model_dump(mode="json"))
    call_id, receipt_id = key(org_id, body.mode, body.external_id), key(org_id, body.event_key)
    try:
        async with transaction() as conn:
            _, allowed = await access(conn, who, org_id, admin=True)
            if body.department_id not in allowed:
                fail("FORBIDDEN", "Call department is outside this organization.", 403)
            from db import client_records
            for linked_id, kind in [(body.agent_id, "workspace_agent"), (body.campaign_id, "campaign")]:
                if linked_id:
                    linked = await one(conn, select(client_records).where(
                        client_records.c.id == linked_id, client_records.c.org_id == org_id,
                        client_records.c.kind == kind,
                    ))
                    if not linked or linked["payload"].get("department_id") != body.department_id:
                        fail("INVALID_LINK", "Call links must belong to the same company and department.", 422)
            previous = await one(conn, select(receipts).where(receipts.c.id == receipt_id))
            if previous:
                if previous["digest"] != digest:
                    fail(
                        "IDEMPOTENCY_CONFLICT", "This event key was already used for different content.", 409
                    )
                return {"id": call_id, "revision": previous["revision"], "duplicate": True}
            old = await one(conn, select(calls).where(calls.c.id == call_id).with_for_update())
            if body.revision != (old["revision"] + 1 if old else 1):
                fail("REVISION_CONFLICT", "Send the next consecutive event revision.", 409)
            if old:
                if old["state"] in TERMINAL:
                    fail("CALL_ENDED", "Ended call telemetry is immutable. Add a review note instead.", 409)
                for field in (
                    "agent_id",
                    "campaign_id",
                    "department_id",
                    "started_at",
                    "agent_name",
                    "direction",
                    "language",
                    "caller_ref",
                ):
                    if old["payload"].get(field, "") != payload[field]:
                        fail("IDENTITY_CONFLICT", "Call identity cannot change during a session.", 409)
                if old["state"] == "Active" and body.state == "Ringing":
                    fail("STATE_CONFLICT", "An active call cannot return to ringing.", 409)
            values = dict(
                org_id=org_id,
                department_id=body.department_id,
                external_id=body.external_id,
                mode=body.mode,
                revision=body.revision,
                state=body.state,
                started=body.started_at.timestamp(),
                updated=time.time(),
                payload=payload,
            )
            if old:
                await conn.execute(update(calls).where(calls.c.id == call_id).values(**values))
            else:
                await conn.execute(insert(calls).values(id=call_id, **values))
            await conn.execute(
                insert(receipts).values(
                    id=receipt_id, call_id=call_id, digest=digest, revision=body.revision, at=time.time()
                )
            )
            await log(conn, who.subject, org_id, "call.event." + body.state.lower(), call_id)
    except IntegrityError:
        fail("CONCURRENT_EVENT", "Another event arrived concurrently. Retry with the same event key.", 409)
    return {"id": call_id, "revision": body.revision, "duplicate": False}


def report(rows):
    items = [public(r) for r in rows]
    completed = [c for c in items if c["duration_seconds"] is not None]
    latency = sorted(c["response_ms"] for c in items if c.get("response_ms") is not None)
    buckets = [{"hour": h, "inbound": 0, "outbound": 0} for h in range(24)]
    for c in items:
        h = datetime.fromisoformat(c["started_at"]).astimezone(SL).hour
        buckets[h][c["direction"].lower()] += 1
    seconds = sum(c["duration_seconds"] for c in completed)
    return {
        "calls": len(items),
        "active": sum(c["state"] not in TERMINAL for c in items),
        "resolved": sum(c["outcome"] == "Resolved" for c in items),
        "handovers": sum(c["outcome"] == "Transferred" for c in items),
        "callbacks": sum(c["outcome"] == "Follow-up" for c in items),
        "leads": sum(c["lead_captured"] for c in items),
        "failed": sum(c["state"] == "Failed" for c in items),
        "seconds": round(seconds, 2),
        "duration_count": len(completed),
        "average_seconds": round(seconds / len(completed), 2) if completed else None,
        "response_p95_ms": latency[math.ceil(len(latency) * 0.95) - 1] if latency else None,
        "response_sample_count": len(latency),
        "hours": buckets,
        "input_tokens": sum(c["input_tokens"] for c in items)
        if items and all(c["input_tokens"] is not None for c in items)
        else None,
        "output_tokens": sum(c["output_tokens"] for c in items)
        if items and all(c["output_tokens"] is not None for c in items)
        else None,
        "credits": None,
    }


async def activity_data(conn, org_id, allowed, department="", days=7, mode="production"):
    if department and department not in allowed:
        fail("FORBIDDEN", "You cannot access that department.", 403)
    query = (
        select(calls)
        .where(
            calls.c.org_id == org_id,
            calls.c.department_id.in_({department} if department else allowed),
            calls.c.mode == mode,
            calls.c.started >= time.time() - days * 86400,
        )
        .order_by(calls.c.started.desc(), calls.c.id)
    )
    rows = (await conn.execute(query.limit(1001))).mappings().all()
    limited = len(rows) > 1000
    rows = rows[:1000]
    return {
        "items": [public(r) for r in rows],
        "metrics": report(rows),
        "days": days,
        "mode": mode,
        "has_more": limited,
        "scope": "Latest 1,000 calls" if limited else "Calls in selected period",
        "runtime_connected": False,
        "recordings_connected": False,
        "source": "Stored call events",
        "updated_at": time.time(),
    }


async def listing(org_id, who, admin=False, department="", days=7, mode="production"):
    async with engine.connect() as conn:
        _, allowed = await access(conn, who, org_id, admin)
        return await activity_data(conn, org_id, allowed, department, days, mode)


async def detail(org_id, call_id, who, admin=False):
    async with engine.connect() as conn:
        _, allowed = await access(conn, who, org_id, admin)
        row = await one(
            conn,
            select(calls).where(
                calls.c.id == call_id, calls.c.org_id == org_id, calls.c.department_id.in_(allowed)
            ),
        )
        if not row:
            fail("NOT_FOUND", "Call not found in your permitted departments.", 404)
        note = await one(conn, select(notes).where(notes.c.call_id == call_id))
        return {"call": public(row), "note": dict(note) if note else None}


async def save_note(org_id, call_id, body, who, admin=False):
    async with transaction() as conn:
        _, allowed = await access(conn, who, org_id, admin, write=True)
        row = await one(
            conn,
            select(calls)
            .where(calls.c.id == call_id, calls.c.org_id == org_id, calls.c.department_id.in_(allowed))
            .with_for_update(),
        )
        if not row:
            fail("NOT_FOUND", "Call not found.", 404)
        old = await one(conn, select(notes).where(notes.c.call_id == call_id))
        if body.revision != (old["revision"] if old else 0):
            fail("REVISION_CONFLICT", "This review note changed. Reopen the call before saving.", 409)
        values = dict(revision=body.revision + 1, text=body.text, subject=who.subject, updated=time.time())
        if old:
            await conn.execute(update(notes).where(notes.c.call_id == call_id).values(**values))
        else:
            await conn.execute(insert(notes).values(call_id=call_id, **values))
        await log(conn, who.subject, org_id, "call.note.saved", call_id)
    return {"call_id": call_id, **values}


@router.post("/v1/client-workspaces/{org_id}/call-events")
async def receive(org_id: str, body: CallEvent, who: Actor = Depends(administrator)):
    return await ingest(org_id, body, who)


# Explicit routes keep admin and client authorization distinct.
@router.get("/v1/client-workspaces/{org_id}/call-activity")
async def admin_list(
    org_id: str,
    department: str = "",
    days: int = Query(7, ge=1, le=90),
    mode: Literal["production", "test"] = "production",
    who: Actor = Depends(administrator),
):
    return await listing(org_id, who, True, department, days, mode)


@router.get("/v1/client-portal/{org_id}/call-activity")
async def client_list(
    org_id: str,
    department: str = "",
    days: int = Query(7, ge=1, le=90),
    mode: Literal["production", "test"] = "production",
    who: Actor = Depends(actor),
):
    return await listing(org_id, who, False, department, days, mode)


@router.get("/v1/client-workspaces/{org_id}/call-activity/{call_id}")
async def admin_detail(org_id: str, call_id: str, who: Actor = Depends(administrator)):
    return await detail(org_id, call_id, who, True)


@router.get("/v1/client-portal/{org_id}/call-activity/{call_id}")
async def client_detail(org_id: str, call_id: str, who: Actor = Depends(actor)):
    return await detail(org_id, call_id, who)


@router.put("/v1/client-workspaces/{org_id}/call-activity/{call_id}/note")
async def admin_note(org_id: str, call_id: str, body: Note, who: Actor = Depends(administrator)):
    return await save_note(org_id, call_id, body, who, True)


@router.put("/v1/client-portal/{org_id}/call-activity/{call_id}/note")
async def client_note(org_id: str, call_id: str, body: Note, who: Actor = Depends(actor)):
    return await save_note(org_id, call_id, body, who)
