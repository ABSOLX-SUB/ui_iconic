import os
import sys
import tempfile
from pathlib import Path

# Every test database is temporary. Never touches the operator's local workspace.
test_dir = tempfile.TemporaryDirectory(prefix="icorenic-voice-tests-")
os.environ["VOICE_DATABASE_URL"] = "sqlite+aiosqlite:///" + (Path(test_dir.name) / "test.sqlite").as_posix()
os.environ["VOICE_DEV_AUTH"] = "true"
os.environ["VOICE_TEST_FIXTURES"] = "true"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx
import pytest_asyncio

from api import app
from db import bootstrap, engine, metadata


@pytest_asyncio.fixture(autouse=True)
async def database():
    async with engine.begin() as conn:
        await conn.run_sync(metadata.drop_all)
        await conn.run_sync(metadata.create_all)
    await bootstrap()
    yield
    await engine.dispose()


@pytest_asyncio.fixture
async def client():
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app, client=("127.0.0.1", 1234)),
        base_url="http://localhost",
        headers={"origin": "http://localhost:5173", "x-voice-client": "super-admin"},
    ) as c:
        session = await c.post("/v1/dev/session", json={})
        assert session.status_code == 200, session.text
        c.headers["x-voice-csrf"] = session.json()["csrf"]
        yield c
