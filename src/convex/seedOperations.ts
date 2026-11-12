import type { SeedDocument } from "./seedDocs";

const DRAFT = "DRAFT | PENDING MANAGEMENT APPROVAL";

export const seedOperations: SeedDocument[] = [
  {
    title: "Event Concept Development SOP",
    ref: "TGC-OPS-001",
    category: "operations",
    subcategory: "Event initiation",
    description:
      "Proposed procedure for turning an event idea into a reviewed concept note.",
    owner: "Programme Lead",
    department: "Programme",
    status: "draft",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["SOP", "concept note", "event initiation", "programme"],
    relatedRefs: ["TGC-OPS-002", "TGC-TPL-002"],
    requiresAck: false,
    content: `# Event Concept Development SOP

> ${DRAFT}

## Purpose

To ensure every event begins with a clear, documented rationale before resources are committed.

## Scope

All new events, new editions of recurring platforms and partnership-led experiences.

## Responsible

Programme Lead, with the project sponsor and the Director of Operations & Event Production.

## Procedure

1. Record the originating request: who raised the idea, why now and what success would look like.
2. Draft the concept note using the approved template: purpose, audience, programme outline, format, partners, indicative resources, risks and proposed dates.
3. Identify whether the model is commercial, sponsored, grant-supported, partnership-based or public-interest.
4. Review the concept with the Director of Operations and the Founder & CEO for a decision to proceed, revise or decline.
5. If approved, create the project record and documentation space in the Knowledge Hub.
6. Record the decision in the project file, including any conditions.

## Outputs

An approved or declined concept note, a project record, and a named project lead.

## Related

Event Planning and Production SOP; Event Risk Register template; Project Budget template.`,
  },
  {
    title: "Event Planning and Production SOP",
    ref: "TGC-OPS-002",
    category: "operations",
    subcategory: "Event delivery",
    description:
      "Proposed procedure covering planning, production, run of show and event-day operations.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["SOP", "production", "run of show", "operations", "event day"],
    relatedRefs: ["TGC-OPS-001", "TGC-OPS-009"],
    requiresAck: true,
    content: `# Event Planning and Production SOP

> ${DRAFT}

## Purpose

To provide a repeatable delivery sequence for events while allowing each project's scale and format to shape the detail.

## Planning sequence

1. Confirm scope, date, venue and budget parameters in writing.
2. Build the work plan and responsibility matrix. Every deliverable has one named owner.
3. Develop the programme and confirm speakers or facilitators in writing.
4. Prepare the production plan, run of show, technical requirements and venue layout.
5. Confirm suppliers through the procurement procedure, with documented quotations and approvals.
6. Prepare health and safety arrangements, emergency contacts and incident reporting routes.
7. Prepare the communications plan, registration process and accreditation lists.
8. Brief all personnel: staff, collaborators, volunteers and suppliers.

## Event day

- Hold a briefing before doors open; confirm roles, timings and escalation routes.
- Run the event against the run of show, recording changes as they happen.
- Log incidents, hazards and safeguarding concerns immediately.
- Do not allow unauthorised photography, recording or public statements.

## After the event

Hand over to close-out within five working days: final run of show, attendance information, incident log, supplier records and asset inventory.

## Outputs

An approved production plan, a run of show, a briefing record and a complete event file.

## Related

Event Close-Out and Reporting SOP; Health and Safety Policy; Procurement and Supplier Management SOP.`,
  },
  {
    title: "Partnership Development SOP",
    ref: "TGC-OPS-003",
    category: "operations",
    subcategory: "Partnerships",
    description:
      "Proposed procedure for identifying, assessing and formalising institutional partnerships.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "internal",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-04-01",
    tags: ["SOP", "partnerships", "due diligence", "MoU"],
    relatedRefs: ["TGC-OPS-004", "TGC-TPL-005"],
    requiresAck: false,
    content: `# Partnership Development SOP

> ${DRAFT}

## Purpose

To ensure partnerships are pursued deliberately, documented clearly and managed consistently.

## Procedure

1. Record the opportunity: institution, contact, strategic fit, proposed contribution and expected benefit.
2. Assess alignment with the organisation's positioning, values and capacity to deliver.
3. Prepare a partnership brief or proposal using approved institutional information only.
4. Confirm roles, obligations, branding, data handling, intellectual property and termination terms in writing.
5. Escalate anything requiring legal interpretation or unusual commitments for management review.
6. Record the agreed partnership in the contracts register with an owner, start and review dates.
7. File correspondence and final agreements against the partnership record.

## Principles

Do not describe a partner as confirmed before a written agreement exists. Do not use partner logos or testimonials without documented permission.

## Outputs

A partnership record, a signed or draft agreement, a named relationship owner and a review date.

## Related

Sponsorship and Resource Mobilisation SOP; Confidentiality Policy; Intellectual Property Policy.`,
  },
  {
    title: "Sponsorship and Resource Mobilisation SOP",
    ref: "TGC-OPS-004",
    category: "operations",
    subcategory: "Partnerships",
    description:
      "Proposed procedure for sponsorship proposals, commitments and reporting.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-04-01",
    tags: ["SOP", "sponsorship", "funding", "proposal", "reporting"],
    relatedRefs: ["TGC-OPS-003", "TGC-TPL-006"],
    requiresAck: false,
    content: `# Sponsorship and Resource Mobilisation SOP

> ${DRAFT}

## Purpose

To document how sponsorship and funding opportunities are pursued, recorded and reported.

## Procedure

1. Register the opportunity or sponsor prospect with the owner, value range and decision date.
2. Prepare the proposal using the approved sponsorship template and verified institutional information.
3. Define the deliverable set: visibility, programme contribution, audience access, reporting and acknowledgement.
4. Record all commitments in the contracts register; do not treat verbal commitments as secured.
5. Confirm invoicing and payment terms with Finance & Administration before commitments are made.
6. Track delivery against commitments during the project.
7. Prepare the sponsor or donor report after delivery, supported by approved records.

## Prohibited practice

Do not invent audience figures, past sponsorship, delivery history or partner relationships. Do not offer exclusive or long-term rights without management approval.

## Outputs

Opportunity record, proposal, agreement, delivery tracker and final report.

## Related

Partnership Development SOP; Financial Documentation SOP; Media and Communications Policy.`,
  },
  {
    title: "Collaborator Engagement SOP",
    ref: "TGC-OPS-005",
    category: "operations",
    subcategory: "People",
    description:
      "Proposed procedure for engaging project-based collaborators in writing.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 7,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["SOP", "collaborators", "engagement letter", "onboarding"],
    relatedRefs: ["TGC-POL-001", "TGC-TPL-007"],
    requiresAck: true,
    content: `# Collaborator Engagement SOP

> ${DRAFT}

## Purpose

To ensure every project-based engagement is clearly scoped, agreed in writing and supported with the right access.

## Procedure

1. Confirm the requirement and the budget authority for the engagement.
2. Prepare the role description or terms of reference.
3. Issue an engagement letter covering scope, dates, deliverables, fees, payment terms and reporting arrangements.
4. Confirm the collaborator has received the Rules of Engagement and required policy acknowledgements.
5. Obtain signatures before work begins. An internal approval is not a substitute for a signed engagement.
6. Create the engagement record in the People & Engagement register with start and end dates.
7. Grant only the access required for the engagement, with an expiry date.
8. At the end of the engagement, record handover, close the record and revoke access.

## Outputs

Signed engagement letter, engagement record, acknowledgement record and access grant.

## Related

Rules of Engagement; Volunteer Management SOP; Digital Systems and Access Guide.`,
  },
  {
    title: "Volunteer Management SOP",
    ref: "TGC-OPS-006",
    category: "operations",
    subcategory: "People",
    description:
      "Proposed procedure for recruiting, briefing, deploying and closing out volunteers per event.",
    owner: "Event Manager",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 5,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["SOP", "volunteers", "briefing", "safeguarding", "event"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-007", "TGC-TPL-008"],
    requiresAck: true,
    content: `# Volunteer Management SOP

> ${DRAFT}

## Purpose

To provide a safe, clear and consistent volunteer experience while protecting guests, partners and the organisation.

## Procedure

1. Define volunteer roles from the event plan, including shifts, reporting lines and physical requirements.
2. Record each volunteer's details with their consent, using the minimum information needed.
3. Issue the volunteer briefing covering purpose, schedule, conduct, safeguarding, confidentiality, data handling and emergency arrangements.
4. Confirm the assignment in writing, including the event, role, reporting lead and dates.
5. Provide only event-specific access to systems and documents.
6. Brief on site before duties begin; record attendance.
7. Supervise, support and capture feedback during the event.
8. Close out the assignment: return of materials, feedback, and removal of access.

## Safeguarding

Volunteers must not be alone and out of sight with a child or vulnerable adult, or exchange private contact details with them. Concerns go immediately to the designated lead.

## Outputs

Assignment record, signed briefing acknowledgement, attendance record and access removal confirmation.

## Related

Safeguarding Policy; Volunteer Briefing template; Health and Safety Policy.`,
  },
  {
    title: "Procurement and Supplier Management SOP",
    ref: "TGC-OPS-007",
    category: "operations",
    subcategory: "Finance and procurement",
    description:
      "Proposed procedure for quotations, supplier selection, approvals and supplier records.",
    owner: "Finance and Administration",
    department: "Finance & Administration",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-04-01",
    tags: ["SOP", "procurement", "suppliers", "quotations", "approval"],
    relatedRefs: ["TGC-OPS-008", "TGC-POL-009"],
    requiresAck: false,
    content: `# Procurement and Supplier Management SOP

> ${DRAFT}

## Purpose

To ensure supplier commitments are documented, comparable and approved before expenditure is made.

## Procedure

1. Define the requirement and the evaluation criteria before approaching suppliers.
2. Obtain written quotations from an appropriate number of suppliers for the value and risk involved.
3. Record the comparison, including scope, exclusions, delivery dates, payment terms and taxes.
4. Declare any personal or financial interest in a supplier.
5. Obtain approval from the authorised budget holder before committing.
6. Issue a written confirmation or purchase order referencing the approved quotation.
7. File the quotation, approval, purchase order and final invoice against the project.
8. Record supplier performance and any disputes.

## Supplier records

Each supplier record should include the counterparty, service, owner, contract or quotation reference, payment status and any compliance documentation required.

## Outputs

Approved quotation, purchase order, supplier record and invoice trail.

## Related

Financial Documentation SOP; Conflict of Interest Policy; Contracts register.`,
  },
  {
    title: "Financial Documentation SOP",
    ref: "TGC-OPS-008",
    category: "operations",
    subcategory: "Finance and procurement",
    description:
      "Proposed procedure for budgets, approvals, expense claims and financial record-keeping.",
    owner: "Finance and Administration",
    department: "Finance & Administration",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-04-01",
    tags: ["SOP", "budget", "expenses", "invoices", "finance"],
    relatedRefs: ["TGC-OPS-007", "TGC-POL-014"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Financial Documentation SOP

> ${DRAFT}

## Purpose

To preserve an accurate documentary record of approved budgets, commitments, expenditure and financial reporting. This is not an accounting system.

## Budget states

Budgets are recorded as **proposed**, **approved**, **committed** or **actual**. A proposed budget is not a spending authority. Commitment follows documented approval.

## Procedure

1. Prepare the budget against the project or financial year with clear categories.
2. Record the version, preparer and approver; do not overwrite an approved budget.
3. Obtain written approval before commitment.
4. File quotations, purchase orders, invoices and payment confirmations against the project.
5. Expense claims require prior approval, receipts and the correct project code.
6. Reconcile records before close-out and record any unresolved items.
7. Prepare financial reports only from approved records.

## Data handling

Financial records are restricted. They must not be shared outside authorised personnel. Personal bank details must never be stored in ordinary document folders.

## Outputs

Approved budget, commitment record, invoice register and close-out reconciliation.

## Related

Procurement and Supplier Management SOP; Records Retention and Disposal Schedule.`,
  },
  {
    title: "Event Close-Out and Reporting SOP",
    ref: "TGC-OPS-009",
    category: "operations",
    subcategory: "Event delivery",
    description:
      "Proposed procedure for post-event reporting, financial close-out and institutional memory capture.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 10,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["SOP", "close-out", "event report", "lessons learned", "archive"],
    relatedRefs: ["TGC-OPS-002", "TGC-GOV-005"],
    requiresAck: true,
    content: `# Event Close-Out and Reporting SOP

> ${DRAFT}

## Purpose

To ensure an event is not treated as finished until its record, learning and obligations are complete.

## Procedure

1. Hold a close-out session with the project lead and key contributors within ten working days.
2. Compile the event report: outputs, attendance basis, programme delivery, partner contributions and issues.
3. Reconcile the budget and financial documentation; record outstanding payments or obligations.
4. Capture lessons learned with specific recommendations for future editions.
5. Collect partner and participant feedback where consent permits.
6. Lodge final creative assets, approved photography and media coverage.
7. Record key contacts and relationship notes for the institution.
8. Complete the project archive checklist and mark the archive complete.
9. File outstanding obligations with an owner and due date.

## Archive checklist

Concept and planning · partnerships · finance · production · communications · post-event reporting · lessons learned · final assets · outstanding obligations.

## Outputs

Event report, financial close-out, lessons learned, asset register and completed archive checklist.

## Related

Event Planning and Production SOP; Institutional Handover SOP.`,
  },
  {
    title: "Institutional Handover SOP",
    ref: "TGC-OPS-010",
    category: "operations",
    subcategory: "Knowledge and continuity",
    description:
      "Proposed procedure for documenting handovers when a role or engagement ends.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Administrative records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-05-01",
    tags: ["SOP", "handover", "continuity", "exit", "knowledge"],
    relatedRefs: ["TGC-GOV-005", "TGC-OPS-009"],
    requiresAck: true,
    content: `# Institutional Handover SOP

> ${DRAFT}

## Purpose

To prevent institutional knowledge, relationships and obligations leaving with an individual.

## When this applies

End of a project engagement, change of role, extended absence or departure from the organisation.

## Handover contents

- Current projects and their exact status.
- Decisions taken and the reasoning behind them.
- Key contacts and the state of each relationship.
- Outstanding obligations, deadlines and risks.
- Location of documents and any items held outside the Knowledge Hub.
- Access to be transferred or revoked.
- Recommendations for the incoming person.

## Procedure

1. The departing person prepares a handover report using the approved template.
2. The receiving person or lead reviews it with them.
3. Any document held only in personal storage is lodged in the Knowledge Hub.
4. Access is transferred or revoked on the agreed date.
5. The handover is acknowledged in the People & Engagement register.

## Outputs

Signed handover report, updated project files and confirmed access changes.

## Related

Institutional Knowledge Management Framework; Digital Systems and Access Guide.`,
  },
];
