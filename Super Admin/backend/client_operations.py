"""Tenant-scoped work desk. Staff records are not external transaction confirmations."""

import time

import settings
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import insert, select, update

from auth import Actor, actor, fail
from client_portal import membership
from db import client_records, engine, ident, log, one, transaction
from invitations import administrator
from service_playbooks import BY_ID, PLAYBOOKS, enabled_modules
from workspace_config import profile

router = APIRouter()
STATES = ["Requested", "In review", "Confirmed", "In progress", "Completed", "Needs attention", "Cancelled"]
NEXT = {
    "Requested": ["In review", "Confirmed", "Needs attention", "Cancelled"],
    "In review": ["Confirmed", "In progress", "Completed", "Needs attention", "Cancelled"],
    "Confirmed": ["In progress", "Completed", "Needs attention", "Cancelled"],
    "In progress": ["Completed", "Needs attention", "Cancelled"],
    "Needs attention": ["In review", "Confirmed", "In progress", "Completed", "Cancelled"],
    "Completed": [],
    "Cancelled": [],
}
SL = timezone(timedelta(hours=5, minutes=30))


class Work(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    module: str = Field(max_length=30)
    action: str = Field(max_length=40)
    department_id: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=3, max_length=160)
    reference: str = Field(min_length=2, max_length=100)
    owner: str = Field(default="", max_length=100)
    priority: Literal["Normal", "High", "Urgent"] = "Normal"
    language: Literal["Sinhala", "Tamil", "English", "Mixed"] = "English"
    source_call: str = Field(default="", max_length=100)
    start_at: datetime | None = None
    end_at: datetime | None = None
    resource: str = Field(default="", max_length=100)
    next_action: str = Field(default="", max_length=500)
    due_at: datetime | None = None
    details: dict[str, str] = Field(default_factory=dict, max_length=12)
    evidence: str = Field(default="", max_length=600)
    evidence_reference: str = Field(default="", max_length=160)

    @model_validator(mode="after")
    def coherent(self):
        for value in (self.start_at, self.end_at, self.due_at):
            if value and value.utcoffset() is None:
                raise ValueError("Include the appointment timezone.")
        if bool(self.start_at) != bool(self.end_at):
            raise ValueError("Provide both start and end times.")
        if self.start_at and self.end_at <= self.start_at:
            raise ValueError("End time must be after start time.")
        if self.due_at and (not self.next_action or not self.owner):
            raise ValueError("A follow-up date needs an owner and next action.")
        if self.evidence and not self.evidence_reference:
            raise ValueError("Add the source reference for this outcome evidence.")
        return self


class CreateWork(Work):
    request_key: str = Field(pattern=r"^[a-zA-Z0-9_-]{16,80}$")


class EditWork(Work):
    revision: int = Field(ge=1)
    state: Literal[
        "Requested", "In review", "Confirmed", "In progress", "Completed", "Needs attention", "Cancelled"
    ]
    change_note: str = Field(min_length=3, max_length=500)


async def access(conn, who, org_id, admin=False, write=False):
    config = await profile(conn, org_id)
    if admin:
        await administrator(who)
        policy = {"mode": "all", "department_ids": []}
    else:
        member = await membership(conn, who, org_id, write)
        policy = member.get("access", {"mode": "all", "department_ids": []})
    allowed = {
        d["id"]
        for d in config["departments"]
        if policy["mode"] == "all" or d["id"] in policy["department_ids"]
    }
    return config, allowed


def validate_work(body, config, allowed):
    if body.department_id not in allowed:
        fail("FORBIDDEN", "Choose one of your assigned departments.", 403)
    if body.module not in enabled_modules(config):
        fail("SERVICE_DISABLED", "This service has not been enabled for this company.", 422)
    playbook = BY_ID[body.module]
    action = next((a for a in playbook["actions"] if a["id"] == body.action), None)
    if not action:
        fail("INVALID_ACTION", "Choose a valid action for this service.", 422)
    fields = {f["key"]: f for f in playbook["fields"]}
    if set(body.details) - fields.keys():
        fail("INVALID_FIELDS", "Unexpected service details.", 422)
    for key, spec in fields.items():
        value = body.details.get(key, "").strip()
        if (
            len(value) > 300
            or (spec["required"] and not value)
            or (value and spec["options"] and value not in spec["options"])
        ):
            fail("INVALID_FIELDS", "Check " + spec["label"] + ".", 422)
    return action


