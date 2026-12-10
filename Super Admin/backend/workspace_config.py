"""Company branding and department boundaries, owned by platform administrators."""

import base64
import re
import time
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import JSON, Column, Float, String, Table, insert, select, update

from appointment_journey import AppointmentJourney, AppointmentRehearsal, plan_appointment
from auth import Actor, fail
from db import client_invites, engine, log, metadata, one, transaction
from invitations import administrator

profiles = Table(
    "client_workspace_profiles",
    metadata,
    Column("org_id", String, primary_key=True),
    Column("config", JSON, nullable=False),
    Column("updated", Float, nullable=False),
)
scopes = Table(
    "client_department_scopes",
    metadata,
    Column("invite_id", String, primary_key=True),
    Column("config", JSON, nullable=False),
)
router = APIRouter(prefix="/v1/client-workspaces")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Department(Strict):
    id: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,80}$")
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)


class Service(Strict):
    id: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,80}$")
    department_id: str
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=1000)
    handover: str = Field(default="", max_length=300)


class Profile(Strict):
    name: str = Field(min_length=2, max_length=180)
    short_name: str = Field(min_length=2, max_length=40)
    business_focus: Literal["auto", "sales", "service", "healthcare"] = "auto"
    monogram: str = Field(min_length=1, max_length=4)
    logo: str = Field(default="", max_length=88000)
    brand_enabled: bool = False
    brand_color: str = Field(default="#222222", pattern=r"^#[0-9a-fA-F]{6}$")
    brand_accent: str = Field(default="#337765", pattern=r"^#[0-9a-fA-F]{6}$")
    banner_enabled: bool = False
    welcome: str = Field(default="Your workspace, at a glance.", min_length=2, max_length=120)
    subtitle: str = Field(default="Your agents, conversations and customer experience.", max_length=300)
    support_message: str = Field(default="Your ICORENIC team is here.", max_length=200)
    service_modules: (
        list[
            Literal[
                "education",
                "vehicle",
                "salon",
                "clinic",
                "commerce",
                "courier",
                "hotel",
                "property",
                "repair",
                "restaurant",
            ]
        ]
        | None
    ) = Field(default=None, max_length=10)
    appointment_journey: AppointmentJourney = Field(default_factory=AppointmentJourney)
    departments: list[Department] = Field(default_factory=list, max_length=100)
    services: list[Service] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def coherent(self):
        # Managed public branding assets are same-origin files, never remote URLs.
        managed_logo = re.fullmatch(r"/assets/client-branding/[a-z0-9][a-z0-9-]{0,79}\.png", self.logo)
        if self.logo and not managed_logo:
            prefix = "data:image/png;base64,"
            if not self.logo.startswith(prefix):
                raise ValueError("Use a PNG logo.")
            try:
                raw = base64.b64decode(self.logo[len(prefix) :], validate=True)
                if not raw.startswith(b"\x89PNG\r\n\x1a\n") or not 24 <= len(raw) <= 65536:
                    raise ValueError("Invalid PNG.")
                if any(int.from_bytes(raw[n : n + 4], "big") > 512 for n in (16, 20)):
                    raise ValueError("Logo dimensions must be at most 512 pixels.")
            except Exception as exc:
                raise ValueError("Use a valid PNG logo, up to 64 KB and 512 pixels.") from exc
        ids = {d.id for d in self.departments}
        if len(ids) != len(self.departments) or len({s.id for s in self.services}) != len(self.services):
            raise ValueError("Department and service IDs must be unique.")
        if any(s.department_id not in ids for s in self.services):
            raise ValueError("Every service must belong to a configured department.")
        return self


class Scope(Strict):
    mode: Literal["all", "selected"] = "selected"
    department_ids: list[str] = Field(default_factory=list, max_length=100)
    enabled: bool = True


