"""Customer outcomes derived from explicitly fictional, department-scoped records."""


def outcome_focus(config):
    if config.get("business_focus") in ("sales", "service", "healthcare"):
        return config["business_focus"]
    name = config.get("name", "").casefold()
    return "service" if "government" in name or "1919" in name else "sales"


def sample_outcomes(config, calls, enquiries, today):
    focus = outcome_focus(config)
    if focus == "healthcare":
        from workspace_healthcare import healthcare_outcomes

        return healthcare_outcomes(config, calls, enquiries, today)
    cases, tasks, outreach = [], [], []
    for index, enquiry in enumerate(enquiries):
        department = enquiry["department"]
        dept_calls = [c for c in calls if c["department"] == department]
        first, second = dept_calls
        stable = int(enquiry["id"].split("-")[-1]) - 1
        first["direction"], second["direction"] = "Inbound", "Outbound"
        if focus == "service":
            second["direction"] = "Inbound"
            for j, call in enumerate(dept_calls):
                resolved = j == 0
                call.update(
                    customer_intent="Understand the required documents and next step",
                    business_outcome="Information provided" if resolved else "Department referral pending",
                    next_action="Review the answer against the current service guide"
                    if resolved
                    else "Confirm the receiving department has accepted the referral",
                    owner=department + " team",
                    review_status="Checked against guide" if resolved else "Review required",
                    evidence="Example service guide · version 1"
                    if resolved
                    else "Guidance needs confirmation by the department",
                )
                cases.append(
                    {
                        "id": "REQ-" + call["id"],
                        "department": department,
                        "call_id": call["id"],
                        "subject": call["service"],
                        "stage": "resolved" if resolved else "referred",
                        "repeat": not resolved,
                        "reviewed": resolved,
                        "source": "Inbound",
                        "owner": call["owner"],
                        "evidence": call["evidence"],
                    }
                )
        else:
            stage = ["won", "application", "qualified", "new"][stable % 4]
            source_call = dept_calls[stable % 2]
            for call in dept_calls:
                call.update(
                    customer_intent="Compare options and ask about the next step",
                    business_outcome="Information enquiry",
                    next_action="No follow-up requested",
                    owner=department + " team",
                    review_status="Summary available",
                    evidence="Example transcript; no sale implied",
                )
            evidence = (
                "Example CRM completed-contract event"
                if stage == "won"
                else "Example CRM opportunity; sale not confirmed"
            )
            source_call.update(
                business_outcome={
                    "won": "Sale confirmed in example CRM",
                    "application": "Application started",
                    "qualified": "Qualified lead",
                    "new": "New lead",
                }[stage],
                next_action="Review the completed-contract reference"
                if stage == "won"
                else "Contact the customer at the agreed callback time",
                evidence=evidence,
            )
            cases.append(
                {
                    "id": enquiry["id"],
                    "department": department,
                    "call_id": source_call["id"],
                    "subject": source_call["service"],
                    "stage": stage,
                    "source": source_call["direction"],
                    "owner": department + " team",
                    "evidence": evidence,
                }
            )
            outreach.extend(
                [
                    {"department": department, "result": "connected", "call_id": second["id"]},
                    {"department": department, "result": "no_answer", "call_id": None},
                ]
            )
        tasks.append(
            {
                "id": "TASK-" + enquiry["id"],
                "department": department,
                "title": "Confirm referral receipt" if focus == "service" else "Customer callback",
                "kind": "followup",
                "state": "overdue" if stable % 2 == 0 else "due",
                "due": "09:00 · overdue" if stable % 2 == 0 else "16:30 · today",
                "owner": department + " team",
                "call_id": second["id"],
            }
        )
        tasks.append(
            {
                "id": "REM-" + enquiry["id"],
                "department": department,
                "title": "Recheck service guidance"
                if focus == "service"
                else "Document / appointment reminder",
                "kind": "reminder",
                "state": "scheduled",
                "due": "Tomorrow · 09:00",
                "owner": department + " team",
                "call_id": first["id"],
            }
        )
    for task in tasks:
        if task["kind"] == "followup":
            call = next(c for c in calls if c["id"] == task["call_id"])
            call["next_action"] = task["title"] + " · " + task["due"]
    won = sum(c["stage"] == "won" for c in cases)
    lead_count = len(cases)
    metrics = {
        "calls": len(calls),
        "leads": lead_count,
        "qualified": sum(c["stage"] in ("qualified", "application", "won") for c in cases),
        "applications": sum(c["stage"] in ("application", "won") for c in cases),
        "sales": won,
        "conversion": round(won / lead_count * 100, 1) if lead_count else None,
        "call_conversion": round(won / len(calls) * 100, 1) if calls else None,
        "followups": sum(t["kind"] == "followup" for t in tasks),
        "overdue": sum(t["state"] == "overdue" for t in tasks),
        "reminders": sum(t["kind"] == "reminder" for t in tasks),
        "resolved": sum(c["stage"] == "resolved" for c in cases),
        "referred": sum(c["stage"] == "referred" for c in cases),
        "repeat": sum(c.get("repeat", False) for c in cases),
        "reviewed": sum(c.get("reviewed", False) for c in cases),
    }
    return {
        "focus": focus,
        "date": today,
        "period": "Today · Sri Lanka time",
        "sample": True,
        "metrics": metrics,
        "cases": cases,
        "tasks": tasks,
        "outreach": outreach,
        "suppressed": len(enquiries) if focus == "sales" else 0,
        "definitions": {
            "sales": "A completed contract recorded by the business system, not an agent's claim or a loan approval.",
            "conversion": "Confirmed sales / unique leads created today. Same cohort; attributed to a call, not proof that AI caused the sale.",
            "resolved": "Requested information supplied and resolution recorded. Pending referrals remain unresolved.",
            "reviewed": "Answer checked against the stated service guide; no unsupported accuracy percentage.",
        },
    }


