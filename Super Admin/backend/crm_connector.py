"""Custom CRM REST connector: tenant-bound targets, reviewed exports and explicit acknowledgements."""

import asyncio
import hashlib
import json
import os
import re
import time
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import JSON, Column, Float, Integer, String, Table, insert, select, update

import settings
from auth import Actor, actor, fail
from client_operations import access
from client_portal import membership
from crm_sandbox import app as sandbox_app
from db import client_records, engine, log, metadata, one, transaction

router = APIRouter()
connections = Table(
    "client_crm_connections",
    metadata,
    Column("org_id", String, primary_key=True),
    Column("config", JSON, nullable=False),
    Column("revision", Integer, nullable=False),
    Column("tested_revision", Integer),
    Column("tested_at", Float),
    Column("test_status", String),
    Column("updated", Float, nullable=False),
)
syncs = Table(
    "client_crm_syncs",
    metadata,
    Column("id", String, primary_key=True),
    Column("org_id", String, nullable=False, index=True),
    Column("record_id", String, nullable=False),
    Column("department_id", String, nullable=False),
    Column("connection_revision", Integer, nullable=False),
    Column("record_revision", Integer, nullable=False),
    Column("state", String, nullable=False),
    Column("remote_id", String),
    Column("remote_status", String),
    Column("message", String),
    Column("attempts", Integer, nullable=False),
    Column("updated", Float, nullable=False),
)
SOURCE_FIELDS = (
    "id",
    "reference",
    "title",
    "state",
    "department_id",
    "module",
    "action",
    "owner",
    "priority",
    "language",
    "source_call",
    "start_at",
    "end_at",
    "due_at",
    "next_action",
)
DEFAULT_MAPPING = {
    "id": "external_id",
    "reference": "reference",
    "title": "subject",
    "state": "status",
    "owner": "owner",
    "next_action": "next_action",
}
PATH = r"^/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*$"
FIELD = r"^[a-zA-Z][a-zA-Z0-9_]{0,63}$"


