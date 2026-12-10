"""Explicit local-only telemetry exercise; never sends a call or writes production-mode events."""

import uuid
from datetime import datetime, timedelta, timezone

import httpx


def main():
    org = "local-call-qa-" + uuid.uuid4().hex[:8]
    base = "/v1/client-workspaces/" + org
    with httpx.Client(
        base_url="http://127.0.0.1:8010",
        headers={"Origin": "http://localhost:5173", "X-Voice-Client": "super-admin"},
    ) as client:
        session = client.post("/v1/dev/session", json={})
        session.raise_for_status()
        client.headers["X-Voice-CSRF"] = session.json()["csrf"]
        profile = client.put(
            base,
            json={
                "name": "Local call backend QA",
                "short_name": "Local call QA",
                "monogram": "QA",
                "departments": [{"id": "qa", "name": "Local testing"}],
            },
        )
        profile.raise_for_status()
        start = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=10)
        for i, outcome in enumerate(["Resolved", "Follow-up", "Transferred"]):
            body = dict(
                external_id=f"LOCAL-{i + 1}",
                revision=1,
                department_id="qa",
                mode="test",
                agent_name="Soul",
                caller_ref="Synthetic caller",
                direction="Inbound",
                language="English",
                state="Ringing",
                started_at=start.isoformat(),
            )
            for revision, state in enumerate(["Ringing", "Active", "Ended"], 1):
                body.update(event_key=uuid.uuid4().hex, revision=revision, state=state)
                if state == "Ended":
                    body.update(
                        ended_at=(start + timedelta(seconds=120 + i * 30)).isoformat(),
                        outcome=outcome,
                        summary="Synthetic local enquiry; no customer contacted.",
                        next_action="Review callback" if outcome == "Follow-up" else "",
                        response_ms=350 + i * 100,
                        input_tokens=100 + i * 10,
                        output_tokens=40 + i * 5,
                    )
                result = client.post(base + "/call-events", json=body)
                result.raise_for_status()
            duplicate = client.post(base + "/call-events", json=body)
            assert duplicate.json()["duplicate"]
        report = client.get(base + "/call-activity?mode=test").json()
        assert report["metrics"]["calls"] == 3 and report["metrics"]["seconds"] == 450
        assert client.get(base + "/call-activity").json()["items"] == []
        print("Verified 9 lifecycle events, duplicate replay, 3 stored calls, 450 seconds; production empty.")
        print("http://localhost:5173/Client%20Dashboard/index.html?preview=" + org + "#calls")
        print("Disable sample data, then choose Local test records in Conversations.")


if __name__ == "__main__":
    main()
