import time
import re

import pytest
from sqlalchemy import select, update

import invitations
from api import app
from auth import Actor, actor, digest
from client_onboarding import activation_keys
from db import client_invites, engine, one, transaction
from test_client_portal import member
from test_invitations import prepare, preview, age


@pytest.mark.asyncio
async def test_key_is_hash_only_and_rotates_with_invitation(client):
    iid = await prepare(client)
    mail = (await preview(client, iid))["email_preview"]["body"]
    key = mail.split("Workspace activation licence key: ")[1].split()[0]
    token = mail.split("#invitation=")[1].split()[0]
    async with engine.connect() as conn:
        row = await one(conn, select(activation_keys).where(activation_keys.c.invite_id == iid))
        assert re.fullmatch(r"[0-9]{12}", key)
        assert row["key_hash"] == digest(key)
        assert key not in str(dict(row))
    inspected = await client.post('/v1/client-invitations/inspect', json={"token": token})
    assert inspected.status_code == 200
    assert inspected.json()["email_hint"] == "q***@example.com"
    assert inspected.json()["local_only"] is True
    assert key not in inspected.text and "qa@example.com" not in inspected.text
    await age(iid)
    rotated = (await preview(client, iid))["email_preview"]["body"]
    assert key not in rotated
    assert (await client.post('/v1/client-invitations/inspect', json={"token": token})).status_code == 410


@pytest.mark.asyncio
async def test_expired_inspect_and_invalid_key_never_grant_membership(client, monkeypatch):
    iid = await prepare(client)
    mail = (await preview(client, iid))["email_preview"]["body"]
    token = mail.split("#invitation=")[1].split()[0]
    async def verified(*args):
        return "qa@example.com"
    monkeypatch.setattr(invitations, 'verified_email', verified)
    async with transaction() as conn:
        await conn.execute(update(client_invites).where(client_invites.c.id == iid).values(delivery="sent"))
    for key in ("", "ICR-wrong-key"):
        result = await client.post('/v1/client-invitations/accept', json={"token": token, "activation_key": key})
        assert result.status_code == 403
        assert result.json()["error"]["code"] == "INVALID_ACTIVATION_KEY"
    async with transaction() as conn:
        await conn.execute(update(client_invites).where(client_invites.c.id == iid).values(expires=time.time()-1))
    assert (await client.post('/v1/client-invitations/inspect', json={"token": token})).status_code == 410


@pytest.mark.asyncio
async def test_progress_is_per_member_and_company_and_survives_dashboard_reload(client):
    await member('company-a', 'alice')
    await member('company-a', 'bob')
    await member('company-b', 'alice')
    app.dependency_overrides[actor] = lambda: Actor('alice')
    try:
        assert (await client.get('/v1/client-portal/company-a/onboarding')).json()["step"] == "welcome"
        payload = {"username":"alice.it", "display_name":"Alice", "language":"Tamil", "goal":"Manage my team", "step":"complete", "tour_skipped":False}
        assert (await client.put('/v1/client-portal/company-a/onboarding', json=payload)).status_code == 409
        assert (await client.put('/v1/client-portal/company-a/onboarding', json={**payload, 'tour_skipped':True})).status_code == 422
        assert (await client.put('/v1/client-portal/company-a/onboarding', json={**payload, 'step':'tour', 'tour_index':4})).status_code == 409
        for index in range(5):
            result = await client.put('/v1/client-portal/company-a/onboarding', json={**payload, 'step':'tour', 'tour_index':index})
            assert result.status_code == 200, result.text
        result = await client.put('/v1/client-portal/company-a/onboarding', json=payload)
        assert result.status_code == 200, result.text
        assert (await client.get('/v1/client-portal/company-a/dashboard')).json()["onboarding"]["step"] == 'complete'
        assert (await client.get('/v1/client-portal/company-b/onboarding')).json()["step"] == 'welcome'
        assert (await client.put('/v1/client-portal/not-mine/onboarding', json=payload)).status_code == 403
        app.dependency_overrides[actor] = lambda: Actor('bob')
        assert (await client.get('/v1/client-portal/company-a/onboarding')).json()["username"] == ''
        assert (await client.put('/v1/client-portal/company-a/onboarding', json={"step":"complete"})).status_code == 422
        assert (await client.put('/v1/client-portal/company-a/onboarding', json={**payload,"role":"workspace_admin"})).status_code == 422
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_local_preview_cannot_save_member_onboarding(client):
    assert (await client.put('/v1/client-portal/local-client-workspace/onboarding', json={"step":"welcome"})).status_code == 403

@pytest.mark.asyncio
async def test_code_verification_is_separate_and_rate_limited(client):
    iid = await prepare(client)
    mail = (await preview(client, iid))["email_preview"]["body"]
    key = mail.split("Workspace activation licence key: ")[1].split()[0]
    token = mail.split("#invitation=")[1].split()[0]
    async with transaction() as conn:
        await conn.execute(update(client_invites).where(client_invites.c.id == iid).values(delivery="sent"))
    url = '/v1/client-invitations/verify-code'
    assert (await client.post(url, json={"token":token,"activation_key":key})).json() == {"verified":True}
    for _ in range(8):
        assert (await client.post(url, json={"token":token,"activation_key":"invalid"})).status_code == 403
    assert (await client.post(url, json={"token":token,"activation_key":key})).status_code == 429
