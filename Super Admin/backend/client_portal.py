"""Company portal: isolated client memberships, honest telemetry and saved requests."""

import time

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import insert, select, update

import settings
from auth import Actor, actor, fail
from db import client_invites, client_members, client_records, engine, ident, log, one, transaction
from invitations import administrator
from workspace_config import profile, profiles, scope
from workspace_config import router as config_router
from workspace_outcomes import outcome_focus
from workspace_preferences import MenuPreferences, OverviewPreferences, read_preferences, write_preferences
from workspace_samples import sample_activity

router = APIRouter(prefix="/v1/client-portal")
support_router = APIRouter(prefix="/v1/client-support")
LOCAL_ORG = "local-client-workspace"


def local_workspace(who):
    return settings.DEV_AUTH and who.local and who.subject == "local-operator"


async def membership(conn, who, org_id, write=False):
    if local_workspace(who) and org_id == LOCAL_ORG:
        return {"org_id": LOCAL_ORG, "role": "workspace_admin", "name": "Your organization", "local": True}
    if who.local:
        fail("FORBIDDEN", "This account cannot access that company workspace.", 403)
    row = await one(
        conn,
        select(
            client_members.c.org_id,
            client_members.c.role,
            client_members.c.invite_id,
            client_invites.c.org_name.label("name"),
        )
        .join(client_invites, client_members.c.invite_id == client_invites.c.id)
        .where(client_members.c.org_id == org_id, client_members.c.subject == who.subject),
    )
    if not row or (write and row["role"] not in ("workspace_admin", "supervisor")):
        fail("FORBIDDEN", "Your workspace role does not allow this action.", 403)
    access = await scope(conn, row["invite_id"])
    if not access["enabled"]:
        fail("FORBIDDEN", "Your workspace access has been suspended.", 403)
    return {**dict(row), "access": access, "local": False}


@router.get("/workspaces")
async def workspaces(who: Actor = Depends(actor)):
    if local_workspace(who) and not settings.SAMPLE_DATA:
        return {"items": []}
    if local_workspace(who):
        return {
            "items": [
                {"id": LOCAL_ORG, "name": "Your organization", "role": "workspace_admin", "local": True}
            ]
        }
    if who.local:
        fail("FORBIDDEN", "Client account required.", 403)
    async with engine.connect() as conn:
        rows = (
            (
                await conn.execute(
                    select(
                        client_members.c.org_id.label("id"),
                        client_members.c.role,
                        client_invites.c.org_name.label("name"),
                    )
                    .join(client_invites, client_members.c.invite_id == client_invites.c.id)
                    .where(client_members.c.subject == who.subject)
                )
            )
            .mappings()
            .all()
        )
    return {"items": [dict(r) for r in rows]}


@router.get("/{org_id}/dashboard")
async def dashboard(org_id: str, who: Actor = Depends(actor), department: str = "", sample: bool = False):
    return await dashboard_data(org_id, who, department, sample=sample)


@config_router.get("/{org_id}/preview")
async def preview(
    org_id: str, department: str = "", sample: bool = False, who: Actor = Depends(administrator)
):
    return await dashboard_data(org_id, who, department, preview=True, sample=sample)


