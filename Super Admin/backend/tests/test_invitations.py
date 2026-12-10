import time
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import select, update

import invitations
import settings
from api import app
from auth import Actor, actor, digest
from db import client_invites, client_members, engine, one, transaction

DATA = dict(
    org_id="test-client",
    org_name="Test client only",
    name="QA recipient",
    email="qa@example.com",
    title="Head of IT",
    role="workspace_admin",
    expires_hours=24,
)


async def prepare(client):
    result = await client.post("/v1/client-invitations", json=DATA)
    assert result.status_code == 200, result.text
    return result.json()["id"]


async def preview(client, iid):
    result = await client.post(f"/v1/client-invitations/{iid}/deliver", json={})
    assert result.status_code == 200, result.text
    return result.json()


async def age(iid):
    async with transaction() as conn:
        await conn.execute(
            update(client_invites).where(client_invites.c.id == iid).values(updated=time.time() - 61)
        )


@pytest.mark.asyncio
async def test_preview_is_durable_hash_only_no_mail_no_membership(client, monkeypatch):
    monkeypatch.setattr(invitations, "smtp_send", lambda _: pytest.fail("Local previews must not send email"))
    iid = await prepare(client)
    value = await preview(client, iid)
    token = value["email_preview"]["body"].split("#invitation=")[1].split()[0]
    assert value["sent"] is False
    assert "not a working activation page" in value["email_preview"]["notice"]
    assert "not your permanent password" in value["email_preview"]["body"]
    assert abs(value["invitation"]["expires"] - time.time() - 86400) < 5
    async with engine.connect() as conn:
        row = await one(conn, select(client_invites).where(client_invites.c.id == iid))
        assert row["token_hash"] == digest(token)
        assert token not in str(dict(row))
        assert not await one(conn, select(client_members))
    listed = await client.get("/v1/client-invitations?org_id=test-client")
    assert token not in listed.text and "token_hash" not in listed.text
    assert len(listed.json()["items"]) == 1
    assert (await client.get("/v1/client-invitations?org_id=other")).json()["items"] == []
    assert (await client.post("/v1/client-invitations", json=DATA)).status_code == 409


@pytest.mark.asyncio
async def test_rotation_cooldown_and_revocation(client):
    iid = await prepare(client)
    first = await preview(client, iid)
    assert (await client.post(f"/v1/client-invitations/{iid}/deliver", json={})).status_code == 429
    await age(iid)
    second = await preview(client, iid)
    assert first["email_preview"]["body"] != second["email_preview"]["body"]
    assert (await client.post(f"/v1/client-invitations/{iid}/revoke", json={})).status_code == 200
    async with engine.connect() as conn:
        row = await one(conn, select(client_invites).where(client_invites.c.id == iid))
        assert row["state"] == "revoked" and row["token_hash"] is None
    assert (await client.post(f"/v1/client-invitations/{iid}/deliver", json={})).status_code == 409


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "change",
    [
        {"email": "bad\r\nBcc: other@example.com"},
        {"role": "super_admin"},
        {"expires_hours": 1000},
        {"org_id": "../other"},
        {"name": "A\nB"},
    ],
)
async def test_invalid_invite_input(client, change):
    assert (await client.post("/v1/client-invitations", json={**DATA, **change})).status_code == 422


