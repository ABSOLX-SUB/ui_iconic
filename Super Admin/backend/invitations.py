"""Admin-issued email invitations. Local previews never send mail or grant access."""

import asyncio
import os
import re
import secrets
import smtplib
import ssl
import time
from email.message import EmailMessage
from urllib.parse import urlsplit

import httpx
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import and_, insert, or_, select, update

import settings
from auth import Actor, actor, digest, fail
from client_onboarding import activation_keys, activation_attempts
from db import client_invites, client_members, engine, ident, log, one, transaction

router = APIRouter(prefix="/v1/client-invitations")
ROLES = {
    "workspace_admin": "Workspace administrator",
    "supervisor": "Team supervisor",
    "viewer": "Read-only viewer",
}


async def administrator(who: Actor = Depends(actor)):
    allowed = {s.strip() for s in os.getenv("VOICE_PLATFORM_ADMINS", "").split(",") if s.strip()}
    if not (
        (settings.DEV_AUTH and who.local and who.subject == "local-operator")
        or (not who.local and who.subject in allowed)
    ):
        fail("FORBIDDEN", "Only an ICORENIC platform administrator can manage client invitations.", 403)
    return who


def configuration():
    url = os.getenv("CLIENT_INVITE_ACCEPT_URL", "")
    parsed = urlsplit(url)
    portal = (
        os.getenv("CLIENT_INVITE_PORTAL_READY") == "true"
        and parsed.scheme == "https"
        and bool(parsed.hostname)
        and not parsed.username
        and not parsed.password
        and not parsed.query
        and not parsed.fragment
    )
    mail = all(
        os.getenv(k)
        for k in ("INVITE_SMTP_HOST", "INVITE_SMTP_USER", "INVITE_SMTP_PASSWORD", "INVITE_MAIL_FROM")
    )
    identity = bool(
        settings.SUPABASE_URL.startswith("https://")
        and os.getenv("VOICE_SUPABASE_ANON_KEY")
        and os.getenv("VOICE_PLATFORM_ADMINS")
    )
    enabled = (
        os.getenv("INVITE_EMAIL_ENABLED") == "true"
        and bool(portal)
        and mail
        and identity
        and not settings.DEV_AUTH
    )
    return {
        "send_enabled": enabled,
        "portal_ready": bool(portal),
        "mail_configured": mail,
        "identity_configured": identity,
        "preview_only": settings.DEV_AUTH,
        "message": "Email sending is ready."
        if enabled
        else "Email sending is disabled. Configure the client activation page, authenticated administration and SMTP before sending invitations.",
    }


def client_portal_origin():
    if settings.DEV_AUTH or not configuration()["portal_ready"]:
        return ""
    parsed = urlsplit(os.getenv("CLIENT_INVITE_ACCEPT_URL", ""))
    return f"{parsed.scheme}://{parsed.netloc}"


class Invitation(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    org_id: str = Field(min_length=1, max_length=100, pattern=r"^[a-zA-Z0-9_-]+$")
    org_name: str = Field(min_length=2, max_length=180)
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(max_length=254)
    title: str = Field(default="", max_length=120)
    role: str = "viewer"
    department_ids: list[str] | None = Field(default=None, max_length=100)
    expires_hours: int = Field(default=48, ge=1, le=168)

    @field_validator("email")
    @classmethod
    def email_address(cls, value):
        if not re.fullmatch(
            r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}",
            value,
        ):
            raise ValueError("Enter a valid email address.")
        return value.lower()

    @field_validator("role")
    @classmethod
    def known_role(cls, value):
        if value not in ROLES:
            raise ValueError("Choose a client workspace role.")
        return value

    @field_validator("org_name", "name", "title")
    @classmethod
    def single_line(cls, value):
        if any(ord(c) < 32 for c in value):
            raise ValueError("Use a single line.")
        return value


def public(row):
    value = {k: v for k, v in row.items() if k != "token_hash"}
    if value["state"] == "pending" and value["expires"] <= time.time():
        value["state"] = "expired"
    return value