async def profile(conn, org_id, name="Your organization"):
    row = await one(conn, select(profiles).where(profiles.c.org_id == org_id))
    return (
        Profile.model_validate(row["config"]).model_dump()
        if row
        else Profile(name=name, short_name=name[:40], monogram=name[:2].upper()).model_dump()
    )


async def scope(conn, invite_id):
    row = await one(conn, select(scopes).where(scopes.c.invite_id == invite_id))
    return row["config"] if row else {"mode": "all", "department_ids": [], "enabled": True}


async def validate_scope(conn, org_id, value):
    ids = {d["id"] for d in (await profile(conn, org_id))["departments"]}
    if value.mode == "selected" and (not value.department_ids or not set(value.department_ids) <= ids):
        fail("INVALID_DEPARTMENTS", "Select at least one existing department.", 422)
    if value.mode == "all" and value.department_ids:
        fail("INVALID_DEPARTMENTS", "All-department access must not include a department list.", 422)


@router.get("/{org_id}")
async def get_profile(org_id: str, who: Actor = Depends(administrator)):
    async with engine.connect() as conn:
        return await profile(conn, org_id)


@router.put("/{org_id}")
async def put_profile(org_id: str, body: Profile, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        old = await one(conn, select(profiles).where(profiles.c.org_id == org_id))
        value = dict(config=body.model_dump(), updated=time.time())
        if old:
            await conn.execute(update(profiles).where(profiles.c.org_id == org_id).values(**value))
        else:
            await conn.execute(insert(profiles).values(org_id=org_id, **value))
        await log(conn, who.subject, org_id, "client.workspace.configured", org_id)
    return body


@router.get("/{org_id}/access")
async def get_access(org_id: str, who: Actor = Depends(administrator)):
    async with engine.connect() as conn:
        rows = (
            (await conn.execute(select(client_invites).where(client_invites.c.org_id == org_id)))
            .mappings()
            .all()
        )
        return {
            "items": [
                {
                    "id": r["id"],
                    "name": r["name"],
                    "email": r["email"],
                    "role": r["role"],
                    "state": r["state"],
                    "scope": await scope(conn, r["id"]),
                }
                for r in rows
            ]
        }


@router.put("/{org_id}/access/{invite_id}")
async def put_access(org_id: str, invite_id: str, body: Scope, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        if not await one(
            conn,
            select(client_invites).where(client_invites.c.org_id == org_id, client_invites.c.id == invite_id),
        ):
            fail("NOT_FOUND", "Invitation or member not found in this company.", 404)
        await validate_scope(conn, org_id, body)
        old = await one(conn, select(scopes).where(scopes.c.invite_id == invite_id))
        if old:
            await conn.execute(
                update(scopes).where(scopes.c.invite_id == invite_id).values(config=body.model_dump())
            )
        else:
            await conn.execute(insert(scopes).values(invite_id=invite_id, config=body.model_dump()))
        await log(conn, who.subject, org_id, "client.access.updated", invite_id)
    return body


@router.put("/{org_id}/appointment-journey")
async def put_appointment_journey(org_id: str, body: AppointmentJourney, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        config = await profile(conn, org_id)
        if config["business_focus"] != "healthcare":
            fail("INVALID_WORKSPACE", "Choose a healthcare workspace.", 422)
        config["appointment_journey"] = body.model_dump()
        await conn.execute(
            update(profiles).where(profiles.c.org_id == org_id).values(config=config, updated=time.time())
        )
        await log(conn, who.subject, org_id, "client.appointment_journey.configured", org_id)
    return body


@router.post("/{org_id}/appointment-journey/preview")
async def preview_appointment_journey(
    org_id: str, body: AppointmentRehearsal, who: Actor = Depends(administrator)
):
    async with engine.connect() as conn:
        config = await profile(conn, org_id)
    if config["business_focus"] != "healthcare":
        fail("INVALID_WORKSPACE", "Choose a healthcare workspace.", 422)
    return plan_appointment(AppointmentJourney.model_validate(config["appointment_journey"]), body)