class Connection(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(default="Company CRM", min_length=2, max_length=80)
    mode: Literal["sandbox", "custom"] = "sandbox"
    base_url: str = Field(default="", max_length=250)
    health_path: str = Field(default="/health", pattern=PATH)
    records_path: str = Field(default="/records", pattern=PATH)
    response_id: str = Field(default="id", pattern=FIELD)
    response_status: str = Field(default="status", pattern=FIELD)
    mapping: dict[str, str] = Field(
        default_factory=lambda: dict(DEFAULT_MAPPING), min_length=1, max_length=16
    )
    portal_url: str = Field(default="", max_length=500)
    enabled: bool = False
    expected_revision: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_values(self):
        if self.portal_url:
            portal = urlsplit(self.portal_url)
            if (
                portal.scheme != "https"
                or not portal.hostname
                or portal.username
                or portal.password
                or portal.query
                or portal.fragment
            ):
                raise ValueError("Use an HTTPS CRM portal URL without credentials, query or fragment.")
        if self.mode == "custom":
            u = urlsplit(self.base_url)
            if (
                u.scheme != "https"
                or not u.hostname
                or u.username
                or u.password
                or u.query
                or u.fragment
                or u.path not in ("", "/")
            ):
                raise ValueError("Use an HTTPS origin without credentials, query or path.")
            self.base_url = self.base_url.rstrip("/")
        else:
            self.base_url = ""
        if "id" not in self.mapping or set(self.mapping) - set(SOURCE_FIELDS):
            raise ValueError("Map the ICORENIC id and choose only supported fields.")
        if any(not re.fullmatch(FIELD, v) for v in self.mapping.values()) or len(
            set(self.mapping.values())
        ) != len(self.mapping):
            raise ValueError("CRM fields must be unique, simple JSON field names.")
        return self


async def permission(conn, who, org, admin=False, manage=False):
    config, allowed = await access(conn, who, org, admin, write=manage)
    if manage and not admin:
        m = await membership(conn, who, org, True)
        if m["role"] != "workspace_admin" or m.get("access", {}).get("mode", "all") != "all":
            fail(
                "FORBIDDEN",
                "Only an organization-wide workspace administrator can configure or send CRM records.",
                403,
            )
    return allowed


async def connection_row(conn, org):
    return await one(conn, select(connections).where(connections.c.org_id == org))


def target(org, config, write=False):
    """Network destinations and credentials are granted by the server operator, never by browser input."""
    if config["mode"] == "sandbox":
        if not settings.DEV_AUTH:
            fail("SANDBOX_DISABLED", "The local CRM simulator is only available in development.", 403)
        return {"base_url": "http://crm-simulator", "sandbox": True}
    try:
        registry = json.loads(Path(os.environ["ICORENIC_CRM_TARGETS_FILE"]).read_text(encoding="utf-8"))
        entry = registry[org]
        approved = entry["base_url"].rstrip("/")
        if approved != config["base_url"] or urlsplit(approved).scheme != "https":
            raise ValueError()
        if entry["health_path"] != config["health_path"] or entry["records_path"] != config["records_path"]:
            raise ValueError()
        token = os.environ[entry["token_env"]]
        if not token or "\r" in token or "\n" in token:
            raise ValueError()
    except (KeyError, ValueError, OSError, TypeError):
        fail(
            "TARGET_NOT_CONFIGURED",
            "Your setup team must approve this organization's endpoint and configure its server-side credential.",
            422,
        )
    if write and (not entry.get("allow_writes") or not entry.get("idempotency_supported")):
        fail(
            "WRITES_DISABLED",
            "CRM writes require operator approval and verified Idempotency-Key support.",
            403,
        )
    return {**entry, "token": token, "base_url": approved, "sandbox": False}


async def exchange(org, config, method, path, payload=None, key=""):
    endpoint = target(org, config, write=method == "POST")
    if endpoint["sandbox"]:
        transport = httpx.ASGITransport(app=sandbox_app)
        headers = {"X-Workspace": org}
    else:
        transport = None
        headers = {"Authorization": "Bearer " + endpoint["token"]}
    if key:
        headers["Idempotency-Key"] = key
    async with (
        asyncio.timeout(12),
        httpx.AsyncClient(
            transport=transport, timeout=httpx.Timeout(8), follow_redirects=False, trust_env=False
        ) as client,
    ):
        async with client.stream(
            method, endpoint["base_url"] + path, headers=headers, json=payload
        ) as response:
            if not 200 <= response.status_code < 300:
                raise ValueError(
                    "CRM returned HTTP " + str(response.status_code) + ". No confirmation recorded."
                )
            raw = bytearray()
            async for chunk in response.aiter_bytes():
                raw.extend(chunk)
                if len(raw) > 65536:
                    raise ValueError("CRM response exceeded the allowed size.")
            try:
                data = json.loads(raw)
            except (ValueError, UnicodeError):
                raise ValueError("CRM did not return valid JSON.") from None
            if not isinstance(data, dict):
                raise ValueError("CRM must return a JSON object.")
            return data


def safe_error(exc):
    if isinstance(exc, (httpx.TimeoutException, TimeoutError)):
        return "CRM timed out. The result is uncertain; reconcile or retry with the same idempotency key."
    if isinstance(exc, httpx.HTTPError):
        return "CRM connection failed. Check the approved endpoint and network connection."
    return str(exc) if isinstance(exc, ValueError) else "CRM response could not be verified."


async def crm_data(conn, org, allowed, full=False):
    row = await connection_row(conn, org)
    jobs = (
        (
            await conn.execute(
                select(syncs)
                .where(syncs.c.org_id == org, syncs.c.department_id.in_(allowed))
                .order_by(syncs.c.updated.desc())
                .limit(100)
            )
        )
        .mappings()
        .all()
    )
    c = dict(row) if row else None
    if c and not full:
        c["config"] = {k: v for k, v in c["config"].items() if k in ("name", "mode", "enabled", "portal_url")}
    return {
        "connection": c,
        "syncs": [dict(j) for j in jobs],
        "source_fields": SOURCE_FIELDS,
        "default_mapping": DEFAULT_MAPPING,
        "local_sandbox_available": settings.DEV_AUTH,
    }


async def get_config(org, who, admin=False):
    async with engine.connect() as conn:
        allowed = await permission(conn, who, org, admin)
        full = admin
        if not admin:
            m = await membership(conn, who, org)
            full = m["role"] == "workspace_admin" and m.get("access", {}).get("mode", "all") == "all"
        return await crm_data(conn, org, allowed, full)


async def save_config(org, body, who, admin=False):
    if body.mode == "sandbox" and not settings.DEV_AUTH:
        fail("SANDBOX_DISABLED", "Simulator is unavailable in production.", 403)
    async with transaction() as conn:
        await permission(conn, who, org, admin, True)
        row = await connection_row(conn, org)
        revision = row["revision"] if row else 0
        if revision != body.expected_revision:
            fail("CONFLICT", "Connection changed. Refresh before saving.", 409)
        pending = await one(
            conn,
            select(syncs.c.id).where(syncs.c.org_id == org, syncs.c.state.in_(["Sending", "Needs review"])),
        )
        if pending:
            fail("PENDING_SYNC", "Reconcile pending sends before changing the connection.", 409)
        values = dict(
            config=body.model_dump(exclude={"expected_revision"}),
            revision=revision + 1,
            tested_revision=None,
            tested_at=None,
            test_status="Not tested",
            updated=time.time(),
        )
        if row:
            result = await conn.execute(
                update(connections)
                .where(connections.c.org_id == org, connections.c.revision == revision)
                .values(**values)
            )
            if not result.rowcount:
                fail("CONFLICT", "Connection changed. Refresh before saving.", 409)
        else:
            await conn.execute(insert(connections).values(org_id=org, **values))
        await log(conn, who.subject, org, "crm.configured", org)
    return {"revision": revision + 1}


async def test_config(org, who, admin=False):
    async with engine.connect() as conn:
        await permission(conn, who, org, admin, True)
        row = await connection_row(conn, org)
        if not row:
            fail("NOT_CONFIGURED", "Save a connection first.", 422)
    try:
        await exchange(org, row["config"], "GET", row["config"]["health_path"])
        status = "Reachable"
    except (httpx.HTTPError, ValueError, TimeoutError) as exc:
        status = safe_error(exc)
    async with transaction() as conn:
        await conn.execute(
            update(connections)
            .where(connections.c.org_id == org, connections.c.revision == row["revision"])
            .values(
                tested_revision=row["revision"] if status == "Reachable" else None,
                tested_at=time.time(),
                test_status=status,
            )
        )
        await log(conn, who.subject, org, "crm.tested", org)
    return {"status": status, "ok": status == "Reachable"}


async def mapped_record(conn, org, record_id, allowed):
    record = await one(
        conn,
        select(client_records).where(
            client_records.c.id == record_id,
            client_records.c.org_id == org,
            client_records.c.kind == "operation",
            client_records.c.payload["department_id"].as_string().in_(allowed),
        ),
    )
    if not record:
        fail("NOT_FOUND", "Saved request not found. Fictional examples cannot be exported.", 404)
    row = await connection_row(conn, org)
    if not row:
        fail("NOT_CONFIGURED", "Save a CRM connection first.", 422)
    source = {**record["payload"], "id": record["id"], "state": record["state"]}
    payload = {dest: source.get(src) for src, dest in row["config"]["mapping"].items()}
    return record, row, payload


async def preview_export(org, record_id, who, admin=False):
    async with engine.connect() as conn:
        allowed = await permission(conn, who, org, admin, True)
        record, row, payload = await mapped_record(conn, org, record_id, allowed)
        fingerprint = hashlib.sha256(
            json.dumps([row["revision"], record["payload"]["revision"], payload], sort_keys=True).encode()
        ).hexdigest()
        return {
            "payload": payload,
            "fingerprint": fingerprint,
            "mode": row["config"]["mode"],
            "record_revision": record["payload"]["revision"],
            "connection_revision": row["revision"],
        }


class Send(BaseModel):
    model_config = ConfigDict(extra="forbid")
    fingerprint: str = Field(pattern=r"^[a-f0-9]{64}$")


async def send_export(org, record_id, body, who, admin=False):
    async with transaction() as conn:
        allowed = await permission(conn, who, org, admin, True)
        record, row, payload = await mapped_record(conn, org, record_id, allowed)
        cfg = row["config"]
        fingerprint = hashlib.sha256(
            json.dumps([row["revision"], record["payload"]["revision"], payload], sort_keys=True).encode()
        ).hexdigest()
        if body.fingerprint != fingerprint:
            fail("STALE_PREVIEW", "Record or mapping changed. Review the export again.", 409)
        if not cfg["enabled"] or row["tested_revision"] != row["revision"]:
            fail("NOT_READY", "Enable and successfully test this connection before sending.", 422)
        target(org, cfg, True)
        # Stable for this record revision and mapping; uncertain retries reuse this key.
        key = hashlib.sha256((org + ":" + record_id + ":" + fingerprint).encode()).hexdigest()
        unresolved = await one(
            conn,
            select(syncs.c.id).where(
                syncs.c.org_id == org,
                syncs.c.record_id == record_id,
                syncs.c.id != key,
                syncs.c.state.in_(["Sending", "Needs review"]),
            ),
        )
        if unresolved:
            fail(
                "PENDING_SYNC",
                "A previous revision has an uncertain delivery. Reconcile it before sending another revision.",
                409,
            )
        prior = await one(conn, select(syncs).where(syncs.c.id == key))
        if prior and prior["state"] == "Synced":
            return dict(prior)
        if prior and prior["state"] == "Sending" and prior["updated"] > time.time() - 30:
            fail("SYNC_BUSY", "This request is already being sent.", 409)
        values = dict(
            state="Sending",
            updated=time.time(),
            message="Awaiting CRM acknowledgement",
            attempts=(prior["attempts"] if prior else 0) + 1,
        )
        if prior:
            claimed = await conn.execute(
                update(syncs).where(syncs.c.id == key, syncs.c.updated == prior["updated"]).values(**values)
            )
            if not claimed.rowcount:
                fail("SYNC_BUSY", "Another send is in progress.", 409)
        else:
            await conn.execute(
                insert(syncs).values(
                    id=key,
                    org_id=org,
                    record_id=record_id,
                    department_id=record["payload"]["department_id"],
                    connection_revision=row["revision"],
                    record_revision=record["payload"]["revision"],
                    **values,
                )
            )
        await log(conn, who.subject, org, "crm.send_started", record_id)
    try:
        result = await exchange(org, cfg, "POST", cfg["records_path"], payload, key)
        remote = result.get(cfg["response_id"])
        if not isinstance(remote, (str, int)) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,120}", str(remote)):
            raise ValueError("CRM did not return a valid record reference. Reconcile before retrying.")
        # Arbitrary remote text is not copied into logs or business state.
        remote_status = result.get(cfg["response_status"])
        safe_status = (
            remote_status
            if remote_status in ("requested", "accepted", "confirmed", "completed", "cancelled", "pending")
            else "acknowledged"
        )
        values = dict(
            state="Synced",
            remote_id=str(remote),
            remote_status=safe_status,
            message="CRM acknowledged the record. Business completion is separate.",
            updated=time.time(),
        )
    except (httpx.HTTPError, ValueError, TimeoutError, HTTPException) as exc:
        values = dict(state="Needs review", message=safe_error(exc), updated=time.time())
    async with transaction() as conn:
        await conn.execute(update(syncs).where(syncs.c.id == key).values(**values))
        await log(conn, who.subject, org, "crm.send_finished", record_id)
        return dict(await one(conn, select(syncs).where(syncs.c.id == key)))


