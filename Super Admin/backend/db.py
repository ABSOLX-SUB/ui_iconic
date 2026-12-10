import asyncio
import time
import uuid
from contextlib import asynccontextmanager

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    Float,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    UniqueConstraint,
    event,
    insert,
    select,
)
from sqlalchemy.ext.asyncio import create_async_engine

import settings

metadata = MetaData()
tenants = Table(
    "voice_tenants",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("state", String, nullable=False),
    Column("concurrency", Integer, nullable=False, default=2),
    Column("synthetic", Boolean, nullable=False, default=True),
)
members = Table(
    "voice_memberships",
    metadata,
    Column("subject", String, primary_key=True),
    Column("tenant_id", String, ForeignKey("voice_tenants.id"), primary_key=True),
    Column("role", String, nullable=False),
    Column("revoked", Boolean, nullable=False, default=False),
)
auth_sessions = Table(
    "voice_auth_sessions",
    metadata,
    Column("digest", String, primary_key=True),
    Column("csrf", String, nullable=False),
    Column("subject", String, nullable=False),
    Column("expires", Float, nullable=False),
)
agents = Table(
    "voice_agents",
    metadata,
    Column("id", String, primary_key=True),
    Column("tenant_id", String, ForeignKey("voice_tenants.id"), nullable=False, index=True),
    Column("name", String, nullable=False),
    Column("draft", JSON, nullable=False),
    Column("revision", Integer, nullable=False),
    Column("published", Integer),
    Column("active", Boolean, nullable=False, default=True),
)
versions = Table(
    "voice_agent_versions",
    metadata,
    Column("agent_id", String, ForeignKey("voice_agents.id"), primary_key=True),
    Column("revision", Integer, primary_key=True),
    Column("config", JSON, nullable=False),
    Column("at", Float, nullable=False),
)
calls = Table(
    "voice_calls",
    metadata,
    Column("id", String, primary_key=True),
    Column("tenant_id", String, ForeignKey("voice_tenants.id"), nullable=False, index=True),
    Column("agent_id", String, ForeignKey("voice_agents.id"), nullable=False),
    Column("subject", String, nullable=False),
    Column("idempotency", String, nullable=False),
    Column("mode", String, nullable=False),
    Column("language", String, nullable=False),
    Column("state", String, nullable=False),
    Column("snapshot", JSON, nullable=False),
    Column("revision", Integer, nullable=False),
    Column("generation", Integer, nullable=False, default=0),
    Column("created", Float, nullable=False),
    Column("active_at", Float),
    Column("ended", Float),
    Column("deadline", Float, nullable=False),
    Column("error", String),
    UniqueConstraint("tenant_id", "subject", "idempotency"),
)
jobs = Table(
    "voice_jobs",
    metadata,
    Column("id", String, primary_key=True),
    Column("call_id", String, ForeignKey("voice_calls.id"), nullable=False, index=True),
    Column("key", String, nullable=False),
    Column("kind", String, nullable=False),
    Column("state", String, nullable=False),
    Column("payload", JSON, nullable=False),
    Column("generation", Integer, nullable=False),
    Column("created", Float, nullable=False),
    Column("lease", Float),
    UniqueConstraint("call_id", "key"),
)
events = Table(
    "voice_events",
    metadata,
    Column("seq", Integer, primary_key=True, autoincrement=True),
    Column("call_id", String, ForeignKey("voice_calls.id"), nullable=False, index=True),
    Column("type", String, nullable=False),
    Column("payload", JSON, nullable=False),
    Column("at", Float, nullable=False),
)
heartbeats = Table(
    "voice_workers", metadata, Column("id", String, primary_key=True), Column("at", Float, nullable=False)
)
audit = Table(
    "voice_audit",
    metadata,
    Column("id", String, primary_key=True),
    Column("tenant_id", String, nullable=False),
    Column("subject", String, nullable=False),
    Column("action", String, nullable=False),
    Column("target", String, nullable=False),
    Column("at", Float, nullable=False),
)
callbacks = Table(
    "voice_callbacks",
    metadata,
    Column("id", String, primary_key=True),
    Column("tenant_id", String, ForeignKey("voice_tenants.id"), nullable=False),
    Column("call_id", String, ForeignKey("voice_calls.id"), nullable=False),
    Column("key", String, nullable=False),
    Column("request", Text, nullable=False),
    Column("state", String, nullable=False),
    UniqueConstraint("call_id", "key"),
)


