"""Tenant-scoped agent briefs and approved knowledge. Does not activate a voice runtime."""

import re
import time
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import insert, select, update

from auth import Actor, actor, fail
from db import client_records, engine, ident, log, one, transaction
from invitations import administrator
from workspace_config import profiles

router = APIRouter()
KINDS = {"agent", "source"}


class Entry(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    revision: int = Field(default=0, ge=0)
    department_id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=2, max_length=120)


class Agent(Entry):
    job: str = Field(min_length=3, max_length=500)
    language: Literal["Sinhala", "Tamil", "English", "Mixed"] = "English"
    voice: str = Field(default="", max_length=100)
    phone: str = Field(default="", max_length=40, pattern=r"^[+\d ()-]*$")
    greeting: str = Field(default="", max_length=1000)
    hours: str = Field(default="", max_length=200)
    transfer: str = Field(default="", max_length=200)
    instructions: str = Field(default="", max_length=4000)
    source_ids: list[str] = Field(default_factory=list, max_length=50)
    state: Literal["Draft", "Configured", "Suspended"] = "Draft"


class Source(Entry):
    text: str = Field(min_length=10, max_length=30000)
    reference: str = Field(default="", max_length=300)
    state: Literal["Draft", "Approved", "Withdrawn"] = "Draft"
    review_on: date | None = None


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: str = Field(min_length=3, max_length=500)
    department: str = Field(default="", max_length=80)
    agent_id: str = Field(default="", max_length=100)


async def permission(conn, who, org, admin=False):
    from client_operations import access

    if not await one(conn, select(profiles.c.org_id).where(profiles.c.org_id == org)):
        fail("NOT_FOUND", "Save the company workspace and departments first.", 404)
    return await access(conn, who, org, admin=admin)


async def entries(conn, org, allowed):
    return (
        (
            await conn.execute(
                select(client_records)
                .where(
                    client_records.c.org_id == org,
                    client_records.c.kind.in_(["workspace_agent", "workspace_source"]),
                    client_records.c.payload["department_id"].as_string().in_(allowed),
                )
                .order_by(client_records.c.created.desc())
            )
        )
        .mappings()
        .all()
    )


def ready(row):
    p = row["payload"]
    return row["state"] == "Approved" and (
        not p.get("review_on") or p["review_on"] >= date.today().isoformat()
    )


def public(row, admin=False):
    p = dict(row["payload"])
    if not admin:
        p.pop("text", None)
        p.pop("instructions", None)
    return {
        **p,
        "id": row["id"],
        "state": row["state"],
        "updated": row["created"],
        **({"searchable": ready(row)} if row["kind"] == "workspace_source" else {}),
    }


async def snapshot(conn, org, allowed):
    rows = await entries(conn, org, allowed)
    return {
        "agents": [public(r) for r in rows if r["kind"] == "workspace_agent"],
        "sources": [public(r) for r in rows if r["kind"] == "workspace_source"],
    }


async def save_entry(org, kind, body, who, entry_id=""):
    async with transaction() as conn:
        _, allowed = await permission(conn, who, org, True)
        if body.department_id not in allowed:
            fail("INVALID_DEPARTMENT", "Choose a saved company department.", 422)
        rows = await entries(conn, org, allowed)
        old = next((r for r in rows if r["id"] == entry_id and r["kind"] == "workspace_" + kind), None)
        if entry_id and not old:
            fail("NOT_FOUND", "Configuration not found in this workspace.", 404)
        if body.revision != (old["payload"]["revision"] if old else 0):
            fail("REVISION_CONFLICT", "This configuration changed. Reopen it before saving.", 409)
        if not old and len(rows) >= 500:
            fail("LIMIT_REACHED", "This workspace has reached its 500 configuration limit.", 409)
        if kind == "agent":
            permitted = {
                r["id"]
                for r in rows
                if r["kind"] == "workspace_source" and r["payload"]["department_id"] == body.department_id
            }
            if not set(body.source_ids) <= permitted:
                fail("INVALID_SOURCE", "Link knowledge from the agent's own department.", 422)
        if old and old["payload"]["department_id"] != body.department_id:
            fail("DEPARTMENT_IMMUTABLE", "Create a new configuration to move departments.", 422)
        payload = body.model_dump(mode="json")
        payload["revision"] += 1
        values = dict(payload=payload, state=body.state, created=time.time(), subject=who.subject)
        if old:
            result = await conn.execute(
                update(client_records)
                .where(
                    client_records.c.id == entry_id,
                    client_records.c.payload["revision"].as_integer() == body.revision,
                )
                .values(**values)
            )
            if result.rowcount != 1:
                fail("REVISION_CONFLICT", "Configuration changed. Reload before saving.", 409)
        else:
            entry_id = ident(kind)
            await conn.execute(
                insert(client_records).values(id=entry_id, org_id=org, kind="workspace_" + kind, **values)
            )
        await log(conn, who.subject, org, "workspace." + kind + ".saved", entry_id)
    return {"id": entry_id, "revision": payload["revision"]}


