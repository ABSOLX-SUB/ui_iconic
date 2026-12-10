"""Fictional administrative healthcare outcomes; no clinical or patient records."""

from datetime import datetime, timedelta

from appointment_journey import AppointmentJourney, AppointmentRehearsal, plan_appointment


def healthcare_outcomes(config, calls, enquiries, today):
    cases, tasks = [], []
    for call in calls:
        name = call["department"].casefold()
        second = call["id"].endswith("-2")
        appointment = "appointment" in name or "channelling" in name
        report = "laborator" in name or "report" in name
        if appointment:
            kind = "Appointment"
            stage = "requested" if second else "confirmed"
            intent = "Request a consultation at the preferred hospital"
            result = (
                "Awaiting hospital slot confirmation"
                if second
                else "Hospital confirmation recorded in sample"
            )
            evidence = (
                "No appointment confirmation yet"
                if second
                else "Fictional scheduling acknowledgement " + call["id"]
            )
            next_action = (
                "Ask scheduling staff to confirm the requested slot"
                if second
                else "Send a consented appointment reminder"
            )
        elif report:
            kind, stage = "Report assistance", "verification"
            intent = "Ask how to access a laboratory report securely"
            result = "Secure hospital verification required"
            evidence = "No patient lookup performed; no report contents accessed"
            next_action = "Direct to the official report portal or authorized laboratory staff"
        else:
            kind = "Service enquiry"
            stage = "callback" if second else "resolved"
            intent = "Ask about " + call["service"].lower()
            result = (
                "Staff callback requested"
                if second
                else "Approved administrative guidance provided in sample"
            )
            evidence = (
                "Awaiting staff acknowledgement" if second else "Fictional reviewed hospital service guide"
            )
            next_action = (
                "Responsible hospital team to return the call" if second else "No further action requested"
            )
        call.update(
            direction="Inbound",
            customer_intent=intent,
            business_outcome=result,
            next_action=next_action,
            owner=call["department"] + " team",
            review_status="Sample administrative record",
            evidence=evidence,
            outcome="Resolved" if stage in ("confirmed", "resolved") else "Handed over",
            summary="Fictional call. " + result + ". " + evidence + ".",
            transcript=[
                {"speaker": "Caller", "text": intent},
                {
                    "speaker": call["agent"],
                    "text": "This is a fictional example. " + result + ". " + next_action + ".",
                },
            ],
        )
        cases.append(
            {
                "id": "HC-" + call["id"],
                "department": call["department"],
                "call_id": call["id"],
                "subject": kind,
                "stage": stage,
                "source": "Inbound",
                "owner": call["owner"],
                "evidence": evidence,
            }
        )
        if stage in ("requested", "verification", "callback"):
            tasks.append(
                {
                    "id": "TASK-" + call["id"],
                    "kind": "followup",
                    "state": "due",
                    "title": next_action,
                    "due": "Today · 16:30",
                    "owner": call["owner"],
                    "call_id": call["id"],
                }
            )
        elif stage == "confirmed":
            base = datetime.fromisoformat(today + "T12:00:00+05:30")
            visit = (base + timedelta(days=2)).replace(hour=10, minute=30)
            plan = plan_appointment(
                AppointmentJourney.model_validate(config.get("appointment_journey", {})),
                AppointmentRehearsal(
                    appointment_at=visit,
                    contact_verified=True,
                    confirmation_consent=True,
                    reminder_call_consent=True,
                ),
                base,
            )
            call["next_action"] = (
                "Example confirmation by selected channel, then consented reminder calls before the visit"
            )
            for item in plan["items"]:
                if item["kind"] == "confirmation" or item["state"] == "Suppressed":
                    continue
                tasks.append(
                    {
                        "id": "REM-" + call["id"] + "-" + item["kind"],
                        "kind": "reminder",
                        "state": "scheduled",
                        "title": "Day-before reminder call"
                        if item["kind"] == "day_before"
                        else "Appointment-morning reminder call",
                        "due": datetime.fromisoformat(item["at"]).strftime("%d %b · %H:%M") + " · Sri Lanka",
                        "owner": call["owner"],
                        "call_id": call["id"],
                    }
                )
    metrics = {
        "calls": len(calls),
        "leads": len(cases),
        "appointments": sum(c["subject"] == "Appointment" for c in cases),
        "confirmed": sum(c["stage"] == "confirmed" for c in cases),
        "reports": sum(c["subject"] == "Report assistance" for c in cases),
        "callbacks": sum(t["kind"] == "followup" for t in tasks),
        "resolved": sum(c["stage"] in ("confirmed", "resolved") for c in cases),
        "reminders": sum(t["kind"] == "reminder" for t in tasks),
        "followups": sum(t["kind"] == "followup" for t in tasks),
        "overdue": 0,
    }
    return {
        "focus": "healthcare",
        "date": today,
        "period": "Today · Sri Lanka time",
        "sample": True,
        "metrics": metrics,
        "cases": cases,
        "tasks": tasks,
        "outreach": [],
        "suppressed": 0,
        "definitions": {
            "confirmed": "Only an authoritative hospital acknowledgement confirms a booking. Sample acknowledgements are fictional.",
            "reports": "Administrative assistance requests, not medical reports or clinical results.",
        },
    }


def healthcare_briefing(question, data):
    o = data["sample"]["outcomes"]
    m, q = o["metrics"], question.casefold()
    body = (
        f"{m['calls']} calls: {m['appointments']} appointment requests, {m['confirmed']} hospital confirmations in the sample, "
        f"{m['reports']} report-assistance requests and {m['callbacks']} staff follow-ups. "
        "A request alone is not a confirmed booking. No real appointments were made."
    )
    if any(word in q for word in ("report", "result", "patient", "medical", "diagnos")):
        body += "\nReport assistance covers secure access and readiness only. No patient results or report files are available here. Verification stays in the hospital portal; never send report passcodes or OTPs to Soul. Clinical questions go to hospital staff."
    if any(word in q for word in ("follow", "remind", "attention")):
        body += "\n" + "\n".join(f"{t['title']} — {t['owner']} — {t['due']}" for t in o["tasks"])
        body += "\nThese example reminders are not sent or scheduled with a real service."
    if any(word in q for word in ("cold", "campaign", "sale")):
        body += "\nThis patient-service workspace measures administrative help, not sales conversion. There is no cold-call campaign; callbacks and reminders require consent."
    return {
        "answer": f"Sample briefing for {o['date']} (Sri Lanka time) — fictional, not live activity.\n\n"
        + body,
        "cards": [
            {"label": "Appointment requests", "value": str(m["appointments"])},
            {"label": "Hospital confirmations", "value": str(m["confirmed"])},
            {"label": "Staff follow-ups", "value": str(m["callbacks"])},
        ],
        "followups": [
            "How many appointments were confirmed?",
            "Which follow-ups need attention?",
            "How are report requests handled?",
        ],
        "sources": [
            {"title": "Patient-service results", "route": "reports"},
            {"title": "Requests & follow-ups", "route": "enquiries"},
        ],
    }
