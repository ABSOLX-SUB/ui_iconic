"""Deterministic, explicitly synthetic turn worker. No cloud requests or speech claims."""

import asyncio
import time

from sqlalchemy import insert, select, update

from api import finish
from auth import PERMISSIONS
from db import agents, callbacks, calls, emit, heartbeats, ident, jobs, members, one, tenants, transaction

REPLIES = {
    "en": "This is a scripted local test, not a live language model. I can explain the test workflow or record a synthetic callback request. No real business database is connected.",
    "si": "මෙය දේශීය පරීක්ෂණ පිළිතුරකි. සැබෑ හඬ සේවාවක් හෝ ව්‍යාපාරික දත්ත සමුදායක් සම්බන්ධ කර නැත.",
    "ta": "இது உள்ளூர் சோதனைக்கான பதில். உண்மையான குரல் சேவையோ வணிகத் தரவுத்தளமோ இணைக்கப்படவில்லை.",
    "si-en": "මෙය local test එකකි. Mixed-language speech recognition has not been tested.",
    "ta-en": "இது local test. Mixed-language speech recognition has not been tested.",
}


async def still_allowed(conn, job):
    c = await one(conn, select(calls).where(calls.c.id == job["call_id"]).with_for_update())
    if not c or c["state"] not in ("connecting", "active") or c["generation"] != job["generation"]:
        return None
    t = await one(conn, select(tenants).where(tenants.c.id == c["tenant_id"]))
    m = await one(
        conn,
        select(members).where(
            members.c.tenant_id == c["tenant_id"],
            members.c.subject == c["subject"],
            members.c.revoked.is_(False),
        ),
    )
    a = await one(conn, select(agents).where(agents.c.id == c["agent_id"]))
    if (
        not t
        or t["state"] != "active"
        or not m
        or "call.start" not in PERMISSIONS.get(m["role"], set())
        or not a
        or not a["active"]
        or c["deadline"] <= time.time()
    ):
        await finish(conn, c, "failed", "access_revoked_or_duration_limit")
        return None
    return c


async def heartbeat_and_recover():
    now = time.time()
    async with transaction() as conn:
        if await one(conn, select(heartbeats).where(heartbeats.c.id == "mock-voice")):
            await conn.execute(update(heartbeats).where(heartbeats.c.id == "mock-voice").values(at=now))
        else:
            await conn.execute(insert(heartbeats).values(id="mock-voice", at=now))
        stale = (
            (await conn.execute(select(jobs).where(jobs.c.state == "running", jobs.c.lease < now)))
            .mappings()
            .all()
        )
        for j in stale:
            c = await one(conn, select(calls).where(calls.c.id == j["call_id"]))
            await finish(conn, c, "failed", "worker_lease_expired")
        active = (
            (await conn.execute(select(calls).where(calls.c.state.in_(["connecting", "active"]))))
            .mappings()
            .all()
        )
        for c in active:
            await still_allowed(conn, {"call_id": c["id"], "generation": c["generation"]})


async def claim():
    async with transaction() as conn:
        j = await one(
            conn,
            select(jobs)
            .where(jobs.c.state == "queued")
            .order_by(jobs.c.created)
            .with_for_update(skip_locked=True)
            .limit(1),
        )
        if not j:
            return None
        await conn.execute(
            update(jobs)
            .where(jobs.c.id == j["id"], jobs.c.state == "queued")
            .values(state="running", lease=time.time() + 30)
        )
        return dict(j)