async def conflict(conn, org_id, body, state, exclude=""):
    if state not in ("Confirmed", "In progress") or not body.start_at or not body.resource:
        return
    rows = (
        (
            await conn.execute(
                select(client_records).where(
                    client_records.c.org_id == org_id,
                    client_records.c.kind == "operation",
                    client_records.c.state.in_(["Confirmed", "In progress"]),
                )
            )
        )
        .mappings()
        .all()
    )
    for row in rows:
        p = row["payload"]
        if (
            row["id"] == exclude
            or p.get("resource", "").casefold() != body.resource.casefold()
            or not p.get("start_at")
        ):
            continue
        if body.start_at < datetime.fromisoformat(p["end_at"]) and body.end_at > datetime.fromisoformat(
            p["start_at"]
        ):
            fail(
                "SLOT_CONFLICT",
                "This resource has an overlapping confirmed workspace booking. Choose another time. External availability must also be checked.",
                409,
            )


async def operation_data(conn, org_id, config, allowed, department="", sample=False):
    query = select(client_records).where(
        client_records.c.org_id == org_id,
        client_records.c.kind == "operation",
        client_records.c.payload["department_id"].as_string().in_(allowed),
    )
    if department:
        if department not in allowed:
            fail("FORBIDDEN", "Department access is not permitted.", 403)
        query = query.where(client_records.c.payload["department_id"].as_string() == department)
    rows = (await conn.execute(query.order_by(client_records.c.created.desc()).limit(501))).mappings().all()
    items = [dict(r) for r in rows[:500]]
    modules = enabled_modules(config)
    examples = sample_work(config, department, modules) if sample and settings.SAMPLE_DATA else []
    return {
        "catalogue": PLAYBOOKS,
        "enabled": modules,
        "items": items,
        "examples": examples,
        "has_more": len(rows) > 500,
        "states": STATES,
        "transitions": NEXT,
        "external_connected": False,
        "timezone": "Asia/Colombo",
    }


def sample_work(config, department, modules):
    """Generated for display only; never stored or dispatched."""
    dept = next((d["id"] for d in config["departments"] if not department or d["id"] == department), "")
    if not dept:
        return []
    today = datetime.now(SL).replace(hour=10, minute=0, second=0, microsecond=0)
    result = []
    for module in modules:
        p = BY_ID[module]
        for i, action in enumerate(p["actions"]):
            start = today + timedelta(days=i % 3, hours=i)
            state = ["Confirmed", "Requested", "In progress", "Needs attention"][i % 4]
            result.append(
                dict(
                    id=f"example-{module}-{i}",
                    kind="operation",
                    state=state,
                    created=today.timestamp(),
                    sample=True,
                    payload=dict(
                        module=module,
                        action=action["id"],
                        section=action["section"],
                        department_id=dept,
                        title=action["name"] + " · example",
                        reference=f"EXAMPLE-{module.upper()}-{i + 1:03}",
                        owner="Service coordination team",
                        priority="High" if i == 3 else "Normal",
                        language=["Sinhala", "Tamil", "English"][i % 3],
                        source_call="EXAMPLE-CALL-" + str(i + 1),
                        start_at=start.isoformat() if action["section"] == "bookings" else None,
                        end_at=(start + timedelta(minutes=30)).isoformat()
                        if action["section"] == "bookings"
                        else None,
                        resource="Example resource " + str(i + 1),
                        due_at=(start + timedelta(hours=1)).isoformat(),
                        next_action="Check the client system and contact the assigned team",
                        evidence="Fictional staff acknowledgement for exploring the workflow",
                        evidence_reference="EXAMPLE-ACK-" + str(i + 1),
                        details={
                            f["key"]: f["options"][0] if f["options"] else "Example " + f["label"].lower()
                            for f in p["fields"]
                        },
                        revision=1,
                        history=[
                            dict(
                                at=today.timestamp(),
                                state=state,
                                note="Fictional sample only",
                                by="Example team",
                            )
                        ],
                        source="Fictional example",
                    ),
                )
            )
    return result


async def list_work(org_id, who, admin=False, department="", sample=False):
    async with engine.connect() as conn:
        config, allowed = await access(conn, who, org_id, admin)
        return await operation_data(conn, org_id, config, allowed, department, sample and admin)


async def create_work(org_id, body, who, admin=False):
    async with transaction() as conn:
        config, allowed = await access(conn, who, org_id, admin, True)
        action = validate_work(body, config, allowed)
        raw = body.model_dump(mode="json")
        prior = await one(
            conn,
            select(client_records).where(
                client_records.c.org_id == org_id,
                client_records.c.kind == "operation",
                client_records.c.payload["request_key"].as_string() == body.request_key,
            ),
        )
        if prior:
            if prior["payload"].get("initial_request") != raw:
                fail("DUPLICATE_KEY", "This request key was already used for different content.", 409)
            return dict(prior)
        payload = {
            **raw,
            "section": action["section"],
            "revision": 1,
            "source": "Staff record",
            "initial_request": raw,
            "history": [
                {
                    "at": time.time(),
                    "state": "Requested",
                    "note": "Request recorded; no external action performed",
                    "by": who.subject,
                }
            ],
        }
        row = dict(
            id=ident("work"),
            org_id=org_id,
            kind="operation",
            payload=payload,
            state="Requested",
            subject=who.subject,
            created=time.time(),
        )
        await conn.execute(insert(client_records).values(**row))
        await log(conn, who.subject, org_id, "client.operation.created", row["id"])
        return row