@pytest.mark.asyncio
async def test_client_account_cannot_administer_invitations(client):
    app.dependency_overrides[actor] = lambda: Actor("client-user", False)
    try:
        for path in ["/v1/client-invitations?org_id=test-client", "/v1/client-invitations/capabilities"]:
            assert (await client.get(path)).status_code == 403
        assert (await client.post("/v1/client-invitations", json=DATA)).status_code == 403
        assert (await client.post("/v1/client-invitations/missing/revoke", json={})).status_code == 403
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_smtp_not_configured_blocks_send_without_rotating_key(client, monkeypatch):
    iid = await prepare(client)
    monkeypatch.setattr(settings, "DEV_AUTH", False)
    monkeypatch.delenv("INVITE_EMAIL_ENABLED", raising=False)
    app.dependency_overrides[invitations.administrator] = lambda: Actor("platform-admin")
    try:
        response = await client.post(f"/v1/client-invitations/{iid}/deliver", json={})
        assert response.status_code == 503
        async with engine.connect() as conn:
            row = await one(conn, select(client_invites).where(client_invites.c.id == iid))
            assert row["token_hash"] is None and row["delivery"] == "prepared"
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
@pytest.mark.parametrize("mail_failure", [False, True])
async def test_mail_delivery_result_and_single_use_recipient_binding(client, monkeypatch, mail_failure):
    iid = await prepare(client)
    monkeypatch.setattr(settings, "DEV_AUTH", False)
    monkeypatch.setattr(invitations, "configuration", lambda: {"send_enabled": True, "portal_ready": True})
    monkeypatch.setenv("CLIENT_INVITE_ACCEPT_URL", "https://clients.example.com/accept-invite")
    captured = []

    def mail(message):
        captured.append(message)
        if mail_failure:
            raise TimeoutError("secret provider detail must not leak")

    monkeypatch.setattr(invitations, "smtp_send", mail)
    app.dependency_overrides[invitations.administrator] = lambda: Actor("platform-admin")
    app.dependency_overrides[actor] = lambda: Actor("verified-client")

    async def verified(request, who):
        return "someone-else@example.com"

    monkeypatch.setattr(invitations, "verified_email", verified)
    try:
        response = await client.post(f"/v1/client-invitations/{iid}/deliver", json={})
        assert response.status_code == 200
        assert response.json()["sent"] is (not mail_failure)
        assert "secret provider" not in response.text and "email_preview" not in response.text
        assert captured[0]["to"] == DATA["email"]
        token = captured[0]["body"].split("#invitation=")[1].split()[0]
        client.headers["origin"] = "https://clients.example.com"
        assert (await client.get("/v1/client-invitations?org_id=test-client")).status_code == 403
        assert (await client.post("/v1/client-invitations/accept", json={"token": token})).status_code == 403

        async def correct(request, who):
            return DATA["email"]

        monkeypatch.setattr(invitations, "verified_email", correct)
        activation_key = captured[0]["body"].split("Workspace activation licence key: ")[1].split()[0]
        accepted = await client.post("/v1/client-invitations/accept", json={"token": token, "activation_key": activation_key})
        assert accepted.status_code == 200, accepted.text
        assert accepted.json() == {
            "org_id": "test-client",
            "role": "workspace_admin",
            "accepted": True,
            "super_admin_access": False,
        }
        assert (await client.post("/v1/client-invitations/accept", json={"token": token})).status_code == 410
        client.headers["origin"] = "http://localhost:5173"
        assert (await client.post(f"/v1/client-invitations/{iid}/revoke", json={})).status_code == 409
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_expiry_and_local_acceptance_rejected(client, monkeypatch):
    iid = await prepare(client)
    value = await preview(client, iid)
    token = value["email_preview"]["body"].split("#invitation=")[1].split()[0]
    assert (await client.post("/v1/client-invitations/accept", json={"token": token})).status_code == 403
    async with transaction() as conn:
        await conn.execute(
            update(client_invites)
            .where(client_invites.c.id == iid)
            .values(expires=time.time() - 1, delivery="sent")
        )

    async def verified(request, who):
        return DATA["email"]

    monkeypatch.setattr(invitations, "verified_email", verified)
    assert (await client.post("/v1/client-invitations/accept", json={"token": token})).status_code == 410
    assert (await client.get("/v1/client-invitations?org_id=test-client")).json()["items"][0][
        "state"
    ] == "expired"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "user,allowed",
    [
        ({"id": "client", "email": "QA@EXAMPLE.COM", "email_confirmed_at": "2026-12-09"}, True),
        ({"id": "client", "email": "qa@example.com", "email_confirmed_at": None}, False),
        ({"id": "other", "email": "qa@example.com", "email_confirmed_at": "2026-12-09"}, False),
    ],
)
async def test_verified_identity_must_be_confirmed_and_match_subject(monkeypatch, user, allowed):
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://identity.example")

    class MockIdentityClient:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, headers):
            assert url == "https://identity.example/auth/v1/user"
            assert headers["Authorization"] == "Bearer test-only"
            return SimpleNamespace(status_code=200, json=lambda: user)

    monkeypatch.setattr(invitations.httpx, "AsyncClient", MockIdentityClient)
    request = SimpleNamespace(headers={"authorization": "Bearer test-only"})
    if allowed:
        assert await invitations.verified_email(request, Actor("client")) == "qa@example.com"
    else:
        with pytest.raises(HTTPException) as error:
            await invitations.verified_email(request, Actor("client"))
        assert error.value.status_code == 403


@pytest.mark.asyncio
async def test_replacing_expired_invitation_cannot_leave_old_link_resendable(client):
    old = await prepare(client)
    async with transaction() as conn:
        await conn.execute(
            update(client_invites).where(client_invites.c.id == old).values(expires=time.time() - 1)
        )
    new = await prepare(client)
    assert old != new
    assert (await client.post("/v1/client-invitations", json=DATA)).status_code == 409
    assert (await client.post(f"/v1/client-invitations/{old}/deliver", json={})).status_code == 409


def test_mail_requires_explicit_activation_identity_and_https(monkeypatch):
    monkeypatch.setattr(settings, "DEV_AUTH", False)
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://identity.example")
    for name, value in {
        "INVITE_EMAIL_ENABLED": "true",
        "CLIENT_INVITE_PORTAL_READY": "true",
        "CLIENT_INVITE_ACCEPT_URL": "https://clients.example/accept",
        "INVITE_SMTP_HOST": "mail.example",
        "INVITE_SMTP_USER": "test",
        "INVITE_SMTP_PASSWORD": "test-only",
        "INVITE_MAIL_FROM": "test@example.com",
        "VOICE_SUPABASE_ANON_KEY": "test-public",
        "VOICE_PLATFORM_ADMINS": "admin",
    }.items():
        monkeypatch.setenv(name, value)
    assert invitations.configuration()["send_enabled"]
    monkeypatch.setattr(settings, "DEV_AUTH", True)
    assert not invitations.configuration()["send_enabled"]
    monkeypatch.setattr(settings, "DEV_AUTH", False)
    monkeypatch.setenv("CLIENT_INVITE_ACCEPT_URL", "http://clients.example/accept")
    assert not invitations.configuration()["send_enabled"]
