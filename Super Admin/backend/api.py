import secrets
import time
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, Request, Response
from fastapi.exceptions import HTTPException, RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import delete, func, insert, select, update

import settings
from auth import Actor, actor, authorize, authorized_call, digest, fail
from call_activity import router as call_activity_router
from client_onboarding import router as onboarding_router
from client_operations import router as operations_router
from client_portal import router as client_portal_router
from client_portal import support_router
from crm_connector import router as crm_router
from db import (
    agents,
    auth_sessions,
    bootstrap,
    calls,
    emit,
    engine,
    events,
    heartbeats,
    ident,
    jobs,
    log,
    members,
    one,
    tenants,
    transaction,
    versions,
)
from invitations import client_portal_origin
from invitations import router as invitation_router
from workspace_chat import router as workspace_chat_router
from workspace_config import router as workspace_config_router
from workspace_operations import router as workspace_operations_router


@asynccontextmanager
async def lifespan(app):
    await bootstrap()
    yield
    await engine.dispose()


app = FastAPI(title="ICORENIC Voice API", version="0.1.0", lifespan=lifespan)

app.include_router(invitation_router)
app.include_router(onboarding_router)
app.include_router(client_portal_router)
app.include_router(operations_router)
app.include_router(crm_router)
app.include_router(call_activity_router)
app.include_router(workspace_operations_router)
app.include_router(workspace_config_router)
app.include_router(support_router)
app.include_router(workspace_chat_router)


