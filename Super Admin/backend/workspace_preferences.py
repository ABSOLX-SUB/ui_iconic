"""Personal display choices. These never confer access to workspace data."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import JSON, Column, String, Table, insert, select, update

from db import metadata, one

preferences = Table(
    "client_overview_preferences",
    metadata,
    Column("org_id", String, primary_key=True),
    Column("subject", String, primary_key=True),
    Column("config", JSON, nullable=False),
)
Widget = Literal[
    "attention", "metrics", "activity", "resolution", "pipeline", "focus", "followups", "outreach", "summaries"
]
Metric = Literal[
    "calls",
    "leads",
    "sales",
    "conversion",
    "followups",
    "resolved",
    "referred",
    "repeat",
    "review",
    "appointments",
    "confirmed",
    "reports",
    "callbacks",
]


MenuPage = Literal[
    "calls",
    "enquiries",
    "agents",
    "operations",
    "bookings",
    "orders",
    "tracking",
    "calendar",
    "followups",
    "services",
    "knowledge",
    "connections",
    "campaigns",
    "reports",
    "credits",
    "team",
]


class MenuPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hidden_pages: list[MenuPage] = Field(max_length=16)

    @model_validator(mode="after")
    def unique(self):
        if len(set(self.hidden_pages)) != len(self.hidden_pages):
            raise ValueError("Choose each section only once.")
        return self


class OverviewPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    widgets: list[Widget] = Field(min_length=1, max_length=9)
    metrics: list[Metric] = Field(min_length=1, max_length=8)

    @model_validator(mode="after")
    def unique(self):
        if len(set(self.widgets)) != len(self.widgets) or len(set(self.metrics)) != len(self.metrics):
            raise ValueError("Choose each item only once.")
        return self


async def read_preferences(conn, org_id, subject):
    row = await one(
        conn, select(preferences).where(preferences.c.org_id == org_id, preferences.c.subject == subject)
    )
    return row["config"] if row else None


async def write_preferences(conn, org_id, subject, body):
    values = {**(await read_preferences(conn, org_id, subject) or {}), **body.model_dump()}
    if await read_preferences(conn, org_id, subject) is None:
        await conn.execute(insert(preferences).values(org_id=org_id, subject=subject, config=values))
    else:
        await conn.execute(
            update(preferences)
            .where(preferences.c.org_id == org_id, preferences.c.subject == subject)
            .values(config=values)
        )
    return values
