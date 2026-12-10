"""Recover expired calls and leases independently of the response path."""

import asyncio
import time

from sqlalchemy import select

from api import finish
from db import calls, jobs, one, transaction


async def sweep():
    async with transaction() as conn:
        active = (
            (await conn.execute(select(calls).where(calls.c.state.in_(["connecting", "active"]))))
            .mappings()
            .all()
        )
        for call in active:
            lease = await one(
                conn,
                select(jobs).where(
                    jobs.c.call_id == call["id"], jobs.c.state == "running", jobs.c.lease < time.time()
                ),
            )
            if call["deadline"] <= time.time() or lease:
                await finish(conn, call, "failed", "worker_timeout" if lease else "maximum_duration")


async def run():
    while True:
        await sweep()
        await asyncio.sleep(2)


if __name__ == "__main__":
    asyncio.run(run())