client_invites = Table(
    "client_invitations",
    metadata,
    Column("id", String, primary_key=True),
    Column("org_id", String, nullable=False, index=True),
    Column("org_name", String, nullable=False),
    Column("name", String, nullable=False),
    Column("email", String, nullable=False),
    Column("title", String, nullable=False),
    Column("role", String, nullable=False),
    Column("token_hash", String, unique=True),
    Column("state", String, nullable=False),
    Column("delivery", String, nullable=False),
    Column("generation", Integer, nullable=False, default=1),
    Column("created", Float, nullable=False),
    Column("updated", Float, nullable=False),
    Column("expires", Float, nullable=False),
    Column("created_by", String, nullable=False),
    Column("ttl_hours", Integer, nullable=False, default=48),
    Column("accepted_by", String),
    Column("accepted_at", Float),
)
client_members = Table(
    "client_workspace_memberships",
    metadata,
    Column("org_id", String, primary_key=True),
    Column("subject", String, primary_key=True),
    Column("role", String, nullable=False),
    Column("invite_id", String, ForeignKey("client_invitations.id"), nullable=False),
    Column("created", Float, nullable=False),
)


client_records = Table(
    "client_workspace_records",
    metadata,
    Column("id", String, primary_key=True),
    Column("org_id", String, nullable=False, index=True),
    Column("kind", String, nullable=False),
    Column("payload", JSON, nullable=False),
    Column("state", String, nullable=False),
    Column("subject", String, nullable=False),
    Column("created", Float, nullable=False),
)


def make_engine(url):
    e = create_async_engine(url, pool_pre_ping=True)
    if url.startswith("sqlite"):

        @event.listens_for(e.sync_engine, "connect")
        def connect(dbapi, _):
            cursor = dbapi.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=10000")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()

    return e


settings.PRIVATE.mkdir(exist_ok=True)
engine = make_engine(settings.DATABASE_URL)


@asynccontextmanager
async def transaction(e=engine):
    async with e.connect() as conn:
        if e.dialect.name == "sqlite":
            await conn.exec_driver_sql("BEGIN IMMEDIATE")
        else:
            await conn.begin()
        try:
            yield conn
            await conn.commit()
        except BaseException:
            await conn.rollback()
            raise


def ident(prefix):
    return prefix + "_" + uuid.uuid4().hex


async def one(conn, statement):
    return (await conn.execute(statement)).mappings().first()


async def emit(conn, call_id, kind, payload):
    await conn.execute(insert(events).values(call_id=call_id, type=kind, payload=payload, at=time.time()))


async def log(conn, actor, tenant_id, action, target):
    await conn.execute(
        insert(audit).values(
            id=ident("audit"),
            tenant_id=tenant_id,
            subject=actor,
            action=action,
            target=target,
            at=time.time(),
        )
    )


async def bootstrap():
    """Explicit development seed; migrations must run first. Never seeds production."""
    if not settings.DEV_AUTH or not settings.SAMPLE_DATA:
        return
    async with transaction() as conn:
        if not await one(conn, select(tenants).where(tenants.c.id == "local-voice-lab")):
            await conn.execute(
                insert(tenants).values(
                    id="local-voice-lab",
                    name="ICORENIC local voice lab",
                    state="active",
                    concurrency=2,
                    synthetic=True,
                )
            )
            await conn.execute(
                insert(members).values(
                    subject="local-operator", tenant_id="local-voice-lab", role="owner", revoked=False
                )
            )


if __name__ == "__main__":
    asyncio.run(bootstrap())
