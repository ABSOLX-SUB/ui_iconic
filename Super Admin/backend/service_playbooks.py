"""Outcome-led service definitions shared with both dashboards via the API."""


def task(key, label, section):
    return {"id": key, "name": label, "section": section}


def field(key, label, required=False, options=None):
    return {"key": key, "label": label, "required": required, "options": options or []}


def playbook(key, name, goal, actions, fields, systems, steps, exceptions):
    return dict(
        id=key,
        name=name,
        goal=goal,
        actions=actions,
        fields=fields,
        systems=systems,
        steps=steps,
        exceptions=exceptions,
    )


PLAYBOOKS = [
    playbook(
        "education",
        "Student admissions",
        "Enquiries become counselling sessions and enrolments.",
        [
            task("admission", "Admissions lead", "leads"),
            task("counselling", "Counselling appointment", "bookings"),
            task("parent", "Parent callback", "followups"),
            task("registration", "Registration follow-up", "followups"),
        ],
        [
            field("programme", "Programme / course", True),
            field("intake", "Intake"),
            field("campus", "Campus / online"),
            field("student_ref", "Student / guardian reference"),
        ],
        ["Course and fee catalogue", "Admissions CRM", "Counsellor calendar"],
        [
            "Understand course interest",
            "Explain approved entry and fee rules",
            "Arrange counselling",
            "Follow up application",
            "Record admissions outcome",
        ],
        ["Waitlisted intake", "Missing documents", "Parent authorization", "Scholarship questions to staff"],
    ),
    playbook(
        "vehicle",
        "Vehicle sales & service",
        "Qualified showroom visits, test drives and workshop jobs.",
        [
            task("vehicle_lead", "Vehicle sales lead", "leads"),
            task("test_drive", "Test drive", "bookings"),
            task("workshop", "Workshop appointment", "bookings"),
            task("repair_status", "Workshop status enquiry", "tracking"),
        ],
        [
            field("vehicle_ref", "Vehicle / stock reference", True),
            field("branch", "Showroom / workshop", True),
            field("budget", "Budget range"),
            field("service", "Service required"),
        ],
        ["Live dealer stock", "Sales CRM", "Workshop and test-drive calendar"],
        [
            "Capture vehicle and budget",
            "Check current stock",
            "Arrange visit or service",
            "Assign salesperson / technician",
            "Record visit and sales outcome",
        ],
        ["Stock sold", "Trade-in valuation", "Finance approval", "Parts unavailable"],
    ),
    playbook(
        "salon",
        "Salon reception",
        "Appointments and bridal consultations without interrupting staff.",
        [
            task("treatment", "Salon appointment", "bookings"),
            task("bridal", "Bridal consultation", "bookings"),
            task("salon_followup", "Salon follow-up", "followups"),
        ],
        [
            field("treatment", "Treatment / service", True),
            field("branch", "Branch", True),
            field("stylist", "Preferred stylist"),
            field("duration", "Service duration"),
        ],
        ["Approved services and prices", "Stylist / room calendar", "Salon CRM"],
        [
            "Choose service",
            "Check stylist and resources",
            "Read back price and time",
            "Confirm appointment",
            "Reminder and attendance",
        ],
        ["Stylist absence", "Late arrival", "Bridal package quote", "Suitability questions to specialist"],
    ),
    playbook(
        "clinic",
        "Medical appointments",
        "Confirmed appointments and resolved patient administration.",
        [
            task("consultation", "Doctor appointment", "bookings"),
            task("test", "Test / screening appointment", "bookings"),
            task("report", "Report readiness enquiry", "tracking"),
            task("clinical_callback", "Hospital staff callback", "followups"),
        ],
        [
            field("hospital", "Hospital / branch", True),
            field("specialty", "Specialty / service", True),
            field("doctor", "Doctor / team"),
            field("patient_ref", "Opaque patient reference"),
        ],
        ["Hospital appointment system", "Patient verification gateway", "Lab readiness API"],
        [
            "Find doctor and hospital",
            "Check current slots",
            "Hospital confirms booking",
            "Send permitted confirmation",
            "Remind and record attendance",
        ],
        [
            "Doctor cancellation",
            "Waiting list",
            "Caregiver authorization",
            "Clinical and urgent concerns to hospital staff",
        ],
    ),
    playbook(
        "commerce",
        "E-commerce orders",
        "Accurate orders, confirmed COD and resolved returns.",
        [
            task("product_order", "Product order", "orders"),
            task("cod", "COD confirmation", "orders"),
            task("order_tracking", "Order tracking", "tracking"),
            task("return", "Return request", "followups"),
        ],
        [
            field("sku", "SKU / basket reference", True),
            field("variant", "Variant / size / colour"),
            field("quantity", "Quantity"),
            field("fulfilment", "Fulfilment", True, ["Delivery", "Pickup"]),
            field("zone", "Delivery zone"),
            field("total", "Verified total (LKR)"),
        ],
        ["Live inventory and pricing", "Order management", "Delivery and returns system"],
        [
            "Check stock and variant",
            "Verify contact / address in CRM",
            "Read back complete total",
            "Order system accepts",
            "Track delivery and returns",
        ],
        ["Out of stock", "COD refusal", "Address correction", "Refund requires authorized staff"],
    ),
    playbook(
        "courier",
        "Courier & delivery",
        "Resolved parcel enquiries and accepted pickup requests.",
        [
            task("parcel", "Track parcel", "tracking"),
            task("pickup", "Pickup booking", "bookings"),
            task("delivery_change", "Delivery change request", "tracking"),
            task("parcel_issue", "Missing / damaged parcel", "followups"),
        ],
        [
            field("shipment", "Shipment / pickup reference", True),
            field("zone", "Service zone", True),
            field("carrier_status", "Latest carrier status"),
            field("carrier_time", "Carrier update timestamp"),
        ],
        ["Timestamped shipment tracking", "Recipient verification", "Dispatch and exception tickets"],
        [
            "Verify recipient",
            "Retrieve latest carrier scan",
            "Explain verified status",
            "Arrange accepted change",
            "Resolve or assign exception",
        ],
        ["Delayed delivery", "Recipient unavailable", "Lost parcel", "Damage claim"],
    ),
    playbook(
        "hotel",
        "Hotel reservations",
        "Confirmed stays and owned guest requests.",
        [
            task("stay", "Room reservation", "bookings"),
            task("extras", "Guest service request", "orders"),
            task("hotel_callback", "Reservation follow-up", "followups"),
        ],
        [
            field("property", "Property", True),
            field("room", "Room type", True),
            field("guests", "Guests"),
            field("rate_plan", "Verified rate plan"),
            field("extras", "Requested extras"),
        ],
        ["PMS room inventory", "Rate and cancellation rules", "Guest service desk"],
        [
            "Capture dates and guests",
            "Check rooms and full rate",
            "Confirm terms with caller",
            "PMS confirms stay",
            "Pre-arrival and guest follow-up",
        ],
        ["No availability", "Discount request", "Late check-in", "Modification / cancellation charges"],
    ),
    playbook(
        "property",
        "Property viewings",
        "Qualified prospects and completed site visits.",
        [
            task("property_lead", "Property lead", "leads"),
            task("viewing", "Property viewing", "bookings"),
            task("offer", "Offer follow-up", "followups"),
        ],
        [
            field("listing", "Listing reference", True),
            field("area", "Preferred area", True),
            field("budget", "Budget range"),
            field("purpose", "Requirement", False, ["Buy", "Rent", "Commercial"]),
        ],
        ["Verified property listings", "Sales CRM", "Viewing calendar"],
        [
            "Capture property requirements",
            "Match verified listings",
            "Arrange viewing",
            "Salesperson follows up",
            "Record viewing / sale evidence",
        ],
        [
            "Listing unavailable",
            "Viewing reschedule",
            "Legal document questions",
            "Offer requires seller approval",
        ],
    ),
    playbook(
        "repair",
        "Repairs & technicians",
        "Assigned visits, completed jobs and clear repair updates.",
        [
            task("technician", "Technician visit", "bookings"),
            task("job", "Repair job", "jobs"),
            task("job_tracking", "Repair status enquiry", "tracking"),
            task("warranty", "Warranty follow-up", "followups"),
        ],
        [
            field("equipment", "Equipment / job reference", True),
            field("area", "Service area", True),
            field("skill", "Required skill"),
            field("parts", "Parts status"),
        ],
        ["Technician dispatch calendar", "Job and warranty system", "Parts inventory"],
        [
            "Capture reported issue",
            "Check coverage and skill",
            "Dispatch accepts visit",
            "Update job and parts status",
            "Record completion and follow-up",
        ],
        ["Safety concern to staff", "No technician available", "Parts delay", "Repeat fault"],
    ),
    playbook(
        "restaurant",
        "Restaurant orders & tables",
        "Accepted orders, reserved tables and qualified catering enquiries.",
        [
            task("food_order", "Food order", "orders"),
            task("table", "Table reservation", "bookings"),
            task("food_tracking", "Order progress", "tracking"),
            task("catering", "Catering enquiry", "leads"),
        ],
        [
            field("branch", "Restaurant / branch", True),
            field("basket", "Menu basket / table reference", True),
            field("quantity", "Quantity / party size"),
            field("fulfilment", "Fulfilment", True, ["Delivery", "Pickup", "Dine in", "Catering"]),
            field("total", "Verified total (LKR)"),
        ],
        ["Live POS menu and totals", "Kitchen acceptance / dispatch", "Table calendar"],
        [
            "Check menu and availability",
            "Confirm quantities and modifiers",
            "Read back total and timing",
            "Kitchen / host accepts",
            "Track fulfilment and feedback",
        ],
        ["Unavailable item", "Late delivery", "Allergy questions to staff", "Large party / catering quote"],
    ),
]
BY_ID = {p["id"]: p for p in PLAYBOOKS}


def enabled_modules(config):
    configured = config.get("service_modules")
    if configured is not None:
        return configured
    if config.get("business_focus") == "healthcare":
        return ["clinic"]
    text = (config.get("name", "") + " " + config.get("subtitle", "")).lower()
    for key, words in [
        ("education", ["nsbm", "college", "university", "tuition"]),
        ("hotel", ["hotel", "villa", "jetwing"]),
        ("salon", ["salon", "naturals"]),
        ("courier", ["courier", "logistic"]),
        ("restaurant", ["restaurant", "takeaway"]),
        ("repair", ["repair", "technician"]),
        ("property", ["real estate", "property"]),
        ("commerce", ["e-commerce", "online store"]),
        ("vehicle", ["vehicle dealer", "garage"]),
    ]:
        if any(word in text for word in words):
            return [key]
    return []