async def dashboard_data(org_id, who, department="", preview=False, sample=False):
    sample = sample and settings.SAMPLE_DATA
    from call_activity import activity_data
    from client_onboarding import read_onboarding
    from client_operations import operation_data
    from crm_connector import crm_data

    async with engine.connect() as conn:
        if preview and not settings.SAMPLE_DATA and not await one(conn, select(profiles).where(profiles.c.org_id == org_id)):
            fail("NOT_FOUND", "This company workspace does not exist. Onboard a client in Super Admin first.", 404)
        workspace = (
            {"org_id": org_id, "name": "Your organization", "role": "viewer", "local": True, "preview": True}
            if preview
            else await membership(conn, who, org_id)
        )
        config = await profile(conn, org_id, workspace["name"])
        overview_preferences = await read_preferences(conn, org_id, who.subject)
        onboarding_progress = await read_onboarding(conn, org_id, who.subject)
        workspace["name"] = config["name"]
        access = workspace.get("access", {"mode": "all", "department_ids": [], "enabled": True})
        allowed = {
            d["id"]
            for d in config["departments"]
            if access["mode"] == "all" or d["id"] in access["department_ids"]
        }
        if department and department not in allowed:
            fail("FORBIDDEN", "You cannot access that department.", 403)
        config["departments"] = [d for d in config["departments"] if d["id"] in allowed]
        config["services"] = [
            s
            for s in config["services"]
            if s["department_id"] in allowed and (not department or s["department_id"] == department)
        ]
        workspace["department"] = department
        workspace["access"] = access
        record_query = select(client_records).where(client_records.c.org_id == org_id, client_records.c.kind.not_in(["workspace_agent", "workspace_source"]))
        if access["mode"] == "selected":
            record_query = record_query.where(
                client_records.c.payload["department_id"].as_string().in_(allowed)
            )
        if department:
            record_query = record_query.where(
                client_records.c.payload["department_id"].as_string() == department
            )
        records = (
            (await conn.execute(record_query.order_by(client_records.c.created.desc()).limit(200)))
            .mappings()
            .all()
        )
        operations = await operation_data(
            conn, org_id, config, allowed, department, sample and (preview or workspace["local"])
        )
        crm = await crm_data(
            conn,
            org_id,
            {department} if department else allowed,
            preview or (workspace["role"] == "workspace_admin" and access["mode"] == "all"),
        )
        call_activity = await activity_data(conn, org_id, allowed, department)
        from workspace_operations import snapshot
        agent_operations = await snapshot(conn, org_id, {department} if department else allowed)
        roster = []
        if workspace["role"] == "workspace_admin" and not workspace["local"] and access["mode"] == "all":
            roster = [
                dict(r)
                for r in (
                    await conn.execute(
                        select(client_invites.c.name, client_invites.c.email, client_members.c.role)
                        .join(client_invites, client_members.c.invite_id == client_invites.c.id)
                        .where(client_members.c.org_id == org_id)
                    )
                )
                .mappings()
                .all()
            ]
    # Voice-lab tenants are deliberately NOT mapped to customer organizations implicitly.
    return {
        "workspace": workspace,
        "operations": operations,
        "crm": crm,
        "call_activity": call_activity,
        "branding": config,
        "outcome_focus": outcome_focus(config),
        "overview_preferences": overview_preferences,
        "onboarding": onboarding_progress,
        "sample": sample_activity(config, department) if sample and (preview or workspace["local"]) else None,
        "updated_at": time.time(),
        "runtime_connected": False,
        "metrics": {"calls": None, "resolution": None, "response_ms": None, "credits": None},
        "calls": [],
        "agents": agent_operations["agents"],
        "knowledge": agent_operations["sources"],
        "enquiries": [],
        "members": roster,
        "records": [
            dict(r)
            for r in records
            if r["kind"] not in ("workspace_agent", "workspace_source")
            and (access["mode"] == "all" or r["payload"].get("department_id") in allowed)
            and (not department or r["payload"].get("department_id") == department)
        ],
        "message": "Connect this organization's runtime and billing ledger to receive live activity.",
    }


class SupportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    department_id: str = Field(default="", max_length=80)
    service_id: str = Field(default="", max_length=80)
    subject: str = Field(min_length=3, max_length=160)
    category: str = Field(pattern=r"^(Technical issue|Agent configuration|Billing|Integration|General)$")
    priority: str = Field(pattern=r"^(Normal|High|Urgent)$")
    message: str = Field(min_length=10, max_length=4000)