async def edit_work(org_id, record_id, body, who, admin=False):
    async with transaction() as conn:
        config, allowed = await access(conn, who, org_id, admin, True)
        row = await one(
            conn,
            select(client_records).where(
                client_records.c.id == record_id,
                client_records.c.org_id == org_id,
                client_records.c.kind == "operation",
            ),
        )
        if not row or row["payload"]["department_id"] not in allowed:
            fail("NOT_FOUND", "Work item not found in your permitted departments.", 404)
        old = row["payload"]
        # Lifecycle edits remain available if a service is subsequently disabled.
        validation_config = {
            **config,
            "service_modules": list(set(enabled_modules(config) + [old["module"]])),
        }
        action = validate_work(body, validation_config, allowed)
        if (body.module, body.action, body.department_id) != (
            old["module"],
            old["action"],
            old["department_id"],
        ):
            fail("IMMUTABLE_SCOPE", "Service, action and department cannot change on an existing item.", 422)
        if body.revision != old["revision"]:
            fail("STALE_REVISION", "This item changed. Reload it before saving.", 409)
        if row["state"] in ("Completed", "Cancelled"):
            fail(
                "TERMINAL_ITEM",
                "Completed and cancelled items are read-only. Create a new linked request.",
                409,
            )
        if body.state != row["state"] and body.state not in NEXT[row["state"]]:
            fail("INVALID_TRANSITION", "Review the request before recording this outcome.", 422)
        if body.state in ("Confirmed", "Completed") and (
            not body.owner or not body.evidence or not body.evidence_reference
        ):
            fail(
                "EVIDENCE_REQUIRED",
                "An owner, outcome note and client-system evidence reference are required.",
                422,
            )
        if (
            body.state == "Confirmed"
            and action["section"] == "bookings"
            and (not body.start_at or not body.resource)
        ):
            fail("SCHEDULE_REQUIRED", "Confirmed bookings require start, end and a resource reference.", 422)
        await conflict(conn, org_id, body, body.state, record_id)
        raw = body.model_dump(mode="json", exclude={"state", "change_note", "revision"})
        payload = {
            **old,
            **raw,
            "revision": old["revision"] + 1,
            "history": old["history"]
            + [{"at": time.time(), "state": body.state, "note": body.change_note, "by": who.subject}],
        }
        changed = await conn.execute(
            update(client_records)
            .where(
                client_records.c.id == record_id,
                client_records.c.org_id == org_id,
                client_records.c.payload["revision"].as_integer() == body.revision,
            )
            .values(payload=payload, state=body.state)
        )
        if changed.rowcount != 1:
            fail("STALE_REVISION", "This item changed. Reload it before saving.", 409)
        await log(conn, who.subject, org_id, "client.operation.updated", record_id)
        return {**dict(row), "payload": payload, "state": body.state}


@router.get("/v1/client-portal/{org_id}/operations")
async def client_list(org_id: str, department: str = "", who: Actor = Depends(actor)):
    return await list_work(org_id, who, department=department)


@router.post("/v1/client-portal/{org_id}/operations")
async def client_create(org_id: str, body: CreateWork, who: Actor = Depends(actor)):
    return await create_work(org_id, body, who)


@router.put("/v1/client-portal/{org_id}/operations/{record_id}")
async def client_edit(org_id: str, record_id: str, body: EditWork, who: Actor = Depends(actor)):
    return await edit_work(org_id, record_id, body, who)


@router.get("/v1/client-workspaces/{org_id}/operations")
async def admin_list(
    org_id: str, department: str = "", sample: bool = False, who: Actor = Depends(administrator)
):
    return await list_work(org_id, who, True, department, sample)


@router.post("/v1/client-workspaces/{org_id}/operations")
async def admin_create(org_id: str, body: CreateWork, who: Actor = Depends(administrator)):
    return await create_work(org_id, body, who, True)


@router.put("/v1/client-workspaces/{org_id}/operations/{record_id}")
async def admin_edit(org_id: str, record_id: str, body: EditWork, who: Actor = Depends(administrator)):
    return await edit_work(org_id, record_id, body, who, True)
