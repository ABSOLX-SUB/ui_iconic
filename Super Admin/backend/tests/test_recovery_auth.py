import asyncio
import sqlite3
import time
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from sqlalchemy import update
from test_workflow import active, ev, published, send, start

import auth
import settings
from background_worker import sweep
from backup import snapshot
from db import auth_sessions, calls, jobs, transaction
from voice_worker import claim, heartbeat_and_recover, process


@pytest.mark.asyncio
async def test_maintenance_recovers_failed_worker_without_replaying_action(client):
    _, call = await active(client)
    await send(client, call["id"], "confirm synthetic callback")
    job = await claim()  # Claimed, then worker disappears before processing.
    async with transaction() as conn:
        await conn.execute(update(jobs).where(jobs.c.id == job["id"]).values(lease=0))
    await sweep()
    result = await ev(client, call["id"])
    assert result["state"] == "failed"
    assert not any(e["type"] == "tool" for e in result["items"])
    assert await claim() is None


@pytest.mark.asyncio
async def test_hangup_stops_stream_and_denies_new_turn(client):
    _, call = await active(client)
    await send(client, call["id"])
    task = asyncio.create_task(process(await claim()))
    await asyncio.sleep(0.08)
    assert (await client.post(f"/v1/calls/{call['id']}/end", json={})).status_code == 200
    before = await ev(client, call["id"])
    await task
    assert not (await ev(client, call["id"], before["cursor"]))["items"]
    assert (await send(client, call["id"], key="new-turn-123")).status_code == 409


@pytest.mark.asyncio
async def test_session_cannot_outlive_authentication(client):
    aid = await published(client)
    await heartbeat_and_recover()
    expiry = time.time() + 30
    async with transaction() as conn:
        await conn.execute(update(auth_sessions).values(expires=expiry))
    result = await start(client, aid)
    assert result.json()["deadline"] == expiry


@pytest.mark.asyncio
async def test_other_subject_cannot_read_call_events(client):
    _, call = await active(client)
    # Even another member in this same tenant may not read this user's private test.
    async with transaction() as conn:
        await conn.execute(update(calls).where(calls.c.id == call["id"]).values(subject="another-operator"))
    assert (await client.get(f"/v1/calls/{call['id']}/events")).status_code == 403


@pytest.mark.asyncio
async def test_local_access_is_opt_in(client, monkeypatch):
    monkeypatch.setattr(settings, "DEV_AUTH", False)
    assert (await client.get("/v1/me")).status_code == 401
    assert (await client.post("/v1/dev/session", json={})).status_code == 403


@pytest.mark.asyncio
@pytest.mark.parametrize("invalid", ["signature", "audience", "issuer", "expired", "none"])
async def test_signed_identity_validation_rejects_invalid_tokens(client, monkeypatch, invalid):
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://identity.example.invalid")
    monkeypatch.setattr(
        auth,
        "_jwks",
        SimpleNamespace(get_signing_key_from_jwt=lambda raw: SimpleNamespace(key=private.public_key())),
    )
    claims = {
        "sub": "local-operator",
        "iss": settings.SUPABASE_URL + "/auth/v1",
        "aud": "authenticated",
        "exp": time.time() + 60,
    }
    signing = private
    if invalid == "signature":
        signing = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    if invalid == "audience":
        claims["aud"] = "other"
    if invalid == "issuer":
        claims["iss"] = "https://attacker.invalid"
    if invalid == "expired":
        claims["exp"] = 0
    token = (
        jwt.encode(claims, signing, algorithm="RS256")
        if invalid != "none"
        else jwt.encode(claims, "", algorithm="none")
    )
    assert (await client.get("/v1/me", headers={"authorization": "Bearer " + token})).status_code == 401


def test_local_backup_and_restore_preserves_rows_and_never_overwrites(tmp_path):
    original = tmp_path / "original.sqlite"
    with sqlite3.connect(original) as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("CREATE TABLE sample (id TEXT, text TEXT)")
        conn.execute("INSERT INTO sample VALUES (?,?)", ("test", "සිංහල தமிழ்"))
    backup = snapshot(original, tmp_path / "backup.sqlite")
    restored = snapshot(backup, tmp_path / "restored.sqlite")
    with sqlite3.connect(restored) as conn:
        assert conn.execute("SELECT * FROM sample").fetchone() == ("test", "සිංහල தமிழ்")
        assert conn.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
    with pytest.raises(ValueError, match="already exists"):
        snapshot(backup, original)