@app.middleware("http")
async def guards(request: Request, next_handler):
    request_id = ident("req")
    if settings.DEV_AUTH:
        peer = request.client.host if request.client else ""
        host = request.headers.get("host", "").split(":")[0]
        if peer not in ("127.0.0.1", "::1", "testclient") or host not in (
            "localhost",
            "127.0.0.1",
            "testserver",
        ):
            return JSONResponse(
                {"error": {"code": "LOCAL_ONLY", "message": "Development service is loopback only."}},
                status_code=403,
            )
    origin = request.headers.get("origin")
    allowed_origins = {settings.ORIGIN}
    if (
        request.url.path in ("/v1/client-invitations/accept", "/v1/client-invitations/inspect", "/v1/client-invitations/verify-code")
        or request.url.path.startswith("/v1/client-portal/")
    ) and client_portal_origin():
        allowed_origins.add(client_portal_origin())
    if origin and origin not in allowed_origins:
        return JSONResponse(
            {"error": {"code": "ORIGIN_REJECTED", "message": "Origin is not allowed."}}, status_code=403
        )
    if request.headers.get("sec-fetch-site") in ("cross-site", "same-site"):
        return JSONResponse(
            {"error": {"code": "CROSS_SITE", "message": "Use the configured same-origin application."}},
            status_code=403,
        )
    if request.method not in ("GET", "HEAD", "OPTIONS") and origin not in allowed_origins:
        return JSONResponse(
            {"error": {"code": "ORIGIN_REQUIRED", "message": "Same-origin request required."}},
            status_code=403,
        )
    try:
        length = int(request.headers.get("content-length", "0") or 0)
    except ValueError:
        return JSONResponse(
            {"error": {"code": "INVALID_LENGTH", "message": "Invalid Content-Length."}}, status_code=400
        )
    # Only company-profile saves need space for a bounded inline PNG logo.
    profile_save = (
        request.method == "PUT"
        and request.url.path.startswith("/v1/client-workspaces/")
        and request.url.path.count("/") == 3
    )
    body_limit = 128000 if profile_save else 32000
    if length > body_limit:
        return JSONResponse(
            {"error": {"code": "TOO_LARGE", "message": "Request exceeds the permitted size."}},
            status_code=413,
        )
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > body_limit:
                return JSONResponse(
                    {"error": {"code": "TOO_LARGE", "message": "Request exceeds the permitted size."}},
                    status_code=413,
                )
        request._body = bytes(body)
    response = await next_handler(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.exception_handler(HTTPException)
async def http_error(request, error):
    return JSONResponse({"error": error.detail}, status_code=error.status_code)


@app.exception_handler(RequestValidationError)
async def validation_error(request, error):
    return JSONResponse(
        {
            "error": {
                "code": "INVALID_INPUT",
                "message": "Invalid or missing fields.",
                "fields": [str(e["loc"][-1]) for e in error.errors()],
            }
        },
        status_code=422,
    )


@app.exception_handler(Exception)
async def unexpected_error(request, error):
    return JSONResponse(
        {
            "error": {
                "code": "SERVICE_ERROR",
                "message": "Operation failed. No successful result is confirmed.",
            }
        },
        status_code=500,
    )


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AgentConfig(Strict):
    name: str = Field(min_length=1, max_length=120)
    greeting: str = Field(min_length=1, max_length=1000)
    instructions: str = Field(min_length=1, max_length=5000)
    languages: list[Literal["en", "si", "ta", "si-en", "ta-en"]] = Field(min_length=1, max_length=5)
    voice: str = "default"
    disclosure: str = Field(
        default="You are speaking with an ICORENIC AI assistant.", min_length=10, max_length=500
    )


class AgentDraft(Strict):
    tenant_id: str
    config: AgentConfig
    expected_revision: int | None = None


class Start(Strict):
    agent_id: str
    language: Literal["en", "si", "ta", "si-en", "ta-en"]
    mode: Literal["mock", "real"] = "mock"
    key: str = Field(min_length=8, max_length=100)


class Turn(Strict):
    text: str = Field(min_length=1, max_length=2000)
    language: Literal["en", "si", "ta", "si-en", "ta-en"]
    key: str = Field(min_length=8, max_length=100)


async def worker_ready(conn):
    row = await one(conn, select(heartbeats).where(heartbeats.c.id == "mock-voice"))
    return bool(row and row["at"] > time.time() - 10)


@app.get("/health/live")
async def live():
    return {"status": "up"}


@app.get("/health/ready")
async def ready():
    async with engine.connect() as conn:
        await conn.execute(select(tenants.c.id).limit(1))
        worker = await worker_ready(conn)
    return JSONResponse(
        {
            "database": "reachable",
            "mock_worker": "ready" if worker else "offline",
            "real_voice": "not verified",
        },
        status_code=200 if worker else 503,
    )


@app.post("/v1/dev/session")
async def local_session(request: Request, response: Response):
    if not settings.DEV_AUTH or request.headers.get("x-voice-client") not in (
        "super-admin",
        "client-dashboard",
    ):
        fail("DEV_DISABLED", "Local development access is disabled.", 403)
    sid, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    async with transaction() as conn:
        await conn.execute(delete(auth_sessions).where(auth_sessions.c.expires < time.time()))
        count = (await conn.execute(select(func.count()).select_from(auth_sessions))).scalar_one()
        if count >= 100:
            fail("RATE_LIMIT", "Too many local sessions. Wait for expiry.", 429)
        await conn.execute(
            insert(auth_sessions).values(
                digest=digest(sid), csrf=digest(csrf), subject="local-operator", expires=time.time() + 3600
            )
        )
    response.set_cookie("icorenic_voice_session", sid, httponly=True, samesite="strict", max_age=3600)
    return {"csrf": csrf, "mode": "local-development-only"}


@app.post("/v1/logout")
async def logout(request: Request, response: Response, who: Actor = Depends(actor)):
    async with transaction() as conn:
        await conn.execute(
            delete(auth_sessions).where(
                auth_sessions.c.digest == digest(request.cookies.get("icorenic_voice_session", ""))
            )
        )
        active = (
            (
                await conn.execute(
                    select(calls).where(
                        calls.c.subject == who.subject, calls.c.state.in_(["connecting", "active"])
                    )
                )
            )
            .mappings()
            .all()
        )
        for call in active:
            await finish(conn, call, "completed", "user_logout")
    response.delete_cookie("icorenic_voice_session")
    return {"signed_out": True}


@app.get("/v1/me")
async def me(who: Actor = Depends(actor)):
    async with engine.connect() as conn:
        rows = (
            (
                await conn.execute(
                    select(tenants.c.id, tenants.c.name, tenants.c.synthetic, members.c.role)
                    .join(members)
                    .where(members.c.subject == who.subject, members.c.revoked.is_(False))
                )
            )
            .mappings()
            .all()
        )
    return {"subject": who.subject, "local": who.local, "workspaces": [dict(r) for r in rows]}


@app.get("/v1/providers")
async def providers(who: Actor = Depends(actor)):
    async with engine.connect() as conn:
        worker = await worker_ready(conn)
    return {**settings.capabilities(), "mock_worker_ready": worker}


@app.get("/v1/agents")
async def list_agents(tenant_id: str, who: Actor = Depends(actor)):
    async with engine.connect() as conn:
        await authorize(conn, who, tenant_id, "agent.read")
        rows = (
            (await conn.execute(select(agents).where(agents.c.tenant_id == tenant_id).limit(100)))
            .mappings()
            .all()
        )
    return {"items": [dict(r) for r in rows]}


async def save_agent(body, who, agent_id=None):
    async with transaction() as conn:
        await authorize(conn, who, body.tenant_id, "agent.write")
        if agent_id:
            old = await one(
                conn,
                select(agents)
                .where(agents.c.id == agent_id, agents.c.tenant_id == body.tenant_id)
                .with_for_update(),
            )
            if not old:
                fail("NOT_FOUND", "Agent not found.", 404)
            if body.expected_revision != old["revision"]:
                fail("REVISION_CONFLICT", "Agent changed. Reload before saving.", 409)
            revision = old["revision"] + 1
            await conn.execute(
                update(agents)
                .where(agents.c.id == agent_id)
                .values(name=body.config.name, draft=body.config.model_dump(), revision=revision)
            )
        else:
            agent_id, revision = ident("agent"), 1
            await conn.execute(
                insert(agents).values(
                    id=agent_id,
                    tenant_id=body.tenant_id,
                    name=body.config.name,
                    draft=body.config.model_dump(),
                    revision=revision,
                    active=True,
                )
            )
        await log(conn, who.subject, body.tenant_id, "agent.draft.saved", agent_id)
    return {"id": agent_id, "revision": revision}


@app.post("/v1/agents")
async def new_agent(body: AgentDraft, who: Actor = Depends(actor)):
    return await save_agent(body, who)


@app.put("/v1/agents/{agent_id}")
async def edit_agent(agent_id: str, body: AgentDraft, who: Actor = Depends(actor)):
    return await save_agent(body, who, agent_id)


async def agent_access(conn, who, agent_id, permission):
    a = await one(conn, select(agents).where(agents.c.id == agent_id).with_for_update())
    if not a:
        fail("NOT_FOUND", "Agent not found.", 404)
    await authorize(conn, who, a["tenant_id"], permission)
    return a


@app.post("/v1/agents/{agent_id}/validate")
async def validate(agent_id: str, who: Actor = Depends(actor)):
    async with transaction() as conn:
        a = await agent_access(conn, who, agent_id, "agent.read")
    AgentConfig.model_validate(a["draft"])
    return {
        "valid_for_mock": True,
        "revision": a["revision"],
        "real_voice_verified": False,
        "limitations": settings.capabilities()["languages"],
    }


class Publish(Strict):
    expected_revision: int


@app.post("/v1/agents/{agent_id}/publish")
async def publish(agent_id: str, body: Publish, who: Actor = Depends(actor)):
    async with transaction() as conn:
        a = await agent_access(conn, who, agent_id, "agent.publish")
        if body.expected_revision != a["revision"]:
            fail("REVISION_CONFLICT", "Validate the latest draft before publishing.", 409)
        AgentConfig.model_validate(a["draft"])
        if not await one(
            conn,
            select(versions).where(versions.c.agent_id == agent_id, versions.c.revision == a["revision"]),
        ):
            await conn.execute(
                insert(versions).values(
                    agent_id=agent_id, revision=a["revision"], config=a["draft"], at=time.time()
                )
            )
        await conn.execute(update(agents).where(agents.c.id == agent_id).values(published=a["revision"]))
        await log(conn, who.subject, a["tenant_id"], "agent.version.published.for_test", agent_id)
    return {"published_revision": a["revision"], "production_activation": False}


@app.post("/v1/voice/sessions")
async def start(body: Start, who: Actor = Depends(actor)):
    async with transaction() as conn:
        a = await agent_access(conn, who, body.agent_id, "call.start")
        tenant = await one(conn, select(tenants).where(tenants.c.id == a["tenant_id"]).with_for_update())
        prior = await one(
            conn,
            select(calls).where(
                calls.c.tenant_id == a["tenant_id"],
                calls.c.subject == who.subject,
                calls.c.idempotency == body.key,
            ),
        )
        if prior:
            if (
                prior["agent_id"] != body.agent_id
                or prior["mode"] != body.mode
                or prior["language"] != body.language
            ):
                fail("KEY_REUSED", "Use a new key for a different session.", 409)
            return dict(prior)
        if tenant["state"] != "active" or not a["active"]:
            fail("SUSPENDED", "Workspace or agent is not active.", 403)
        if not a["published"]:
            fail("NOT_PUBLISHED", "Publish a validated agent revision first.", 409)
        version = await one(
            conn,
            select(versions).where(versions.c.agent_id == a["id"], versions.c.revision == a["published"]),
        )
        if body.language not in version["config"]["languages"]:
            fail("LANGUAGE_DISABLED", "Language is not enabled for this agent.", 422)
        if body.mode == "real":
            fail(
                "PROVIDER_NOT_READY",
                "Real microphone calls are disabled until LiveKit, speech and LLM providers are configured and tested. Use the labelled local simulation.",
                503,
            )
        if not await worker_ready(conn):
            fail("WORKER_OFFLINE", "Start the Python voice worker before calling.", 503)
        active = (
            await conn.execute(
                select(func.count())
                .select_from(calls)
                .where(calls.c.tenant_id == a["tenant_id"], calls.c.state.in_(["connecting", "active"]))
            )
        ).scalar_one()
        if active >= tenant["concurrency"]:
            fail("CAPACITY", "Workspace call capacity reached. End a test call first.", 429)
        now, cid = time.time(), ident("call")
        value = dict(
            id=cid,
            tenant_id=a["tenant_id"],
            agent_id=a["id"],
            subject=who.subject,
            idempotency=body.key,
            mode="mock",
            language=body.language,
            state="connecting",
            snapshot=version["config"],
            revision=a["published"],
            generation=0,
            created=now,
            deadline=min(now + settings.MAX_SECONDS, who.expires or now + settings.MAX_SECONDS),
        )
        await conn.execute(insert(calls).values(**value))
        await conn.execute(
            insert(jobs).values(
                id=ident("job"),
                call_id=cid,
                key="start",
                kind="start",
                state="queued",
                payload={},
                generation=0,
                created=now,
            )
        )
        await emit(conn, cid, "status", {"state": "connecting", "mode": "mock"})
        await log(conn, who.subject, a["tenant_id"], "call.admitted.mock", cid)
    return value


@app.post("/v1/calls/{call_id}/turns")
async def turn(call_id: str, body: Turn, who: Actor = Depends(actor)):
    async with transaction() as conn:
        c = await authorized_call(conn, who, call_id, "call.start")
        old = await one(conn, select(jobs).where(jobs.c.call_id == call_id, jobs.c.key == body.key))
        if old:
            if old["payload"] != body.model_dump():
                fail("KEY_REUSED", "Turn key was used for different content.", 409)
            return {"job_id": old["id"], "deduplicated": True}
        if c["state"] != "active" or c["deadline"] <= time.time():
            fail("NOT_ACTIVE", "Call is not active.", 409)
        if body.language not in c["snapshot"]["languages"]:
            fail("LANGUAGE_DISABLED", "Language is not enabled for this revision.", 422)
        if await one(
            conn, select(jobs).where(jobs.c.call_id == call_id, jobs.c.state.in_(["queued", "running"]))
        ):
            fail("TURN_BUSY", "Interrupt the current response before starting another turn.", 409)
        jid = ident("job")
        await conn.execute(
            insert(jobs).values(
                id=jid,
                call_id=call_id,
                key=body.key,
                kind="turn",
                state="queued",
                payload=body.model_dump(),
                generation=c["generation"],
                created=time.time(),
            )
        )
        await emit(
            conn,
            call_id,
            "transcript",
            {
                "role": "caller",
                "text": body.text,
                "final": True,
                "language": body.language,
                "turn_id": jid,
                "source": "typed mock input",
            },
        )
    return {"job_id": jid}


@app.post("/v1/calls/{call_id}/interrupt")
async def interrupt(call_id: str, who: Actor = Depends(actor)):
    async with transaction() as conn:
        c = await authorized_call(conn, who, call_id, "call.end")
        if c["state"] != "active":
            fail("NOT_ACTIVE", "Call is not active.", 409)
        await conn.execute(update(calls).where(calls.c.id == call_id).values(generation=c["generation"] + 1))
        await conn.execute(
            update(jobs)
            .where(jobs.c.call_id == call_id, jobs.c.state.in_(["running", "queued"]))
            .values(state="cancelled")
        )
        await emit(
            conn, call_id, "interrupted", {"generation": c["generation"] + 1, "audio_played": "NOT MEASURED"}
        )
    return {"interrupted": True}


async def finish(conn, call, state="completed", error=None):
    call = await one(conn, select(calls).where(calls.c.id == call["id"]).with_for_update())
    if call["state"] not in ("connecting", "active"):
        return
    await conn.execute(
        update(calls)
        .where(calls.c.id == call["id"])
        .values(state=state, ended=time.time(), error=error, generation=call["generation"] + 1)
    )
    await conn.execute(
        update(jobs)
        .where(jobs.c.call_id == call["id"], jobs.c.state.in_(["running", "queued"]))
        .values(state="cancelled")
    )
    await emit(conn, call["id"], "status", {"state": state, "reason": error})


@app.post("/v1/calls/{call_id}/end")
async def end(call_id: str, who: Actor = Depends(actor)):
    async with transaction() as conn:
        c = await authorized_call(conn, who, call_id, "call.end")
        await finish(conn, c)
        await log(conn, who.subject, c["tenant_id"], "call.ended", call_id)
    return {"state": c["state"] if c["state"] in ("completed", "failed") else "completed"}


@app.get("/v1/calls")
async def history(tenant_id: str, limit: int = 20, who: Actor = Depends(actor)):
    async with engine.connect() as conn:
        await authorize(conn, who, tenant_id, "call.read")
        rows = (
            (
                await conn.execute(
                    select(calls)
                    .where(calls.c.tenant_id == tenant_id, calls.c.subject == who.subject)
                    .order_by(calls.c.created.desc())
                    .limit(max(1, min(limit, 100)))
                )
            )
            .mappings()
            .all()
        )
    return {
        "items": [
            {
                k: r[k]
                for k in (
                    "id",
                    "agent_id",
                    "revision",
                    "mode",
                    "state",
                    "created",
                    "active_at",
                    "ended",
                    "language",
                    "error",
                )
            }
            for r in rows
        ]
    }


@app.get("/v1/calls/{call_id}/events")
async def call_events(call_id: str, after: int = 0, who: Actor = Depends(actor)):
    async with engine.connect() as conn:
        c = await authorized_call(conn, who, call_id)
        rows = (
            (
                await conn.execute(
                    select(events)
                    .where(events.c.call_id == call_id, events.c.seq > max(0, after))
                    .order_by(events.c.seq)
                    .limit(200)
                )
            )
            .mappings()
            .all()
        )
    return {
        "state": c["state"],
        "items": [dict(r) for r in rows],
        "cursor": rows[-1]["seq"] if rows else after,
    }