def email_content(row, token, preview=False, activation_key=""):
    base = (
        "https://client-portal.example/accept-invite" if preview else os.environ["CLIENT_INVITE_ACCEPT_URL"]
    )
    link = base + "#invitation=" + token
    expiry = time.strftime("%d %b %Y %H:%M UTC", time.gmtime(row["expires"]))
    body = (
        f"Hello {row['name']},\n\nICORENIC has invited you to join {row['org_name']}.\n"
        f"Your access: {ROLES[row['role']]}.\n\nAccept your workspace invitation:\n{link}\n\n"
        f"Workspace activation licence key: {activation_key}\n\n"
        f"Expires: {expiry}.\n\nEnter your 12-digit activation code first, then set your username and password using {row['email']}. "
        "Complete the required product tour to open your dashboard. "
        "This one-time invitation is not your permanent password. The activation licence key is single-use, "
        "bound to this invitation, and does not activate a calling plan or production services. "
        "You can change your password later in account settings.\n\n"
        "This invitation only grants the selected client workspace role, never ICORENIC Super Admin access. "
        "If you were not expecting it, ignore this email or contact sales@icorenic.com.\n\nICORENIC Enterprise"
    )
    return {
        "to": row["email"],
        "subject": f"Join {row['org_name']} on ICORENIC",
        "body": body,
        "preview": preview,
        "notice": "Preview only. Placeholder client-portal.example is not a working activation page. No email was sent."
        if preview
        else "",
    }


def smtp_send(mail):
    message = EmailMessage()
    message["From"] = os.environ["INVITE_MAIL_FROM"]
    message["To"] = mail["to"]
    message["Subject"] = mail["subject"]
    message.set_content(mail["body"])
    # Certificate validation and STARTTLS are mandatory; never fall back to plaintext.
    with smtplib.SMTP(
        os.environ["INVITE_SMTP_HOST"], int(os.getenv("INVITE_SMTP_PORT", "587")), timeout=15
    ) as smtp:
        smtp.ehlo()
        smtp.starttls(context=ssl.create_default_context())
        smtp.ehlo()
        smtp.login(os.environ["INVITE_SMTP_USER"], os.environ["INVITE_SMTP_PASSWORD"])
        refused = smtp.send_message(message)
        if refused:
            raise RuntimeError("Recipient was not accepted by the mail server.")


@router.get("/capabilities")
async def capabilities(who: Actor = Depends(administrator)):
    return configuration()


@router.get("")
async def list_invitations(org_id: str, who: Actor = Depends(administrator)):
    async with engine.connect() as conn:
        rows = (
            (
                await conn.execute(
                    select(client_invites)
                    .where(client_invites.c.org_id == org_id)
                    .order_by(client_invites.c.created.desc())
                    .limit(100)
                )
            )
            .mappings()
            .all()
        )
    return {"items": [public(row) for row in rows]}


@router.post("")
async def create(body: Invitation, who: Actor = Depends(administrator)):
    now = time.time()
    row = dict(
        id=ident("invite"),
        **body.model_dump(exclude={"expires_hours", "department_ids"}),
        token_hash=None,
        state="pending",
        delivery="prepared",
        generation=1,
        created=now,
        updated=now,
        expires=now + body.expires_hours * 3600,
        ttl_hours=body.expires_hours,
        created_by=who.subject,
    )
    async with transaction() as conn:
        existing = await one(
            conn,
            select(client_invites)
            .where(
                client_invites.c.org_id == body.org_id,
                client_invites.c.email == body.email,
                or_(
                    client_invites.c.state == "accepted",
                    and_(client_invites.c.state == "pending", client_invites.c.expires > now),
                ),
            )
            .with_for_update(),
        )
        if existing:
            fail(
                "DUPLICATE_INVITE",
                "This person already has an invitation or membership. Use resend or revoke on the existing invitation.",
                409,
            )
        await conn.execute(
            update(client_invites)
            .where(
                client_invites.c.org_id == body.org_id,
                client_invites.c.email == body.email,
                client_invites.c.state == "pending",
                client_invites.c.expires <= now,
            )
            .values(state="revoked", token_hash=None, updated=now)
        )
        from workspace_config import Scope, scopes, validate_scope

        access = Scope(
            mode="all" if body.department_ids is None else "selected",
            department_ids=body.department_ids or [],
        )
        await validate_scope(conn, body.org_id, access)
        await conn.execute(insert(client_invites).values(**row))
        await conn.execute(insert(scopes).values(invite_id=row["id"], config=access.model_dump()))
        await log(conn, who.subject, body.org_id, "client.invitation.prepared", row["id"])
    return public(row)


