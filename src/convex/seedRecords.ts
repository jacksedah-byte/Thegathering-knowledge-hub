import type { SeedDocument } from "./seedDocs";

const DRAFT = "DRAFT | PENDING MANAGEMENT APPROVAL";

/**
 * Operational registers and resource records. Any record with an invented
 * counterparty, figure or outcome is marked `demo: true` and is displayed with
 * a DEMONSTRATION DATA label throughout the platform.
 */
export const seedRecords: SeedDocument[] = [
  // ---------------------------------------------------------------- contracts
  {
    title: "Venue Agreement — Demonstration Record",
    ref: "TGC-CON-001",
    category: "contracts",
    subcategory: "Venue agreement",
    description:
      "Sample venue agreement used to demonstrate the contract register, expiry alerts and signature tracking. No real counterparty.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    projectSlug: "fuckup-nights-nairobi",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Legal records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "DOCX",
    tags: ["venue", "contract", "demonstration"],
    relatedRefs: ["TGC-CON-002"],
    requiresAck: false,
    demo: true,
    content: `# Venue Agreement — Demonstration Record

> **DEMONSTRATION DATA.** This is a sample record for the contract register. It is not a real agreement, does not represent a real venue and must be replaced before the register is used operationally.

## Purpose of the record

Demonstrates how venue agreements are documented: counterparty, event, dates, obligations, signature status and supporting documents.

## Recorded terms (sample)

- Venue access for a one-day event, including set-up and strike periods.
- Capacity, technical provision and accessibility arrangements to be confirmed in the final agreement.
- Payment schedule to be recorded by Finance & Administration once approved.
- Insurance and safety obligations to be attached as annexes.

## Status

Draft — not executed. The register must never mark an agreement as executed without a signed copy on file.`,
  },
  {
    title: "Client Service Agreement — Demonstration Record",
    ref: "TGC-CON-002",
    category: "contracts",
    subcategory: "Client agreement",
    description:
      "Sample client service agreement demonstrating deliverables, payment obligations and signature status.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    projectSlug: "africa-childcare-forum-2026",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Legal records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "DOCX",
    tags: ["client", "contract", "demonstration", "deliverables"],
    relatedRefs: ["TGC-CON-001"],
    requiresAck: false,
    demo: true,
    content: `# Client Service Agreement — Demonstration Record

> **DEMONSTRATION DATA.** Sample only. Not a real client, fee or commitment.

## Scope structure

- Event operations and communications support as described in the scope annex.
- Deliverables schedule with dates and acceptance criteria.
- Fees, invoicing and payment terms to be recorded in the final agreement.
- Confidentiality, data processing and intellectual property clauses.
- Change control and termination arrangements.

## Signature status

Awaiting signature. No work should begin before the agreement is executed, unless a written letter of intent authorises limited preparatory work.

## Supporting documents

Scope annex, fee schedule, insurance evidence and approved supplier lists to be attached when the real agreement is executed.`,
  },
  {
    title: "Institutional Partnership MoU — Demonstration Record",
    ref: "TGC-CON-003",
    category: "contracts",
    subcategory: "Memorandum of Understanding",
    description:
      "Sample memorandum of understanding demonstrating partnership documentation and renewal tracking.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "DOCX",
    tags: ["MoU", "partnership", "demonstration"],
    relatedRefs: ["TGC-OPS-003"],
    requiresAck: false,
    demo: true,
    content: `# Institutional Partnership MoU — Demonstration Record

> **DEMONSTRATION DATA.** No partnership exists by virtue of this sample record.

## Structure

- Purpose and shared objectives.
- Each party's contribution and responsibilities.
- Branding, publicity and approval of joint communications.
- Data handling and confidentiality.
- Intellectual property and materials ownership.
- Duration, review points and termination.

## Status

Draft — not executed. A partnership should not be described publicly until a written agreement is in place.`,
  },
  {
    title: "Speaker Release Form — Demonstration Record",
    ref: "TGC-CON-004",
    category: "contracts",
    subcategory: "Consent and release",
    description:
      "Sample speaker release demonstrating consent tracking for recording and publication.",
    owner: "Programme Lead",
    department: "Programme",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Legal records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["speaker", "release", "consent", "demonstration"],
    requiresAck: false,
    demo: true,
    content: `# Speaker Release Form — Demonstration Record

> **DEMONSTRATION DATA.** Sample form. Not a signed release.

## Recorded consents

- Recording of the session for archival purposes: to be confirmed.
- Publication of the recording: to be confirmed.
- Use of name, biography and likeness in event communications: to be confirmed.
- Use of clips in future promotional material: to be confirmed.

## Notes

Consent for one recording does not automatically extend to future campaigns. The signed release must be uploaded as a supporting document and linked to the session record.`,
  },

  // ------------------------------------------------------------------ finance
  {
    title: "Financial Records Register — Structure and Guidance",
    ref: "TGC-FIN-001",
    category: "finance",
    subcategory: "Financial records",
    description:
      "How financial documentation is recorded and approved. Contains no financial figures.",
    owner: "Finance and Administration",
    department: "Finance & Administration",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["finance", "budget", "register", "approval"],
    relatedRefs: ["TGC-OPS-008", "TGC-POL-014"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Financial Records Register — Structure and Guidance

> ${DRAFT}

## Purpose

This record explains how financial documents are captured. It is deliberately free of financial figures; approved budgets and actuals must be supported by their own records.

## Record fields

Reference · project or event · financial year · document date · counterparty · amount and currency (where applicable) · funding source · budget category · payment status · supporting documentation · responsible officer · approval status.

## Budget states

- **Proposed** — draft for review; no spending authority.
- **Approved** — authorised by the relevant budget holder.
- **Committed** — a documented obligation exists.
- **Actual** — expenditure evidenced by invoice or payment confirmation.

## Filing rules

Every financial document is filed against a project and a financial year. Restricted access applies. Supporting documents (quotation, approval, invoice, receipt) are kept together. Approved records are not overwritten.

## What this is not

This is not an accounting ledger. Balances, tax filings and bank reconciliation remain outside the Knowledge Hub unless a separate finance module is commissioned.`,
  },
  {
    title: "Grant Documentation Checklist",
    ref: "TGC-FIN-002",
    category: "finance",
    subcategory: "Funding and grants",
    description:
      "Proposed checklist for documenting grant applications, agreements and utilisation reporting.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["grant", "funding", "checklist", "reporting"],
    relatedRefs: ["TGC-PAR-001", "TGC-OPS-004"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Grant Documentation Checklist

> ${DRAFT}

## Application stage

- Funding opportunity record with criteria, amount range and deadline.
- Eligibility assessment and documented decision to apply.
- Approved institutional information pack used in the application.
- Required attachments, signed where necessary.
- Submission confirmation.

## Agreement stage

- Executed grant agreement on file.
- Reporting calendar and named responsible person.
- Budget accepted and entered as an approved budget record.
- Any procurement restrictions noted.

## Delivery stage

- Evidence of expenditure and supporting documents.
- Progress reports and approvals.
- Records of any variation requested or approved.

## Close-out stage

- Final narrative and financial report.
- Evidence of deliverables.
- Lessons learned and funder feedback.

## Prohibited practice

Do not record a grant as awarded before written confirmation. Do not publish funding claims that are not supported by an executed agreement.`,
  },
  {
    title: "Expense Approval Reference",
    ref: "TGC-FIN-003",
    category: "finance",
    subcategory: "Financial records",
    description:
      "Proposed reference for advance approval, receipts and reimbursement documentation.",
    owner: "Finance and Administration",
    department: "Finance & Administration",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["expenses", "reimbursement", "receipts", "approval"],
    relatedRefs: ["TGC-OPS-008"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Expense Approval Reference

> ${DRAFT}

## Principle

Expenses are reimbursed only when approved in advance and supported by receipts, as set out in the Rules of Engagement.

## Process

1. Confirm the expense is necessary and within the approved project budget.
2. Obtain advance written approval from the budget holder.
3. Incur the expense and retain an itemised receipt.
4. Submit the expense claim with project code, purpose, date and receipt.
5. Finance checks the claim against the approval and budget.
6. Approval and payment are recorded; the claim is filed against the project.

## Exceptions

Expenses incurred without prior approval may be declined. Urgent expenses should be approved retrospectively only where there is a documented operational reason and management authorisation.

## Records

Claims, approvals and receipts are retained with the project's financial records. Personal bank details are held only in the approved payment system, not in document folders.`,
  },

  // ------------------------------------------------------------------- events
  {
    title: "Fuckup Nights Nairobi — Concept Note (Working Draft)",
    ref: "TGC-EVT-001",
    category: "events",
    subcategory: "Concept and planning",
    description:
      "Working concept note for the platform. Demonstration content pending confirmation by the programme team.",
    owner: "Programme Lead",
    department: "Programme",
    projectSlug: "fuckup-nights-nairobi",
    status: "draft",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "0.3",
    fileFormat: "PDF",
    tags: ["Fuckup Nights", "concept note", "programme", "Nairobi"],
    relatedRefs: ["TGC-OPS-001", "TGC-EVT-002"],
    requiresAck: false,
    demo: true,
    content: `# Fuckup Nights Nairobi — Concept Note

> **DEMONSTRATION DATA.** Working draft for the archive structure. Not an approved programme or confirmed event.

## Concept

A candid conversation platform where speakers share professional failure, what they learned and how they recovered. The format prioritises honesty over polish and creates room for practical lessons.

## Audience

Entrepreneurs, early-career professionals, creatives and students in Nairobi, with an emphasis on practical relevance rather than status.

## Programme shape

- Three to four short speaker stories.
- Moderated reflection on common themes.
- Structured audience exchange.
- Curated networking.

## Delivery considerations

Venue capacity and accessibility, recording consent, speaker preparation, audience data handling and a clear conduct briefing for everyone involved.

## Next steps

Confirm the edition, programme lead, date and budget authority before supplier commitments are made.`,
  },
  {
    title: "TEDx Countdown — Production Planning Notes",
    ref: "TGC-EVT-002",
    category: "events",
    subcategory: "Production and operations",
    description:
      "Working production notes demonstrating the production documentation structure for an independently organised convening.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    projectSlug: "tedx-countdown",
    status: "under_review",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "0.2",
    fileFormat: "PDF",
    tags: ["TEDx Countdown", "production", "climate", "run of show"],
    relatedRefs: ["TGC-OPS-002", "TGC-EVT-001"],
    requiresAck: false,
    demo: true,
    content: `# TEDx Countdown — Production Planning Notes

> **DEMONSTRATION DATA.** Working planning notes, not an approved production plan or a confirmed licence event.

## Production structure

1. Programme and speaker running order.
2. Technical requirements: audio, projection, recording and livestream.
3. Stage and venue layout, including accessibility routes.
4. Crew and volunteer deployment with reporting lines.
5. Supplier schedule and load-in / load-out windows.
6. Emergency arrangements and escalation contacts.

## Editorial considerations

TEDx and Countdown brand rules apply to naming, assets and session formats. Approval for any public communication sits with the licence holder and the Communications Lead.

## Risks recorded

Speaker readiness, recording consent, venue capacity, technical failure and climate-related travel disruption.

## Status

Under review. Production plans require sign-off before supplier commitments.`,
  },
  {
    title: "Gathering Summit — Concept Note (Working Draft)",
    ref: "TGC-EVT-003",
    category: "events",
    subcategory: "Concept and planning",
    description:
      "Early concept for the organisation's proposed flagship intellectual and professional convening.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    projectSlug: "gathering-summit",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Project records",
    retentionYears: 10,
    version: "0.2",
    fileFormat: "PDF",
    tags: ["Gathering Summit", "flagship", "concept", "convening"],
    relatedRefs: ["TGC-GOV-001", "TGC-OPS-001"],
    requiresAck: false,
    demo: true,
    content: `# Gathering Summit — Concept Note

> **DEMONSTRATION DATA.** Early concept only. No date, venue, partner or budget has been approved.

## Proposition

A flagship convening that brings together practitioners, institutions and emerging voices around the systems that shape how people gather, work and learn.

## Design questions

- Which audience and theme would make the convening distinctive rather than generic?
- How does the format create exchange rather than a sequence of presentations?
- What partnership model supports the ambition without creating unsustainable dependency?
- What does a credible first edition look like at the organisation's current scale?

## Possible structure

Curated plenary sessions, working studios, structured networking and a published output. The output matters: a summit should leave a record, not only a memory.

## Decision required

Whether to proceed to a full proposal, who leads it, and what resource envelope is authorised for development.`,
  },
  {
    title: "Generation Mental Health Conference — Close-Out Notes",
    ref: "TGC-EVT-004",
    category: "events",
    subcategory: "Post-event documentation",
    description:
      "Demonstration close-out record showing how event learning, relationships and assets are preserved.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    projectSlug: "generation-mental-health-conference",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Project records",
    retentionYears: 10,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["mental health", "close-out", "lessons learned", "Global South"],
    relatedRefs: ["TGC-OPS-009", "TGC-EVT-005"],
    requiresAck: false,
    demo: true,
    content: `# Generation Mental Health Conference — Close-Out Notes

> **DEMONSTRATION DATA.** Illustrative close-out record. Specific outcomes, figures and partner statements have not been confirmed and must not be used externally.

## Purpose of this record

Demonstrates the shape of a close-out: what should be captured so that the experience is not lost when the delivery team disperses.

## Sections to complete with verified information

- Final programme and delivery summary.
- Attendance and participation basis.
- Partner and contributor list, with permissions for public reference.
- Financial close-out reference (held in restricted finance records).
- Safeguarding and access arrangements, including what worked.
- Lessons learned and recommendations for future editions.
- Final assets: photography, recordings, approved presentations.
- Outstanding obligations and relationship owners.

## Known good practice

Mental health content requires careful framing, clear support information, informed consent for recordings and a safe route for participants to raise concerns.`,
  },
  {
    title: "Africa Childcare Forum 2026 — Operations Brief",
    ref: "TGC-EVT-005",
    category: "events",
    subcategory: "Production and operations",
    description:
      "Demonstration operations brief for a partner-led event supported by the organisation.",
    owner: "Event Manager",
    department: "Operations",
    projectSlug: "africa-childcare-forum-2026",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["Africa Childcare Forum", "partner-led", "operations", "communications"],
    relatedRefs: ["TGC-OPS-002", "TGC-CON-002"],
    requiresAck: false,
    demo: true,
    content: `# Africa Childcare Forum 2026 — Operations Brief

> **DEMONSTRATION DATA.** Illustrative brief. Not an approved scope, confirmed partner deliverable or event record.

## Delivery role

Support for event operations and communications within a partner-led programme. The partner holds the programme mandate; the organisation's scope should be defined in the agreement, not assumed.

## Operational focus

- Run of show and stage management liaison.
- Speaker and session coordination.
- Supplier and venue coordination.
- Registration and accreditation support.
- Communications schedule and media handling.
- Documentation and post-event reporting.

## Boundaries

Branding, programme content, public statements and partner references require approval from the partner and the Communications Lead.

## Close-out

Confirm deliverables against the agreement, file the final run of show, capture lessons and record outstanding obligations.`,
  },

  // ------------------------------------------------------------- partnerships
  {
    title: "Institutional Capability Statement",
    ref: "TGC-PAR-001",
    category: "partnerships",
    subcategory: "Institutional resources",
    description:
      "Reusable statement of organisational capability. Contains no unverified track record or figures.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    status: "draft",
    classification: "internal",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.3",
    fileFormat: "DOCX",
    tags: ["capability", "partnership", "funding", "credentials"],
    relatedRefs: ["TGC-GOV-002", "TGC-PAR-002"],
    requiresAck: false,
    demo: true,
    content: `# Institutional Capability Statement

> Working draft. Capacity statements must be reviewed before each external use.

## Who we are

The Gathering & Co. is an events, experiences and partnerships company that convenes people, ideas and institutions through designed experiences.

## What we bring

- Event conceptualisation and programme design.
- Production and event-day operations.
- Partnership development and stakeholder coordination.
- Communications and campaign delivery.
- Documentation and knowledge management.

## How we work

Through a flexible network of internal personnel, project-based collaborators, volunteers and suppliers, with written engagement arrangements and a documented operating model.

## Evidence of work

Evidence should be drawn from approved project records and only with public-reference permission. This statement does not itself establish a client list, funding history or delivery record.

## Customisation

Each proposal should add only verified, relevant material and remove anything the receiving institution does not need.`,
  },
  {
    title: "Funding Opportunity Register — Guidance",
    ref: "TGC-PAR-002",
    category: "partnerships",
    subcategory: "Funding",
    description:
      "How funding opportunities are recorded, assessed and closed, including lessons learned.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "confidential",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["funding", "grants", "funder", "opportunity", "register"],
    relatedRefs: ["TGC-FIN-002", "TGC-OPS-004"],
    requiresAck: false,
    content: `# Funding Opportunity Register — Guidance

> ${DRAFT}

## Record fields

Funder or institution · funding programme · opportunity description · eligibility criteria · funding amount or range · geographic scope · application deadline · required documentation · application status · responsible person · supporting documents · outcome · lessons learned.

## Assessment

Assess strategic fit, eligibility, effort versus likelihood, capacity to deliver, co-funding requirements and reporting burden. Record a clear decision to pursue or decline.

## Status values

Identified · assessing · preparing · submitted · shortlisted · awarded · unsuccessful · withdrawn.

## Integrity

Do not record an award before written confirmation. Do not use another organisation's track record or unapproved institutional information in an application.

## Learning

Every outcome, including unsuccessful applications, should record feedback and lessons so future applications are stronger.`,
  },
  {
    title: "Institutional Information Pack — Structure",
    ref: "TGC-PAR-003",
    category: "partnerships",
    subcategory: "Institutional resources",
    description:
      "Reusable pack of verified organisational information for applications and partnership conversations.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "draft",
    classification: "internal",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "0.2",
    fileFormat: "DOCX",
    tags: ["information pack", "proposal", "capability", "reusable"],
    relatedRefs: ["TGC-PAR-001", "TGC-GOV-002"],
    requiresAck: false,
    content: `# Institutional Information Pack — Structure

> Working draft. Only approved, verified content may be placed in the pack.

## Contents

1. Organisational overview.
2. Mission and positioning.
3. Capabilities.
4. Portfolio of experiences and platforms.
5. Relevant project references, with permission.
6. Partnership history, with permission.
7. Leadership and functional structure.
8. Operational and event management capability.
9. Digital infrastructure capabilities.
10. Monitoring, evaluation and learning approach.

## Maintenance

Each section has an owner and a verified source. When a fact changes, the pack is updated and the version recorded. Sections without verified content should say so rather than be filled with estimates.

## Use

The pack supports efficiency: proposals adapt verified material rather than reinventing it. It does not replace the need to tailor an application to the reader.`,
  },

  // ------------------------------------------------------------------- people
  {
    title: "Role Description — Event Manager",
    ref: "TGC-PPL-001",
    category: "people",
    subcategory: "Role description",
    description:
      "Reusable role description for event management engagements, with scope and reporting lines.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 5,
    version: "0.1",
    fileFormat: "DOCX",
    tags: ["role description", "event manager", "engagement"],
    relatedRefs: ["TGC-OPS-005", "TGC-TPL-007"],
    requiresAck: false,
    content: `# Role Description — Event Manager

> ${DRAFT}

## Purpose

To manage the operational delivery of an assigned event from planning through close-out.

## Reporting

Reports to the Director of Operations & Event Production or the named project director.

## Responsibilities

- Maintain the project work plan, run of show and responsibility matrix.
- Coordinate suppliers, venue and technical delivery within approved budgets.
- Manage volunteer and collaborator deployment on site.
- Ensure briefings, safety arrangements and escalation routes are in place.
- Record decisions, incidents and changes in the project file.
- Support close-out and the completion of the project archive.

## Requirements

Event delivery experience, strong coordination under pressure, sound judgement on safety and escalation, and disciplined documentation.

## Engagement terms

Scope, dates, fees, deliverables and payment terms are set out in the individual engagement letter. This description is not an offer of engagement.`,
  },
  {
    title: "Volunteer Briefing — Event Operations",
    ref: "TGC-PPL-002",
    category: "people",
    subcategory: "Volunteer documentation",
    description:
      "Draft volunteer briefing covering conduct, safeguarding, data handling and reporting lines.",
    owner: "Event Manager",
    department: "Operations",
    status: "submitted",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 5,
    version: "0.2",
    fileFormat: "PDF",
    tags: ["volunteer", "briefing", "safeguarding", "event"],
    relatedRefs: ["TGC-OPS-006", "TGC-POL-001"],
    requiresAck: true,
    content: `# Volunteer Briefing — Event Operations

> ${DRAFT}

## Welcome

Thank you for supporting this event. This briefing sets out what is expected and how to raise a concern. It should be read alongside the Rules of Engagement.

## Your assignment

Your event, role, reporting lead, shift times and check-in point will be confirmed in your assignment record. Volunteering is event-specific and unpaid unless a separate written arrangement states otherwise.

## Conduct

- Treat guests, colleagues, partners and suppliers with respect.
- Arrive on time and stay contactable through the agreed channel.
- Follow instructions from your reporting lead.
- Do not consume alcohol or other substances while on duty.

## Safeguarding

Do not be alone and out of sight with a child or vulnerable adult. Do not exchange private contact details with them. Report any concern immediately to the safeguarding lead.

## Data and confidentiality

Use guest and registration information only for your assigned task. Do not photograph lists, copy data to a personal device or discuss guests outside the team.

## Health and safety

Follow venue rules, know your nearest exit and assembly point, and report hazards or injuries immediately.

## Raising a concern

Speak to your reporting lead, or contact hello@thegatheringandco.online. Concerns raised in good faith will be handled fairly and confidentially.

## Acknowledgement

Please acknowledge this briefing before your shift. If anything is unclear, ask before the event rather than during it.`,
  },
  {
    title: "Engagement Records — Access and Retention Guidance",
    ref: "TGC-PPL-003",
    category: "people",
    subcategory: "Engagement management",
    description:
      "Restricted guidance on holding engagement records, access grants and end-of-engagement revocation.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Personnel records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["engagement", "access", "revocation", "personnel", "data"],
    relatedRefs: ["TGC-OPS-005", "TGC-GOV-006"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Engagement Records — Access and Retention Guidance

> ${DRAFT}

## Purpose

To ensure personal engagement information is handled lawfully and that access ends when the engagement does.

## Record contents

Name · engagement category · project or event · role · reporting person · dates · scope · deliverables · compensation (where applicable) · agreement status · required acknowledgements · access level · status.

## Access principles

- A volunteer receives event-specific operational access only.
- A collaborator receives access to the documents required by their scope.
- Financial, personnel and restricted records are not granted by default.
- External partners do not receive access to the internal repository.

## End of engagement

On the recorded end date: confirm handover, revoke system access, close the record and retain documents according to the retention schedule. Do not delete records while obligations or disputes remain.

## Sensitive information

Identity documents, bank details and health information should not be stored in general document folders. Store only what is necessary and restrict it to named administrators.`,
  },

  // -------------------------------------------------------------- communications
  {
    title: "Brand Identity Guidelines",
    ref: "TGC-COM-001",
    category: "communications",
    subcategory: "Brand",
    description:
      "Colour, typography, logo usage and document design standards for The Gathering & Co.",
    owner: "Communications and Marketing Lead",
    department: "Communications",
    status: "published",
    classification: "internal",
    retentionCategory: "Communications records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "PDF",
    tags: ["brand", "logo", "colour", "typography", "document design"],
    relatedRefs: ["TGC-COM-002"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Brand Identity Guidelines

## Colour palette

| Colour | Value | Application |
| --- | --- | --- |
| Navy | #1F3954 | Primary brand colour, navigation and document covers |
| Green | #33CC7A | Accents, highlights and selected emphasis |
| Deep navy | #112236 | Major headings and formal surfaces |
| Paper | #FAF5F0 | Document backgrounds and content surfaces |
| Ink | #1B1411 | Body text and secondary content |

Use the exact values from the supplied brand assets. Do not substitute a substantially different palette.

## Typography

- **Montserrat** — headings, titles, navigation, section labels, document covers.
- **Open Sans** — body text, descriptions, tables, document contents and metadata.

Avoid excessive bolding, inconsistent sizes and dense text.

## Logo application

The horizontal lockup is used in navigation, document headers, cover pages and external exports. The icon mark is used for compact identity, the login and administration portal, the favicon, watermarks and institutional document backgrounds.

Do not stretch, distort, recolour or recreate the logos with substitute icons. Select the variation that gives the best contrast.

## Document design

Official documents use a clean cover, the horizontal logo, a discreet icon watermark, a clear title, category and classification, consistent section headings, generous margins, page numbers, a reference number, version information, a footer and a confidentiality notice where applicable.

The benchmark is editorial restraint: spacious, readable and professionally branded — not decorative.

## Photography and consent

Photography and filming at events require appropriate consent and clear signage. Do not use an image of a person in a campaign they did not consent to.`,
  },
  {
    title: "Media and Photography Consent Guidance",
    ref: "TGC-COM-002",
    category: "communications",
    subcategory: "Media",
    description:
      "Working guidance for consent, signage, releases and use of event photography and recordings.",
    owner: "Communications and Marketing Lead",
    department: "Communications",
    status: "draft",
    classification: "internal",
    retentionCategory: "Communications records",
    retentionYears: 5,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["photography", "consent", "media", "recording", "privacy"],
    relatedRefs: ["TGC-POL-005", "TGC-POL-011"],
    requiresAck: false,
    content: `# Media and Photography Consent Guidance

> ${DRAFT}

## At the event

- Display clear notice where photography and filming take place.
- Provide a route for guests to opt out, and brief photographers on it.
- Do not photograph children or vulnerable adults without appropriate consent.
- Do not publish images that identify a person in a sensitive context.

## Releases

Recorded sessions and interviews require a speaker release covering recording, publication and future use. One consent does not cover every future campaign.

## Storage and use

Images are stored in the organisation's approved systems, with the event, photographer and consent status recorded. Credit requirements are noted with the asset.

## Removal requests

If a person asks for an image to be removed, acknowledge the request, remove the image from active use where appropriate, record the action and escalate anything unclear to the Communications Lead.`,
  },

  // ----------------------------------------------------------------------- IP
  {
    title: "Intellectual Property Register — Guidance",
    ref: "TGC-IP-001",
    category: "ip",
    subcategory: "IP register",
    description:
      "Restricted guidance on recording ownership, licensing and permission for creative assets.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    status: "draft",
    classification: "restricted",
    retentionCategory: "Intellectual property records",
    retentionYears: 10,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["intellectual property", "ownership", "licensing", "register"],
    relatedRefs: ["TGC-POL-010", "TGC-IP-002"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops"],
    content: `# Intellectual Property Register — Guidance

> ${DRAFT}

## Record fields

Asset name · creator · creation date · related project · ownership classification · copyright information · licence information · usage restrictions · publication status · permission records · source files · final approved files.

## Ownership classifications

Organisation-owned · client-owned · licensed · jointly developed.

## Practice

The ownership position is determined by the engagement letter or client agreement and recorded before work begins. Source files are preserved alongside approved finals. Permission records for portfolio use are kept with the asset.

## Caution

This register is an administrative record, not a legal determination. Where ownership is contested or unclear, seek professional advice and record the uncertainty rather than assuming a position.`,
  },
  {
    title: "Asset Ownership and Portfolio Use Guidance",
    ref: "TGC-IP-002",
    category: "ip",
    subcategory: "Creative assets",
    description:
      "Working guidance for crediting, permissions and portfolio use of event and creative work.",
    owner: "Communications and Marketing Lead",
    department: "Communications",
    status: "draft",
    classification: "internal",
    retentionCategory: "Intellectual property records",
    retentionYears: 10,
    version: "0.1",
    fileFormat: "PDF",
    tags: ["portfolio", "credit", "permission", "creative assets"],
    relatedRefs: ["TGC-IP-001", "TGC-POL-010"],
    requiresAck: false,
    content: `# Asset Ownership and Portfolio Use Guidance

> ${DRAFT}

## Portfolio use

Work may be shown in a portfolio only where it has been published, permission has been recorded and credit is appropriate. Client work may require explicit approval even after publication.

## Credit

Credit the creator and any partner as agreed. Do not remove watermarks or credits from third-party assets.

## Joint work

Where work is developed with a partner, the written arrangement should address ownership, credit and future use before publication.

## Asset hygiene

Keep the source file, the approved final and the permission record together. If a permission is time-limited, record the expiry and review before reuse.`,
  },

  // ------------------------------------------------------------------ templates
  {
    title: "Company Profile Template",
    ref: "TGC-TPL-001",
    category: "templates",
    subcategory: "Corporate and administration",
    description:
      "Editable company profile structure with official brand application and placeholders.",
    owner: "Communications and Marketing Lead",
    department: "Communications",
    status: "published",
    classification: "internal",
    retentionCategory: "Administrative records",
    retentionYears: 5,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "profile", "corporate"],
    relatedRefs: ["TGC-GOV-002"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Company Profile Template

> Template. Replace every placeholder. Do not include clients, figures or partnerships that are not supported by approved records.

## Cover

The Gathering & Co. horizontal logo · document title · classification · version · date.

## Sections

1. **Who we are** — [insert approved organisational description].
2. **What we do** — [capability areas relevant to the reader].
3. **Platforms and experience** — [verified platforms only].
4. **How we work** — engagement model and operating approach.
5. **Selected references** — [only with written permission].
6. **Contact** — hello@thegatheringandco.online.

## Production notes

Montserrat headings, Open Sans body, navy and paper palette, icon watermark at low opacity, page numbers and document reference in the footer. Requires management review before external use.`,
  },
  {
    title: "Event Concept Note Template",
    ref: "TGC-TPL-002",
    category: "templates",
    subcategory: "Events and projects",
    description:
      "Structured concept note with purpose, audience, programme, resources and risks.",
    owner: "Programme Lead",
    department: "Programme",
    status: "published",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "concept note", "event"],
    relatedRefs: ["TGC-OPS-001"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Event Concept Note Template

> Template. Complete in collaboration with the project sponsor.

**Event / edition:** [name]
**Proposed date:** [date or window]
**Prepared by:** [name]
**Status:** Draft for decision

## 1. Purpose and rationale
[Why this event, why now, what changes if it happens.]

## 2. Objectives
[Two to four measurable objectives.]

## 3. Audience
[Primary and secondary audiences, expected scale basis.]

## 4. Format and programme outline
[Shape of the experience, session types, duration.]

## 5. Partners and stakeholders
[Confirmed and prospective, clearly distinguished.]

## 6. Resources
[Indicative budget range, team, venue and supplier needs — no invented figures.]

## 7. Revenue and funding model
[Commercial, sponsored, grant-supported, partnership, public-interest.]

## 8. Risks and safeguards
[Key risks, including safeguarding and data protection.]

## 9. Decision requested
[Proceed to proposal / hold / decline.]`,
  },
  {
    title: "Event Proposal Template",
    ref: "TGC-TPL-003",
    category: "templates",
    subcategory: "Events and projects",
    description:
      "Full event proposal structure for internal approval or client presentation.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "proposal", "event"],
    relatedRefs: ["TGC-TPL-002"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Event Proposal Template

## Cover
Title · client or internal audience · date · version · classification · reference.

## 1. Understanding of the brief
[What the client or organisation needs, in their terms.]

## 2. Proposed experience
[Concept, programme, audience journey and rationale.]

## 3. Delivery approach
[Work plan, team, partners and governance.]

## 4. Programme outline
[Session structure and timing.]

## 5. Production requirements
[Venue, technical, staging, suppliers.]

## 6. Budget summary
[Use approved budget records. Do not estimate in a proposal without a stated basis.]

## 7. Communications approach
[Messaging, channels, approvals.]

## 8. Risks and mitigations
[Including safeguarding, health and safety, data protection.]

## 9. Assumptions and exclusions
[Be explicit. This protects both parties.]

## 10. Next steps
[Decision, contract, deposit and mobilisation.]`,
  },
  {
    title: "Project Budget Template",
    ref: "TGC-TPL-004",
    category: "templates",
    subcategory: "Finance and procurement",
    description:
      "Budget structure for proposed, approved, committed and actual expenditure.",
    owner: "Finance and Administration",
    department: "Finance & Administration",
    status: "published",
    classification: "confidential",
    retentionCategory: "Financial records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "XLSX",
    tags: ["template", "budget", "finance"],
    relatedRefs: ["TGC-OPS-008", "TGC-FIN-001"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead", "manager"],
    approvedBy: "The Gathering & Co. management",
    content: `# Project Budget Template

> Template. This structure is not an approved budget.

## Header
Project · event edition · financial year · currency · prepared by · version · approval status.

## Budget categories

- Venue and site.
- Programme and speakers.
- Production, technical and staging.
- Suppliers and logistics.
- Communications and design.
- Personnel and collaborators.
- Travel and accommodation.
- Contingency.

For each line: description · quantity · unit cost · proposed total · approved total · committed · actual · variance · notes.

## States

Proposed · approved · committed · actual. Do not overwrite an approved budget; create a new version.

## Approval

Prepared by: [name] · Approved by: [name and date] · Version: [number].`,
  },
  {
    title: "Partnership Proposal Template",
    ref: "TGC-TPL-005",
    category: "templates",
    subcategory: "Partnerships and fundraising",
    description:
      "Proposal structure for institutional and corporate partnerships.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "published",
    classification: "internal",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "partnership", "proposal"],
    relatedRefs: ["TGC-OPS-003"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Partnership Proposal Template

## Cover
Partner institution · proposal title · date · version · confidentiality.

## 1. Partnership rationale
[Why this institution, why this moment.]

## 2. Shared objectives
[What each party is trying to achieve.]

## 3. Proposed collaboration
[Activities, roles, geography and duration.]

## 4. Contributions
[What each party brings — people, platform, funding, reach.]

## 5. Governance and communication
[Working group, decision points, reporting.]

## 6. Branding and communications
[Approvals and restrictions.]

## 7. Data, confidentiality and intellectual property
[How each is handled.]

## 8. Timeline
[Key dates and review points.]

## 9. Next steps
[Discussion, due diligence, written agreement.]

## Caution
Do not describe the partner as confirmed, or include their logos, before permission is recorded.`,
  },
  {
    title: "Sponsorship Proposal Template",
    ref: "TGC-TPL-006",
    category: "templates",
    subcategory: "Partnerships and fundraising",
    description:
      "Sponsorship proposal structure with packages, deliverables and reporting.",
    owner: "Partnerships & Sponsorship Lead",
    department: "Partnerships",
    status: "published",
    classification: "confidential",
    retentionCategory: "Partnership records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "sponsorship", "fundraising"],
    relatedRefs: ["TGC-OPS-004"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead", "manager"],
    approvedBy: "The Gathering & Co. management",
    content: `# Sponsorship Proposal Template

## 1. The opportunity
[Event, audience and why it matters to this sponsor.]

## 2. Audience
[Use an approved, evidence-based description. Label estimates as estimates.]

## 3. Sponsorship packages
[Name, value, deliverables and exclusivity for each package.]

## 4. Audience experience
[How the sponsor can engage meaningfully, not only visibly.]

## 5. Delivery and reporting
[What will be measured, how and when it will be reported.]

## 6. Timeline
[Decision date, asset deadlines, event date, report date.]

## 7. Terms
[Payment, cancellation, brand approval and confidentiality.]

## Caution
Do not offer exclusivity or long-term rights without management approval. Do not record a sponsor as secured before a written commitment.`,
  },
  {
    title: "Engagement Letter Template",
    ref: "TGC-TPL-007",
    category: "templates",
    subcategory: "People and engagement",
    description:
      "Engagement letter with scope, fees, payment terms and acknowledgement requirements.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "confidential",
    retentionCategory: "Personnel records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "engagement letter", "collaborator"],
    relatedRefs: ["TGC-OPS-005", "TGC-POL-001"],
    requiresAck: false,
    accessRoles: ["admin", "ceo", "ops", "lead"],
    approvedBy: "The Gathering & Co. management",
    content: `# Engagement Letter Template

> Requires management review before issue. This template is not legal advice.

**To:** [collaborator name]
**Project:** [project / event]
**Engagement period:** [start] to [end]
**Reporting to:** [name and position]

## 1. Scope of work
[Specific activities and boundaries.]

## 2. Deliverables
[Deliverable, format, due date.]

## 3. Fees and payment
[Fee, basis, invoicing schedule, payment terms, taxes.]

## 4. Expenses
[What is reimbursable, approval requirement, receipts.]

## 5. Obligations
The Rules of Engagement (version) apply. [List any project-specific requirements.]

## 6. Confidentiality and data
[NDA reference, data handling requirements.]

## 7. Intellectual property
[Ownership, licence, portfolio use and credit.]

## 8. Changes and termination
[Change control, notice period, payment for work performed.]

## 9. Acceptance

Signed: ______________________ (The Gathering & Co.)
Signed: ______________________ (Collaborator)
Date: ________________________`,
  },
  {
    title: "Volunteer Briefing Template",
    ref: "TGC-TPL-008",
    category: "templates",
    subcategory: "People and engagement",
    description:
      "Volunteer briefing structure with assignment, conduct, safeguarding and reporting.",
    owner: "Event Manager",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 5,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "volunteer", "briefing"],
    relatedRefs: ["TGC-OPS-006", "TGC-PPL-002"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Volunteer Briefing Template

## Event and assignment
Event · date · venue · check-in point · shift · role · reporting lead.

## What to expect
Dress code · meals and water · travel · access and accreditation.

## Conduct
Respectful conduct · punctuality · no alcohol or substances on duty.

## Safeguarding
Not alone and out of sight with a child or vulnerable adult · no private contact details · immediate reporting.

## Data and confidentiality
Use guest information only for assigned tasks · no personal devices · no social posting of guest details.

## Safety
Exits and assembly point · first aid · hazard and incident reporting.

## Who to contact
Reporting lead: [name and number] · Safeguarding lead: [name and number] · Event lead: [name and number].

## Acknowledgement
I have read and understood this briefing.
Name: ____________________  Signature: ____________________  Date: __________`,
  },
  {
    title: "Event Report Template",
    ref: "TGC-TPL-009",
    category: "templates",
    subcategory: "Events and projects",
    description:
      "Post-event report structure covering delivery, participation, finance and learning.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 10,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "event report", "close-out"],
    relatedRefs: ["TGC-OPS-009"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Event Report Template

## 1. Event summary
Name · date · venue · format · project lead.

## 2. Objectives and outcomes
[Objective · intended result · actual result · evidence.]

## 3. Programme delivery
[Sessions, speakers, changes and attendance basis.]

## 4. Audience and participation
[Verified participation data and how it was captured.]

## 5. Partners and stakeholders
[Contributions and relationship notes.]

## 6. Communications and media
[Outputs, coverage and engagement.]

## 7. Financial summary
[Reference the approved financial close-out. Do not restate figures without approval.]

## 8. Delivery issues and incidents
[What happened, action taken, follow-up.]

## 9. Lessons learned
[Specific, actionable.]

## 10. Recommendations
[For the next edition, with owners.]

## 11. Outstanding obligations
[Item · owner · due date.]

## 12. Archive confirmation
[List the records lodged and mark the archive complete.]`,
  },
  {
    title: "Lessons Learned Report Template",
    ref: "TGC-TPL-010",
    category: "templates",
    subcategory: "Events and projects",
    description:
      "Structured reflection template for capturing institutional learning after a project.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 10,
    version: "1.0",
    fileFormat: "DOCX",
    tags: ["template", "lessons learned", "reflection"],
    relatedRefs: ["TGC-OPS-009"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Lessons Learned Report Template

## Project
Name · period · project lead · contributors consulted.

## What worked
[Practices worth repeating, and why.]

## What did not work
[Be specific and non-personal. Describe the situation, not a person's character.]

## Decisions worth remembering
[Decision · context · reasoning · outcome so far.]

## Relationships
[Key contacts and what future teams should know.]

## Recommendations
| Recommendation | Owner | Timing |
| --- | --- | --- |
| [recommendation] | [name] | [next edition / immediately] |

## Knowledge to carry forward
[What should be added to the Knowledge Base or an SOP?]

## Sign-off
Prepared by · reviewed by · date.`,
  },
];
