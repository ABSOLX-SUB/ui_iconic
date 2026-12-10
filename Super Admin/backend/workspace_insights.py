"""Executive questions grounded in the authorized dashboard response, without invented live metrics."""

import re

from workspace_outcomes import outcome_briefing


def executive_answer(message, data, previous_question=""):
    q = message.casefold()
    previous = previous_question.casefold()
    if (
        data.get("branding", {}).get("business_focus") == "healthcare"
        and any(w in q for w in ("how", "when", "whatsapp", "email", "schedule"))
        and any(w in q for w in ("remind", "confirmation", "booking journey"))
    ):
        from appointment_journey import AppointmentJourney

        p = AppointmentJourney.model_validate(data["branding"].get("appointment_journey", {}))
        reminders = []
        if p.day_before:
            reminders.append("the day before at " + p.day_before_time)
        if p.same_day:
            reminders.append("on the appointment day at " + p.same_day_time)
        return {
            "answer": "The saved journey is: check hospital availability → confirm the booking with the hospital → verify the caller’s chosen WhatsApp number or email in the hospital system → send the schedule with separate recorded permission. "
            + (
                "Reminder calls are planned " + " and ".join(reminders) + " (Sri Lanka time). "
                if reminders
                else "Reminder calls are disabled in the saved policy. "
            )
            + f"No reminder calls during {p.quiet_start}–{p.quiet_end}, or within {p.minimum_lead_minutes} minutes of the appointment. Skip expired times. Cancellation stops reminders; rescheduling invalidates the old schedule. Delivery failures and missed calls go to {p.staff_team}. "
            + "These are configured rules, not a live booking or delivery service. No messages or calls have been sent.",
            "cards": [],
            "sources": [{"title": "Appointment journey & reminders", "route": "overview"}],
        }
    lead_question = bool(re.search(r"\bleads?\b", q)) or (
        bool(re.search(r"\b(enquir\w*|inquir\w*|service requests?)\b", q))
        and any(w in q for w in ("today", "how many", "received", "new ", "get any"))
    )
    breakdown = any(
        w in q for w in ("which department", "breakdown", "by department", "where did", "which team")
    )
    attention = any(
        w in q
        for w in (
            "attention",
            "follow up",
            "follow-up",
            "callback",
            "urgent",
            "pending",
            "handover",
            "escalation",
        )
    )
    activity = any(w in q for w in ("call", "agent", "operation", "workspace")) and any(
        w in q
        for w in (
            "today",
            "how are",
            "how's",
            "hows",
            "how many",
            "performance",
            "overview",
            "summary",
            "going",
            "work",
        )
    )
    related_followup = breakdown and any(
        w in previous for w in ("lead", "today", "call", "attention", "enquir")
    )
    flow = any(w in q for w in ("how does", "how do", "how it works")) and any(
        w in q for w in ("call", "agent")
    )
    if flow:
        return {
            "answer": "The planned call journey is: incoming call → language and service selection → the assigned agent checks approved knowledge → authorized tools check customer information when needed → the agent replies or hands over to staff. Calls and enquiries then feed this dashboard. This workspace’s live phone line, runtime and business systems are not connected yet.",
            "cards": [],
            "sources": [{"title": "Workspace connection status", "route": "settings"}],
        }
    business_question = any(
        w in q
        for w in (
            "appointment",
            "report request",
            "report assist",
            "report handled",
            "patient service",
            "sales",
            "converted",
            "conversion",
            "cold call",
            "campaign",
            "reminder",
            "repeat enquir",
            "answers need review",
            "referrals",
            "accurate",
        )
    )
    if not (lead_question or attention or activity or related_followup or business_question):
        return None
    # Do not let a broad executive intent bypass sensitive-information or unsupported-value handling.
    if any(
        w in q
        for w in (
            "password",
            "account number",
            "national id",
            "customer balance",
            "api key",
            "revenue",
            "profit",
            "yesterday",
            "last month",
            "last week",
            "interest",
            "eligib",
            "approv",
        )
    ):
        return {
            "answer": "I don’t have verified data for that request. I can summarize today’s labelled sample calls, enquiries and follow-ups, or show the actual connection status. I cannot infer revenue, approvals, private account details or comparisons with other dates.",
            "cards": [],
            "sources": [],
        }
    briefing = outcome_briefing(message, data)
    if briefing:
        return briefing
    sample = data.get("sample")
    followups = ["How are calls going today?", "Did we get any leads today?", "What needs my attention?"]
    if not sample:
        return {
            "answer": "I can’t confirm today’s calls or leads yet: the live call and enquiry feeds are not connected to this workspace. That means unknown, not zero. Once those feeds are connected, Soul can summarize the authorized activity. In the local preview, turn on Show sample data to explore an example.",
            "cards": [],
            "followups": ["How does a call work?", "How do I connect my agents?"],
            "sources": [{"title": "Workspace connection status", "route": "settings"}],
        }
    t = sample["today"]
    government = "government" in data["branding"]["name"].casefold()
    noun = "service requests" if government else "new enquiries / leads"
    prefix = f"Sample briefing for {t['date']} (Sri Lanka time) — fictional, not live activity."
    if related_followup or (breakdown and (lead_question or activity)):
        lines = [
            f"{r['name']}: {r['calls']} calls; {r['new_enquiries']} new enquiry." for r in t["by_department"]
        ]
        body = "Here is the breakdown within your permitted departments:\n" + "\n".join(lines)
    elif lead_question:
        body = f"Yes—in the sample, {t['new_enquiries']} {noun} were captured today. {t['followups']} are open for follow-up. These are enquiry records, not confirmed sales or qualified opportunities."
        if government:
            body += " For 1919, I report citizen service requests rather than sales leads."
        followups = [
            "Which departments did they come from?",
            "What needs my attention?",
            "How are calls going today?",
        ]
    elif attention:
        body = f"Your sample follow-up queue has {t['followups']} open enquiries, and {t['handovers']} calls were handed over to staff today. Review the enquiry queue and assign the open requests to the responsible team. I haven’t contacted anyone or changed assignments."
    else:
        body = f"Today’s sample shows {t['calls']} calls: {t['resolved']} resolved and {t['handovers']} handed over to staff. It produced {t['new_enquiries']} {noun}, with {t['followups']} open follow-ups. The sample response time is {sample['metrics']['response_ms']} ms."
    return {
        "answer": prefix + "\n\n" + body,
        "cards": [
            {"label": "Sample calls today", "value": str(t["calls"])},
            {
                "label": "Service requests" if government else "New enquiries / leads",
                "value": str(t["new_enquiries"]),
            },
            {"label": "Open follow-ups", "value": str(t["followups"])},
        ],
        "followups": followups,
        "sources": [
            {"title": "Sample conversations", "route": "calls"},
            {"title": "Sample enquiries & follow-ups", "route": "enquiries"},
        ],
    }