@router.get("/v1/client-workspaces/{org}/agent-operations")
async def configuration(org: str, who: Actor = Depends(administrator)):
    async with engine.connect() as conn:
        if not await one(conn, select(profiles.c.org_id).where(profiles.c.org_id == org)):
            return {"agents": [], "sources": []}
        _, allowed = await permission(conn, who, org, True)
        rows = await entries(conn, org, allowed)
        return {
            "agents": [public(r, True) for r in rows if r["kind"] == "workspace_agent"],
            "sources": [public(r, True) for r in rows if r["kind"] == "workspace_source"],
        }


@router.post("/v1/client-workspaces/{org}/agent-operations/agents")
@router.put("/v1/client-workspaces/{org}/agent-operations/agents/{entry_id}")
async def save_agent(org: str, body: Agent, entry_id: str = "", who: Actor = Depends(administrator)):
    return await save_entry(org, "agent", body, who, entry_id)


@router.post("/v1/client-workspaces/{org}/agent-operations/sources")
@router.put("/v1/client-workspaces/{org}/agent-operations/sources/{entry_id}")
async def save_source(org: str, body: Source, entry_id: str = "", who: Actor = Depends(administrator)):
    return await save_entry(org, "source", body, who, entry_id)


async def search(org, body, who, admin=False):
    async with engine.connect() as conn:
        _, allowed = await permission(conn, who, org, admin)
        if body.department:
            if body.department not in allowed:
                fail("FORBIDDEN", "You cannot access this department.", 403)
            allowed = {body.department}
        rows = await entries(conn, org, allowed)
        source_ids = None
        if body.agent_id:
            agent = next(
                (r for r in rows if r["id"] == body.agent_id and r["kind"] == "workspace_agent"), None
            )
            if not agent:
                fail("NOT_FOUND", "Agent not found in your departments.", 404)
            source_ids = set(agent["payload"].get("source_ids", []))
        # Local, deterministic retrieval. No LLM output, external requests or customer data lookup.
        terms = set(re.findall(r"[^\W_]+", body.question.casefold(), re.UNICODE)) - {
            "the",
            "a",
            "is",
            "what",
            "how",
            "do",
            "i",
            "to",
            "of",
            "and",
            "are",
            "can",
            "you",
        }
        matches = []
        for row in rows:
            if (
                row["kind"] != "workspace_source"
                or not ready(row)
                or (source_ids is not None and row["id"] not in source_ids)
            ):
                continue
            for paragraph in re.split(r"\n\s*\n", row["payload"]["text"]):
                words = set(re.findall(r"[^\W_]+", paragraph.casefold(), re.UNICODE))
                score = len(words & terms)
                if score:
                    matches.append(
                        {
                            "source_id": row["id"],
                            "title": row["payload"]["name"],
                            "reference": row["payload"].get("reference", ""),
                            "excerpt": paragraph[:1500],
                            "score": score,
                        }
                    )
        matches.sort(key=lambda x: (-x["score"], x["source_id"]))
        return {
            "mode": "source-excerpts",
            "matches": matches[:4],
            "message": "Approved source passages. This checks retrieval, not a generated voice response."
            if matches
            else "No approved matching passage found. Ask your setup team to review the knowledge.",
        }


@router.post("/v1/client-portal/{org}/knowledge-test")
async def client_search(org: str, body: Question, who: Actor = Depends(actor)):
    return await search(org, body, who)


@router.post("/v1/client-workspaces/{org}/knowledge-test")
async def admin_search(org: str, body: Question, who: Actor = Depends(administrator)):
    return await search(org, body, who, True)