def outcome_briefing(question, data):
    o = (data.get("sample") or {}).get("outcomes")
    if not o:
        return None
    if outcome_focus(data["branding"]) == "healthcare":
        from workspace_healthcare import healthcare_briefing

        return healthcare_briefing(question, data)
    service = outcome_focus(data["branding"]) == "service"
    if service != (o["focus"] == "service"):
        return None
    q, m = question.casefold(), o["metrics"]
    if any(
        term in q for term in ("which department", "breakdown", "by department", "where did", "which team")
    ):
        return None
    if service:
        body = f"{m['calls']} calls produced {m['resolved']} resolved information requests and {m['referred']} pending referrals. {m['repeat']} were repeat enquiries. {m['reviewed']} of {m['leads']} answers have a recorded guide check; the rest need review. This is review coverage, not a measured accuracy score."
        if "lead" in q or "sale" in q or "cold" in q:
            body = "For 1919, success means citizen service requests resolved, not sales leads. " + body
        suggestions = [
            "Which referrals need follow-up?",
            "Which answers need review?",
            "Summarize the calls today",
        ]
    else:
        body = f"{m['calls']} connected calls produced {m['leads']} unique leads. {m['qualified']} reached qualification, {m['applications']} reached an application, and {m['sales']} has a completed-contract event in the example CRM. Lead-to-sale conversion is {m['conversion']}%; call-to-sale conversion is {m['call_conversion']}%. These are attributed outcomes, not proof of incremental sales caused by AI."
        suggestions = [
            "How many calls converted to sales?",
            "Which follow-ups are overdue?",
            "How did cold calls perform today?",
        ]
    if any(term in q for term in ("follow", "remind", "attention")):
        body = f"{m['followups']} follow-ups are due, including {m['overdue']} overdue; {m['reminders']} reminders are scheduled in this example. "
        body += "\n" + "\n".join(f"{t['title']} — {t['owner']} — {t['due']}" for t in o["tasks"])
        body += "\nOpen the enquiry queue to review the related call. No calls or messages have been sent."
    elif "cold" in q or "campaign" in q or "outbound" in q:
        if not service:
            connected = sum(r["result"] == "connected" for r in o["outreach"])
            leads = [c for c in o["cases"] if c["source"] == "Outbound"]
            sales = sum(c["stage"] == "won" for c in leads)
            body = f"The sample cold-call campaign has {len(o['outreach'])} attempts, {connected} connected calls, {len(leads)} leads and {sales} confirmed sales. {o['suppressed']} excluded contacts were not dialled and are not counted as attempts. No real campaign has run."
    elif service and any(term in q for term in ("review", "accur", "repeat")):
        body += "\nReview these requests:\n" + "\n".join(
            f"{c['department']}: {c['evidence']}" for c in o["cases"] if not c["reviewed"]
        )
    elif "summary" in q or "summarize" in q:
        body += "\n\n" + "\n".join(
            f"{c['department']}: {c['business_outcome']}. Next: {c['next_action']}."
            for c in data["sample"]["calls"][:6]
        )
    return {
        "answer": f"Sample briefing for {o['date']} (Sri Lanka time) — fictional, not live activity.\n\n"
        + body,
        "cards": [
            {"label": "Sample calls today", "value": str(m["calls"])},
            {"label": "Service requests" if service else "Unique leads", "value": str(m["leads"])},
            {
                "label": "Resolved requests" if service else "Confirmed sales",
                "value": str(m["resolved"] if service else m["sales"]),
            },
        ],
        "followups": suggestions,
        "sources": [
            {"title": "Outcome report & evidence", "route": "reports"},
            {"title": "Requests & follow-ups" if service else "Leads & follow-ups", "route": "enquiries"},
        ],
    }