@router.post("/{invite_id}/deliver")
async def deliver(invite_id: str, who: Actor = Depends(administrator)):
    config = configuration()
    if not config["send_enabled"] and not settings.DEV_AUTH:
        fail("DELIVERY_NOT_READY", config["message"], 503)
    now, token = time.time(), secrets.token_urlsafe(32)
    activation_key = f"{secrets.randbelow(10**12):012d}"
    async with transaction() as conn:
        row = await one(
            conn, select(client_invites).where(client_invites.c.id == invite_id).with_for_update()
        )
        if not row:
            fail("NOT_FOUND", "Invitation not found.", 404)
        if row["state"] != "pending":
            fail(
                "INVITE_CLOSED",
                "Create a new invitation after revocation; accepted invitations cannot be resent.",
                409,
            )
        if row["delivery"] == "sending" and row["updated"] > now - 60:
            fail("DELIVERY_BUSY", "An email request is already in progress.", 409)
        if row["delivery"] != "prepared" and row["updated"] > now - 30:
            fail("RESEND_COOLDOWN", "Wait 30 seconds before resending or regenerating a preview.", 429)
        generation = row["generation"] + 1
        values = dict(
            generation=generation,
            token_hash=digest(token),
            updated=now,
            expires=now + row["ttl_hours"] * 3600,
            delivery="preview" if settings.DEV_AUTH else "sending",
        )
        await conn.execute(update(client_invites).where(client_invites.c.id == invite_id).values(**values))
        row = {**row, **values}
        key_values = {"key_hash": digest(activation_key), "suffix": activation_key[-4:]}
        if await one(conn, select(activation_keys).where(activation_keys.c.invite_id == invite_id)):
            await conn.execute(update(activation_keys).where(activation_keys.c.invite_id == invite_id).values(**key_values))
        else:
            await conn.execute(insert(activation_keys).values(invite_id=invite_id, **key_values))
        await log(
            conn,
            who.subject,
            row["org_id"],
            "client.invitation.previewed" if settings.DEV_AUTH else "client.invitation.send_requested",
            invite_id,
        )
    mail = email_content(row, token, settings.DEV_AUTH, activation_key)
    if settings.DEV_AUTH:
        return {"invitation": public(row), "email_preview": mail, "sent": False}
    state = "sent"
    try:
        await asyncio.to_thread(smtp_send, mail)
    except Exception:
        # A timeout may occur after the SMTP server accepted mail. Never automatically retry.
        state = "delivery_uncertain"
    async with transaction() as conn:
        await conn.execute(
            update(client_invites)
            .where(
                client_invites.c.id == invite_id,
                client_invites.c.generation == generation,
                client_invites.c.state == "pending",
            )
            .values(delivery=state, updated=time.time())
        )
        await log(conn, who.subject, row["org_id"], "client.invitation." + state, invite_id)
        current = await one(conn, select(client_invites).where(client_invites.c.id == invite_id))
    return {
        "invitation": public(current),
        "sent": state == "sent",
        "message": "Accepted by the mail server; inbox delivery is not confirmed."
        if state == "sent"
        else "Delivery could not be confirmed. Check your mail provider before resending; resending invalidates the previous link.",
    }


@router.post("/{invite_id}/revoke")
async def revoke(invite_id: str, who: Actor = Depends(administrator)):
    async with transaction() as conn:
        row = await one(
            conn, select(client_invites).where(client_invites.c.id == invite_id).with_for_update()
        )
        if not row:
            fail("NOT_FOUND", "Invitation not found.", 404)
        if row["state"] == "accepted":
            fail(
                "ALREADY_ACCEPTED",
                "Manage the member's access separately; this invitation was already accepted.",
                409,
            )
        await conn.execute(
            update(client_invites)
            .where(client_invites.c.id == invite_id)
            .values(state="revoked", token_hash=None, updated=time.time(), generation=row["generation"] + 1)
        )
        await log(conn, who.subject, row["org_id"], "client.invitation.revoked", invite_id)
    return {"revoked": True}


class Acceptance(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str = Field(min_length=32, max_length=100)
    activation_key: str = Field(default="", max_length=80)


async def verified_email(request, who):
    if who.local or not settings.SUPABASE_URL:
        fail(
            "VERIFIED_ACCOUNT_REQUIRED",
            "Accept invitations through the client activation page using a verified email account.",
            403,
        )
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            settings.SUPABASE_URL + "/auth/v1/user",
            headers={
                "Authorization": request.headers.get("authorization", ""),
                "apikey": os.getenv("VOICE_SUPABASE_ANON_KEY", ""),
            },
        )
    if response.status_code != 200:
        fail("VERIFICATION_FAILED", "Could not verify your account. Try again.", 403)
    user = response.json()
    if user.get("id") != who.subject or not user.get("email_confirmed_at") or not user.get("email"):
        fail("EMAIL_NOT_VERIFIED", "Verify the invited email address before joining.", 403)
    return user["email"].lower()


