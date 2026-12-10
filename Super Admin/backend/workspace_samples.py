"""Ephemeral, explicitly fictional workspace activity. Never a billing ledger."""

from datetime import datetime, timedelta, timezone

from workspace_outcomes import sample_outcomes


def sample_activity(config, department=""):
    departments = [d for d in config["departments"] if not department or d["id"] == department]
    if not departments and not config["departments"]:
        departments = [{"id": "", "name": "General enquiries"}]
    today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date().isoformat()
    names = ["Nethmi", "Sahan", "Dinithi", "Kavindu", "Yasara", "Ravindu"]
    calls, agents, enquiries = [], [], []
    for dept in departments:
        i = next((index for index, item in enumerate(config["departments"]) if item["id"] == dept["id"]), 0)
        service = next(
            (s["name"] for s in config["services"] if s["department_id"] == dept["id"]), "General information"
        )
        agent = names[i % len(names)]
        agents.append(
            {
                "name": agent,
                "department": dept["name"],
                "service": service,
                "language": ["Sinhala", "English", "Tamil"][i % 3],
                "calls": 16,
                "state": "Sample ready",
            }
        )
        for j in range(2):
            calls.append(
                {
                    "id": f"SAMPLE-{i + 1:02}-{j + 1}",
                    "started_at": f"{today}T{8 + (i * 2 + j) % 10:02}:{(i * 13 + j * 23) % 60:02}:00+05:30",
                    "caller": f"Example caller {i * 2 + j + 1:02}",
                    "department": dept["name"],
                    "department_id": dept["id"],
                    "agent": agent,
                    "language": ["Sinhala", "English", "Tamil"][(i + j) % 3],
                    "duration_seconds": 150 + i * 13 + j * 36,
                    "outcome": "Resolved" if j == 0 else "Handed over",
                    "service": service,
                    "summary": f"Fictional enquiry about {service.lower()}. "
                    + (
                        "The agent shared the approved service overview."
                        if j == 0
                        else "The caller requested a staff callback."
                    ),
                    "transcript": [
                        {"speaker": "Caller", "text": "Could you explain this service and the next step?"},
                        {
                            "speaker": agent,
                            "text": "I can share the service overview and arrange a request for the responsible team to follow up.",
                        },
                    ],
                    "recording": "No audio exists for this fictional call.",
                }
            )
        enquiries.append(
            {
                "id": f"EXAMPLE-{i + 1:03}",
                "subject": f"{service} · callback request",
                "department": dept["name"],
                "owner": dept["name"] + " team",
                "state": "Open" if i % 2 == 0 else "In progress",
            }
        )
    n = len(departments)
    usage = [
        {
            "name": "Voice conversations",
            "unit": "Example minutes",
            "quantity": round(n * 23.5, 1),
            "credits": n * 300,
        },
        {"name": "Business actions", "unit": "Example tasks", "quantity": n * 7, "credits": n * 70},
        {
            "name": "Server & capacity",
            "unit": "Example GPU-hours",
            "quantity": round(n * 0.4, 1),
            "credits": n * 60,
        },
        {"name": "Campaign processing", "unit": "Example attempts", "quantity": n * 10, "credits": n * 40},
    ]
    used = sum(row["credits"] for row in usage)
    today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date().isoformat()
    outcomes = sample_outcomes(config, calls, enquiries, today)
    return {
        "outcomes": outcomes,
        "support_cases": [
            {
                "id": "ISSUE-" + call["id"],
                "call_id": call["id"],
                "issue": [
                    "Help completing a service request",
                    "Unable to get a status update",
                    "Previous request still unresolved",
                ][i % 3],
                "action": [
                    "Agent explained the approved steps and checked the caller understood",
                    "Agent recorded a callback request for the responsible team",
                    "Agent escalated the unresolved request with its reference",
                ][i % 3],
                "state": ["Resolved", "Waiting on customer", "Escalated"][i % 3],
                "customer_confirmed": i % 3 == 0,
                "confirmation": "Caller confirmed the issue was fixed in this fictional example"
                if i % 3 == 0
                else "No confirmation yet",
                "owner": call["agent"] if i % 3 == 0 else call["department"] + " team",
                "next_action": "No further action requested"
                if i % 3 == 0
                else "Contact the customer and verify the resolution",
            }
            for i, call in enumerate(calls[::2])
        ],
        "label": "Sample data — fictional activity, not real calls or charges",
        "calls": calls,
        "agents": agents,
        "enquiries": enquiries,
        "today": {
            "date": today,
            "timezone": "Asia/Colombo",
            "calls": len(calls),
            "resolved": sum(c["outcome"] == "Resolved" for c in calls),
            "handovers": sum(c["outcome"] == "Handed over" for c in calls),
            "new_enquiries": len(outcomes["cases"]),
            "followups": sum(e["state"] == "Open" for e in enquiries),
            "by_department": [
                {
                    "name": d["name"],
                    "calls": 2,
                    "new_enquiries": sum(c["department"] == d["name"] for c in outcomes["cases"]),
                }
                for d in departments
            ],
        },
        "metrics": {"calls": n * 16, "resolution": 81.3, "response_ms": 840, "credits": max(0, 10000 - used)},
        "usage": usage,
        "credits_used": used,
        "credit_allowance": 10000,
        "tokens": n * 12000,
        "minutes": round(n * 23.5, 1),
        "activity": [n * k for k in [1, 2, 1, 3, 4, 3, 2]],
        "languages": [
            {"name": "Sinhala", "percent": 60},
            {"name": "English", "percent": 25},
            {"name": "Tamil", "percent": 15},
        ],
    }