async def refresh_export(org, sync_id, who, admin=False):
    async with engine.connect() as conn:
        allowed = await permission(conn, who, org, admin, True)
        job = await one(
            conn,
            select(syncs).where(
                syncs.c.id == sync_id,
                syncs.c.org_id == org,
                syncs.c.department_id.in_(allowed),
                syncs.c.state == "Synced",
            ),
        )
        row = await connection_row(conn, org)
        if not job or not row:
            fail("NOT_FOUND", "Acknowledged CRM record not found.", 404)
        if job["connection_revision"] != row["revision"]:
            fail("CONNECTION_CHANGED", "This record belongs to an older connection configuration.", 409)
    cfg = row["config"]
    try:
        data = await exchange(org, cfg, "GET", cfg["records_path"] + "/" + job["remote_id"])
        if str(data.get(cfg["response_id"])) != job["remote_id"]:
            raise ValueError("CRM returned a different record reference.")
        state = data.get(cfg["response_status"])
        state = (
            state
            if state in ("requested", "accepted", "confirmed", "completed", "cancelled", "pending")
            else "acknowledged"
        )
    except (httpx.HTTPError, ValueError, TimeoutError) as exc:
        fail("CRM_READ_FAILED", safe_error(exc), 502)
    async with transaction() as conn:
        await conn.execute(
            update(syncs)
            .where(syncs.c.id == sync_id)
            .values(
                remote_status=state,
                updated=time.time(),
                message="Latest status read from CRM. Local request status is unchanged.",
            )
        )
        await log(conn, who.subject, org, "crm.status_refreshed", job["record_id"])
    return {"remote_status": state}