@router.post("/accept")
async def accept(body: Acceptance, request: Request, who: Actor = Depends(actor)):
    email = await verified_email(request, who)
    await check_activation_code(body)
    async with transaction() as conn:
        row = await one(
            conn,
            select(client_invites).where(client_invites.c.token_hash == digest(body.token)).with_for_update(),
        )
        if (
            not row
            or row["state"] != "pending"
            or row["expires"] <= time.time()
            or row["delivery"] not in ("sent", "delivery_uncertain")
        ):
            fail("INVALID_INVITATION", "This invitation is expired, revoked, already used or not sent.", 410)
        if row["email"] != email:
            fail("EMAIL_MISMATCH", "Sign in using the email address this invitation was sent to.", 403)
        key = await one(conn, select(activation_keys).where(activation_keys.c.invite_id == row["id"]))
        if not key or not secrets.compare_digest(key["key_hash"], digest(body.activation_key.strip().upper())):
            fail("INVALID_ACTIVATION_KEY", "Enter the activation licence key from your latest invitation email.", 403)
        if await one(
            conn,
            select(client_members).where(
                client_members.c.org_id == row["org_id"], client_members.c.subject == who.subject
            ),
        ):
            fail("ALREADY_MEMBER", "This account already belongs to the workspace.", 409)
        await conn.execute(
            insert(client_members).values(
                org_id=row["org_id"],
                subject=who.subject,
                role=row["role"],
                invite_id=row["id"],
                created=time.time(),
            )
        )
        await conn.execute(
            update(client_invites)
            .where(client_invites.c.id == row["id"])
            .values(
                state="accepted",
                token_hash=None,
                accepted_by=who.subject,
                accepted_at=time.time(),
                updated=time.time(),
            )
        )
        await log(conn, who.subject, row["org_id"], "client.invitation.accepted", row["id"])
    return {"org_id": row["org_id"], "role": row["role"], "accepted": True, "super_admin_access": False}


@router.post("/inspect")
async def inspect_invitation(body: Acceptance):
    # Token stays in the POST body; no email, membership or customer records are exposed.
    from workspace_config import profile
    async with engine.connect() as conn:
        row = await one(conn, select(client_invites).where(client_invites.c.token_hash == digest(body.token)))
        if not row or row["state"] != "pending" or row["expires"] <= time.time() or row["delivery"] not in ("sent", "delivery_uncertain", "preview"):
            fail("INVALID_INVITATION", "This invitation is expired, revoked or already used. Ask your administrator for a new invitation.", 410)
        config = await profile(conn, row["org_id"], row["org_name"])
        email_name, domain = row["email"].split("@")
        return {"organization": config["name"], "logo": config["logo"],
                "email_hint": email_name[:1] + "***@" + domain, "role": ROLES[row["role"]],
                "expires": row["expires"], "local_only": row["delivery"] == "preview",
                "activation_key_required": True}


async def check_activation_code(body):
    invalid = False
    async with transaction() as conn:
        row = await one(conn, select(client_invites).where(client_invites.c.token_hash == digest(body.token)).with_for_update())
        if not row or row["state"] != "pending" or row["expires"] <= time.time() or row["delivery"] not in ("sent", "delivery_uncertain"):
            fail("INVALID_INVITATION", "This invitation cannot be activated. Request a new invitation from your administrator.", 410)
        now = time.time()
        attempt = await one(conn, select(activation_attempts).where(activation_attempts.c.invite_id == row["id"]).with_for_update())
        count = attempt["attempts"] if attempt and now-attempt["window_start"] < 900 else 0
        window = attempt["window_start"] if count else now
        if count >= 8:
            fail("ACTIVATION_LOCKED", "Too many incorrect codes. Wait 15 minutes before trying again.", 429)
        key = await one(conn, select(activation_keys).where(activation_keys.c.invite_id == row["id"]))
        invalid = not re.fullmatch(r"[0-9]{12}", body.activation_key) or not key or not secrets.compare_digest(key["key_hash"], digest(body.activation_key))
        values = {"attempts": count+1 if invalid else 0, "window_start": window}
        if attempt:
            await conn.execute(update(activation_attempts).where(activation_attempts.c.invite_id == row["id"]).values(**values))
        else:
            await conn.execute(insert(activation_attempts).values(invite_id=row["id"], **values))
    # Commit failed-attempt counters before returning a rejection.
    if invalid:
        fail("INVALID_ACTIVATION_KEY", "Enter the 12-digit code from your latest invitation email.", 403)
    return {"verified": True}

@router.post("/verify-code")
async def verify_activation_code(body: Acceptance):
    return await check_activation_code(body)
