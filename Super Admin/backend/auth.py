import asyncio
import hashlib
import secrets
import time
from dataclasses import dataclass

import jwt
from fastapi import HTTPException, Request
from sqlalchemy import select

import settings
from db import auth_sessions, engine, members, one

PERMISSIONS = {
    "owner": {"agent.read", "agent.write", "agent.publish", "call.start", "call.read", "call.end"},
    "operator": {"agent.read", "call.start", "call.read", "call.end"},
    "viewer": {"agent.read", "call.read"},
}


def fail(code, message, status=400):
    raise HTTPException(status_code=status, detail={"code": code, "message": message})


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


@dataclass
class Actor:
    subject: str
    local: bool = False
    expires: float | None = None


_jwks = (
    jwt.PyJWKClient(settings.SUPABASE_URL + "/auth/v1/.well-known/jwks.json")
    if settings.SUPABASE_URL
    else None
)


async def actor(request: Request):
    token = request.headers.get("authorization", "")
    if token.startswith("Bearer ") and _jwks:
        try:
            raw = token[7:]
            key = await asyncio.to_thread(_jwks.get_signing_key_from_jwt, raw)
            claims = jwt.decode(
                raw,
                key.key,
                algorithms=["RS256", "ES256"],
                audience="authenticated",
                issuer=settings.SUPABASE_URL + "/auth/v1",
                options={"require": ["exp", "sub", "iss", "aud"]},
            )
            return Actor(claims["sub"], expires=claims["exp"])
        except Exception:
            fail("UNAUTHENTICATED", "Sign-in token could not be verified.", 401)
    if not settings.DEV_AUTH:
        fail("UNAUTHENTICATED", "Authenticated account required.", 401)
    sid = request.cookies.get("icorenic_voice_session", "")
    async with engine.connect() as conn:
        session = await one(conn, select(auth_sessions).where(auth_sessions.c.digest == digest(sid)))
    if (
        not session
        or session["expires"] < time.time()
        or not secrets.compare_digest(session["csrf"], digest(request.headers.get("x-voice-csrf", "")))
    ):
        fail("SESSION_EXPIRED", "Connect the local voice workspace again.", 401)
    return Actor(session["subject"], True, session["expires"])


async def authorize(conn, who, tenant_id, capability):
    m = await one(
        conn,
        select(members).where(
            members.c.subject == who.subject, members.c.tenant_id == tenant_id, members.c.revoked.is_(False)
        ),
    )
    if not m or capability not in PERMISSIONS.get(m["role"], set()):
        fail("FORBIDDEN", "This workspace or action is not available to your account.", 403)


async def authorized_call(conn, who, call_id, capability="call.read"):
    from db import calls

    call = await one(conn, select(calls).where(calls.c.id == call_id).with_for_update())
    if not call:
        fail("NOT_FOUND", "Call not found.", 404)
    await authorize(conn, who, call["tenant_id"], capability)
    if call["subject"] != who.subject:
        fail("FORBIDDEN", "This test session belongs to another user.", 403)
    return call
