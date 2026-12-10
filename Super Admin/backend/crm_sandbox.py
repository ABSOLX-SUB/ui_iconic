"""Local-only CRM contract simulator. Never represents a real CRM connection."""

import hashlib

from fastapi import FastAPI, Header, HTTPException
from sqlalchemy import JSON, Column, String, Table, insert, select

from db import engine, metadata, one, transaction

records = Table(
    "crm_simulator_records",
    metadata,
    Column("workspace", String, primary_key=True),
    Column("key", String, primary_key=True),
    Column("reference", String, nullable=False),
    Column("payload", JSON, nullable=False),
)
app = FastAPI(title="ICORENIC local CRM simulator")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "local CRM simulator"}


@app.post("/records")
async def create(payload: dict, x_workspace: str = Header(), idempotency_key: str = Header()):
    async with transaction() as conn:
        old = await one(
            conn, select(records).where(records.c.workspace == x_workspace, records.c.key == idempotency_key)
        )
        if old:
            if old["payload"] != payload:
                raise HTTPException(409, "Idempotency conflict")
            return {"id": old["reference"], "status": "accepted"}
        reference = "LOCAL-" + hashlib.sha256((x_workspace + idempotency_key).encode()).hexdigest()[:12]
        await conn.execute(
            insert(records).values(
                workspace=x_workspace, key=idempotency_key, reference=reference, payload=payload
            )
        )
        return {"id": reference, "status": "accepted"}


@app.get("/records/{reference}")
async def read(reference: str, x_workspace: str = Header()):
    async with engine.connect() as conn:
        row = await one(
            conn, select(records).where(records.c.workspace == x_workspace, records.c.reference == reference)
        )
    if not row:
        raise HTTPException(404)
    return {"id": reference, "status": "accepted"}
