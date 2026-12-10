"""Member onboarding and one-time invitation activation keys; no service entitlement."""

import time
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import JSON, Column, Float, Integer, String, Table, insert, select, update

from auth import Actor, actor, fail
from db import engine, log, metadata, one, transaction

activation_keys = Table(
    "client_invitation_activation", metadata,
    Column("invite_id", String, primary_key=True),
    Column("key_hash", String, nullable=False),
    Column("suffix", String, nullable=False),
)
activation_attempts = Table(
    "client_activation_attempts", metadata,
    Column("invite_id", String, primary_key=True),
    Column("attempts", Integer, nullable=False),
    Column("window_start", Float, nullable=False),
)
onboarding = Table(
    "client_member_onboarding", metadata,
    Column("org_id", String, primary_key=True),
    Column("subject", String, primary_key=True),
    Column("config", JSON, nullable=False),
    Column("updated", Float, nullable=False),
)
router = APIRouter(prefix="/v1/client-portal")


class Progress(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    username: str = Field(default="", max_length=40, pattern=r"^$|^[A-Za-z0-9][A-Za-z0-9_.-]{2,39}$")
    display_name: str = Field(default="", max_length=100)
    language: Literal["English", "Sinhala", "Tamil"] = "English"
    goal: Literal["Understand call performance", "Capture leads", "Support customers", "Manage my team"] = "Understand call performance"
    step: Literal["welcome", "preferences", "tour", "complete"] = "welcome"
    tour_index: int = Field(default=0, ge=0, le=4)
    tour_skipped: Literal[False] = False


async def read_onboarding(conn, org_id, subject):
    row = await one(conn, select(onboarding).where(onboarding.c.org_id == org_id, onboarding.c.subject == subject))
    value = dict(row["config"]) if row else Progress().model_dump()
    if value.get("step") == "complete" and (value.get("tour_skipped") or value.get("tour_completed_version") != 1):
        value.update(step="tour", tour_index=0, tour_skipped=False, tour_highest=0)
    return value


@router.get("/{org_id}/onboarding")
async def get_progress(org_id: str, who: Actor = Depends(actor)):
    from client_portal import membership
    async with engine.connect() as conn:
        await membership(conn, who, org_id)
        return await read_onboarding(conn, org_id, who.subject)


@router.put("/{org_id}/onboarding")
async def save_progress(org_id: str, body: Progress, who: Actor = Depends(actor)):
    from client_portal import membership
    if who.local:
        fail("VERIFIED_ACCOUNT_REQUIRED", "Sign in with your invited company account to save onboarding.", 403)
    if body.step in ("tour", "complete") and (not body.username or len(body.display_name) < 2):
        fail("PROFILE_REQUIRED", "Add your name and workspace username before continuing.", 422)
    async with transaction() as conn:
        await membership(conn, who, org_id)
        query = select(onboarding).where(onboarding.c.org_id == org_id, onboarding.c.subject == who.subject)
        row = await one(conn, query.with_for_update())
        previous = await read_onboarding(conn, org_id, who.subject)
        highest = previous.get("tour_highest", 0)
        if body.step == "tour" and body.tour_index > highest + (1 if previous["step"] == "tour" else 0):
            fail("TOUR_ORDER_REQUIRED", "Complete each product tour step in order.", 409)
        if body.step == "complete" and not (previous["step"] == "tour" and previous["tour_index"] == 4 and highest == 4):
            fail("TOUR_REQUIRED", "Complete the full product tour before opening your dashboard.", 409)
        config = body.model_dump()
        config["tour_highest"] = max(highest, body.tour_index if body.step == "tour" else 0)
        config["tour_completed_version"] = 1 if body.step == "complete" else previous.get("tour_completed_version", 0)
        values = {"config": config, "updated": time.time()}
        if row:
            await conn.execute(update(onboarding).where(onboarding.c.org_id == org_id, onboarding.c.subject == who.subject).values(**values))
        else:
            await conn.execute(insert(onboarding).values(org_id=org_id, subject=who.subject, **values))
        await log(conn, who.subject, org_id, "client.onboarding." + body.step, org_id)
    return config