# Explicit admin routes also serve the existing Super Admin integration surface.
def mount(prefix, admin):
    r = APIRouter(prefix=prefix)

    @r.get("")
    async def read(org_id: str, who: Actor = Depends(actor)):
        return await get_config(org_id, who, admin)

    @r.put("")
    async def save(org_id: str, body: Connection, who: Actor = Depends(actor)):
        return await save_config(org_id, body, who, admin)

    @r.post("/test")
    async def test(org_id: str, who: Actor = Depends(actor)):
        return await test_config(org_id, who, admin)

    @r.get("/records/{record_id}/preview")
    async def preview(org_id: str, record_id: str, who: Actor = Depends(actor)):
        return await preview_export(org_id, record_id, who, admin)

    @r.post("/records/{record_id}/send")
    async def send(org_id: str, record_id: str, body: Send, who: Actor = Depends(actor)):
        return await send_export(org_id, record_id, body, who, admin)

    @r.post("/syncs/{sync_id}/refresh")
    async def refresh(org_id: str, sync_id: str, who: Actor = Depends(actor)):
        return await refresh_export(org_id, sync_id, who, admin)

    router.include_router(r)


mount("/v1/client-portal/{org_id}/crm", False)
mount("/v1/client-workspaces/{org_id}/crm", True)