async def process(job):
    began = time.perf_counter()
    queue_ms = max(0, (time.time() - job["created"]) * 1000)
    async with transaction() as conn:
        c = await still_allowed(conn, job)
        if not c:
            await conn.execute(update(jobs).where(jobs.c.id == job["id"]).values(state="cancelled"))
            return
        if job["kind"] == "start":
            await conn.execute(
                update(calls).where(calls.c.id == c["id"]).values(state="active", active_at=time.time())
            )
            await emit(conn, c["id"], "status", {"state": "active", "mode": "mock"})
            await emit(
                conn,
                c["id"],
                "transcript",
                {
                    "role": "agent",
                    "text": "[Scripted text simulation] "
                    + c["snapshot"]["disclosure"]
                    + " "
                    + c["snapshot"]["greeting"],
                    "final": True,
                    "turn_id": job["id"],
                    "source": "configured test greeting",
                },
            )
            await conn.execute(update(jobs).where(jobs.c.id == job["id"]).values(state="done"))
            return
    payload = job["payload"]
    text = REPLIES[payload["language"]]
    if payload["text"].strip().lower() == "confirm synthetic callback":
        async with transaction() as conn:
            c = await still_allowed(conn, job)
            if not c:
                return
            old = await one(
                conn, select(callbacks).where(callbacks.c.call_id == c["id"], callbacks.c.key == job["key"])
            )
            ref = old["id"] if old else ident("callback")
            if not old:
                await conn.execute(
                    insert(callbacks).values(
                        id=ref,
                        tenant_id=c["tenant_id"],
                        call_id=c["id"],
                        key=job["key"],
                        request="Synthetic callback explicitly confirmed in local test",
                        state="test-only",
                    )
                )
            await emit(
                conn,
                c["id"],
                "tool",
                {
                    "name": "synthetic_callback",
                    "reference": ref,
                    "status": "persisted-test-record",
                    "external_action": False,
                },
            )
        text = "Synthetic callback saved with reference " + ref + ". No person will be contacted."
    elif "callback" in payload["text"].lower():
        text = "To test a durable callback, type exactly: confirm synthetic callback. This creates a test record only and does not contact anyone."
    elif "loan" in payload["text"].lower() or "price" in payload["text"].lower():
        text = "No approved live product information is connected to this test agent. I cannot invent loan terms, prices or eligibility. This test can capture a synthetic callback after your confirmation."
    partial = ""
    first_ms = None
    for word in text.split(" "):
        await asyncio.sleep(0.025)  # Deterministic streaming test, deliberately not a latency benchmark.
        partial += (" " if partial else "") + word
        async with transaction() as conn:
            if not await still_allowed(conn, job):
                return
            if first_ms is None:
                first_ms = (time.perf_counter() - began) * 1000
            await emit(
                conn,
                job["call_id"],
                "transcript",
                {
                    "role": "agent",
                    "text": partial,
                    "final": False,
                    "turn_id": job["id"],
                    "source": "scripted mock",
                    "language": payload["language"],
                },
            )
    async with transaction() as conn:
        if not await still_allowed(conn, job):
            return
        await emit(
            conn,
            job["call_id"],
            "transcript",
            {
                "role": "agent",
                "text": text,
                "final": True,
                "turn_id": job["id"],
                "source": "scripted mock",
                "language": payload["language"],
            },
        )
        await emit(
            conn,
            job["call_id"],
            "timing",
            {
                "queue_ms": round(queue_ms, 2),
                "worker_first_text_ms": round(first_ms or 0, 2),
                "worker_total_ms": round((time.perf_counter() - began) * 1000, 2),
                "language": payload["language"],
                "mode": "mock",
                "useful_audible_ms": None,
            },
        )
        await conn.execute(update(jobs).where(jobs.c.id == job["id"]).values(state="done"))


async def run():
    tasks = set()
    print("ICORENIC local text-simulation voice worker ready. No speech provider is called.", flush=True)
    try:
        while True:
            await heartbeat_and_recover()
            done = {t for t in tasks if t.done()}
            for t in done:
                if not t.cancelled() and t.exception():
                    print("Turn failed; durable lease recovery will mark the call failed.", flush=True)
            tasks -= done
            if len(tasks) < 2:
                job = await claim()
                if job:
                    tasks.add(asyncio.create_task(process(job)))
            await asyncio.sleep(0.15)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        async with transaction() as conn:
            await conn.execute(update(heartbeats).where(heartbeats.c.id == "mock-voice").values(at=0))


if __name__ == "__main__":
    asyncio.run(run())