class CampaignDraft(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    department_id: str = Field(default="", max_length=80)
    service_id: str = Field(default="", max_length=80)
    name: str = Field(min_length=3, max_length=120)
    purpose: str = Field(
        pattern=r"^(Appointment reminders|Lead follow-up|Customer feedback|Service updates|Cold outreach)$"
    )
    language: str = Field(pattern=r"^(Sinhala|Tamil|English|Multilingual)$")
    audience: str = Field(min_length=3, max_length=500)
    instructions: str = Field(min_length=10, max_length=4000)


async def save_record(org_id, kind, payload, who, write=False):
    async with transaction() as conn:
        workspace = await membership(conn, who, org_id, write)
        config = await profile(conn, org_id)
        access = workspace.get("access", {"mode": "all", "department_ids": []})
        department = payload.get("department_id", "")
        valid = {
            d["id"]
            for d in config["departments"]
            if access["mode"] == "all" or d["id"] in access["department_ids"]
        }
        if (department and department not in valid) or (access["mode"] == "selected" and not department):
            fail("FORBIDDEN", "Choose one of your assigned departments.", 403)
        service = payload.get("service_id", "")
        if service and not any(
            s["id"] == service and s["department_id"] == department for s in config["services"]
        ):
            fail("INVALID_SERVICE", "Choose a service belonging to the selected department.", 422)
        row = {
            "id": ident("ticket" if kind == "support" else "campaign"),
            "org_id": org_id,
            "kind": kind,
            "payload": payload,
            "state": "Open" if kind == "support" else "Draft",
            "subject": who.subject,
            "created": time.time(),
        }
        await conn.execute(insert(client_records).values(**row))
        await log(conn, who.subject, org_id, f"client.{kind}.created", row["id"])
    return row


@router.post("/{org_id}/support")
async def support(org_id: str, body: SupportRequest, who: Actor = Depends(actor)):
    return await save_record(org_id, "support", body.model_dump(), who)


@router.post("/{org_id}/campaigns")
async def campaign(org_id: str, body: CampaignDraft, who: Actor = Depends(actor)):
    return await save_record(org_id, "campaign", body.model_dump(), who, True)


class SupportReply(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=3, max_length=4000)
    state: str = Field(pattern=r"^(Open|Investigating|Waiting on client|Resolved)$")


@support_router.get("")
async def support_inbox(who: Actor = Depends(administrator)):
    async with engine.connect() as conn:
        rows = (
            (
                await conn.execute(
                    select(client_records)
                    .where(client_records.c.kind == "support")
                    .order_by(client_records.c.created.desc())
                    .limit(200)
                )
            )
            .mappings()
            .all()
        )
    return {"items": [dict(r) for r in rows]}


@support_router.post("/{ticket_id}/reply")
async def support_reply(ticket_id: str, body: SupportReply, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        row = await one(
            conn,
            select(client_records)
            .where(client_records.c.id == ticket_id, client_records.c.kind == "support")
            .with_for_update(),
        )
        if not row:
            fail("NOT_FOUND", "Support request not found.", 404)
        payload = dict(row["payload"])
        replies = list(payload.get("replies", []))
        if len(replies) >= 100:
            fail("THREAD_LIMIT", "This request has reached its reply limit. Open a follow-up request.", 409)
        replies.append({"message": body.message, "at": time.time(), "author": "ICORENIC support"})
        payload["replies"] = replies
        await conn.execute(
            update(client_records)
            .where(client_records.c.id == ticket_id)
            .values(payload=payload, state=body.state)
        )
        await log(conn, who.subject, row["org_id"], "client.support.replied", ticket_id)
    return {"saved": True}


@router.put("/{org_id}/overview-preferences")
async def save_overview(org_id: str, body: OverviewPreferences, who: Actor = Depends(actor)):
    async with transaction() as conn:
        await membership(conn, who, org_id)
        return await write_preferences(conn, org_id, who.subject, body)


@config_router.put("/{org_id}/overview-preferences")
async def save_preview_overview(org_id: str, body: OverviewPreferences, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        return await write_preferences(conn, org_id, who.subject, body)


@router.put("/{org_id}/menu-preferences")
async def save_menu(org_id: str, body: MenuPreferences, who: Actor = Depends(actor)):
    async with transaction() as conn:
        await membership(conn, who, org_id)
        return await write_preferences(conn, org_id, who.subject, body)


@config_router.put("/{org_id}/menu-preferences")
async def save_preview_menu(org_id: str, body: MenuPreferences, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        return await write_preferences(conn, org_id, who.subject, body)
