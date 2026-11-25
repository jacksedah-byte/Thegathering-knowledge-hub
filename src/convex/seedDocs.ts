/**
 * Initial institutional documents for The Gathering & Co.
 *
 * Status discipline:
 *  - "published" is reserved for information supplied by the organisation
 *    (the Rules of Engagement, About, Profile, brand guidance).
 *  - Newly drafted policies and standard operating procedures are explicitly
 *    marked DRAFT | PENDING MANAGEMENT APPROVAL.
 *  - Records with invented counterparties or figures are marked demo and are
 *    labelled DEMONSTRATION DATA in the interface.
 */
export type SeedDocument = {
  title: string;
  ref: string;
  category: string;
  subcategory?: string;
  description: string;
  content: string;
  owner: string;
  department: string;
  projectSlug?: string;
  status:
    | "draft"
    | "submitted"
    | "under_review"
    | "revision_requested"
    | "approved"
    | "published"
    | "superseded"
    | "archived";
  classification: "internal" | "confidential" | "restricted";
  retentionCategory: string;
  retentionYears: number;
  reviewDate?: string;
  version: string;
  fileFormat: string;
  tags: string[];
  relatedRefs?: string[];
  requiresAck: boolean;
  approvedBy?: string;
  accessRoles?: string[];
  demo?: boolean;
  legalHold?: boolean;
};

const DRAFT = "DRAFT | PENDING MANAGEMENT APPROVAL";

export const seedDocuments: SeedDocument[] = [
  {
    title: "About The Gathering & Co.",
    ref: "TGC-GOV-001",
    category: "governance",
    subcategory: "Institutional profile",
    description:
      "The organisation's official internal introduction, positioning and operating model.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    status: "published",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "1.0",
    fileFormat: "PDF",
    reviewDate: "2027-11-01",
    tags: ["institutional profile", "positioning", "about", "introduction"],
    relatedRefs: ["TGC-GOV-002", "TGC-GOV-004"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# About The Gathering & Co.

The Gathering & Co. is an events, experiences and partnerships company focused on bringing people, ideas and institutions together through thoughtfully designed experiences and meaningful convening.

The organisation develops and delivers intellectual gatherings, professional experiences, conferences, forums and collaborative platforms that create opportunities for dialogue, exchange, learning and connection.

Its work spans event conceptualisation, programme development, event production, partnerships, communications, stakeholder engagement and the operational systems required to deliver successful experiences.

## How we operate

The Gathering & Co. works through a flexible network of internal personnel, project-based collaborators, volunteers, creative professionals, suppliers and institutional partners. Its operating model recognises that different projects require different capabilities, levels of engagement and resource arrangements.

Some initiatives are commercially commissioned, while others are partnership-driven, sponsored or primarily non-profit in nature. The organisation's documentation and governance arrangements therefore accommodate commercial, sponsored, grant-supported and public-interest models rather than assuming a single operating pattern.

## What we are building

The organisation seeks to build sustainable event platforms and professional experiences while maintaining strong standards of execution, accountability, creativity and institutional collaboration.

Its work includes intellectual convenings, professional gatherings, conferences and forums, youth-focused and community initiatives, partner-led experiences, communications and campaigns, and the production systems that support them.

## Institutional platforms

- TEDx Countdown — an independently organised event initiative focused on climate action and ideas worth spreading.
- Fuckup Nights Nairobi — a platform centred on candid conversations about failure, learning, entrepreneurship and professional experience.
- Gathering Summit — the organisation's proposed flagship intellectual and professional convening platform.
- Partner-led and client-commissioned event experiences.
- Strategic partnerships and institutional collaborations.

This document is the approved internal introduction. Project-specific descriptions should be drawn from the Knowledge Hub rather than rewritten informally.`,
  },
  {
    title: "Organisational Profile",
    ref: "TGC-GOV-002",
    category: "governance",
    subcategory: "Institutional profile",
    description:
      "Capability, portfolio and operating profile used as the basis for external introductions and partnership conversations.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    status: "published",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "1.0",
    fileFormat: "PDF",
    reviewDate: "2027-05-01",
    tags: ["profile", "capability", "portfolio", "credentials"],
    relatedRefs: ["TGC-GOV-001", "TGC-PAR-001"],
    requiresAck: false,
    approvedBy: "The Gathering & Co. management",
    content: `# Organisational Profile

**Organisation:** The Gathering & Co.
**Website:** https://thegatheringandco.online
**Operating model:** Events, experiences and partnerships company

## Positioning

The Gathering & Co. convenes people and institutions through designed experiences. The organisation combines event conceptualisation, programme development, production, partnerships and communications into a single delivery capability.

## Capability areas

- Event conceptualisation and programme design.
- Conference, forum and summit production.
- Partnership development and institutional relations.
- Sponsorship and resource mobilisation support.
- Communications, campaigns and digital engagement.
- Stakeholder, speaker and volunteer coordination.
- Event operations, logistics and supplier management.

## Portfolio of platforms

The organisation's platforms and known event experiences are recorded in the Projects & Events archive. Each has a dedicated documentation space covering concept, partnerships, finance, production, communications and post-event material.

## Engagement arrangements

The organisation works with internal personnel, project-based collaborators, consultants, freelancers, volunteers and institutional partners. Engagements are confirmed in writing before work begins, as set out in the Rules of Engagement.

## What this profile does not contain

This profile does not record client names, funding awards, financial figures or statutory registrations. Those details must be supported by approved records before they are used externally. Where a fact is not on file, it should not be added to a proposal.`,
  },
  {
    title: "Organisational Structure and Functional Responsibilities",
    ref: "TGC-GOV-003",
    category: "governance",
    subcategory: "Governance framework",
    description:
      "Configurable functional structure and responsibilities. Actual appointments are managed by the administrator.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    status: "under_review",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-02-01",
    tags: ["structure", "roles", "responsibilities", "governance"],
    relatedRefs: ["TGC-GOV-001", "TGC-GOV-004"],
    requiresAck: true,
    content: `# Organisational Structure and Functional Responsibilities

> ${DRAFT}

## Purpose

This document describes the functional positions through which The Gathering & Co. coordinates its work. It is a framework, not a record of appointments.

## Functions

**Executive** — institutional direction, approvals, partnerships and external representation.

**Operations & Event Production** — delivery of event experiences, production planning, logistics, suppliers and event-day operations.

**Programme** — concept development, programme design, speaker and facilitator curation.

**Communications & Marketing** — organisational communications, campaigns, media relations and brand application.

**Partnerships & Sponsorship** — partner development, sponsorship proposals, institutional relations and resource mobilisation.

**Finance & Administration** — documentation of budgets, procurement records, expenditure documentation and compliance.

**Digital Systems & Technology** — maintenance of GatherOS, the website, campaign systems and this Knowledge Hub, including access administration.

**Project teams** — project-based collaborators engaged in writing for a defined scope and period.

**Volunteers** — event-specific, unpaid participation confirmed through a briefing and assignment record.

## Responsibilities and authority

Decision rights, delegation of authority and reporting relationships must be confirmed by management and recorded in the Administration Centre. No position listed here should be read as an appointment, and no individual should be described externally in a role that has not been confirmed.

## Review

This framework requires management confirmation before it is used for delegation, sign-off or external representation.`,
  },
  {
    title: "How We Work",
    ref: "TGC-GOV-004",
    category: "governance",
    subcategory: "Operating guidance",
    description:
      "Practical institutional guidance on projects, engagement, approvals, documentation and handovers.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "PDF",
    reviewDate: "2027-08-01",
    tags: ["ways of working", "process", "engagement", "handover"],
    relatedRefs: ["TGC-POL-001", "TGC-OPS-005"],
    requiresAck: true,
    approvedBy: "The Gathering & Co. management",
    content: `# How We Work

This guidance explains how The Gathering & Co. initiates and delivers its work. It sits alongside the Rules of Engagement, which remains the authoritative reference for engagement principles.

## Starting a project

A project begins with a written concept note and an internal decision to proceed. The concept note records the purpose, audience, programme outline, delivery requirements, indicative budget and the person responsible. Only after that decision should supplier commitments, public announcements or venue bookings be made.

## Assigning responsibility

Every project has a named project lead. Supporting responsibilities are assigned in writing, with a responsibility matrix for larger events. A responsibility that has no named owner is treated as unassigned risk, not as an implied task.

## Engaging collaborators

Project-based collaborators are engaged through a written engagement letter covering scope, dates, deliverables, fees, payment terms and reporting arrangements. No work begins until the engagement is agreed in writing. Volunteers are confirmed per event through a briefing that records shifts, responsibilities and reporting leads.

## Internal communication

Project decisions should be recorded in the project file, not only in private messages. Where a decision affects budget, scope, partners or public messaging, it should be traceable to a document or a recorded approval.

## Approvals

Documents are submitted for review in the Knowledge Hub. Reviewers may approve, request revision or reject with comments. Approval is recorded against a specific version. A substantively revised document must be reapproved.

Expenses are reimbursed only when approved in advance and supported by receipts. Financial documentation is filed against the relevant project.

## Handover and close-out

Every project concludes with a close-out record: final report, financial documentation, lessons learned, key contacts, final assets and outstanding obligations. The project archive is not complete until those items have been lodged in the Knowledge Hub.

## What good practice looks like

- Agree the scope in writing before delivery begins.
- Record decisions where the organisation can find them later.
- Protect personal and confidential information.
- Leave the project file in a state that a new team member could pick up.`,
  },
  {
    title: "Rules of Engagement",
    ref: "TGC-POL-001",
    category: "policies",
    subcategory: "Engagement principles",
    description:
      "The organisation's existing rules for working with collaborators, volunteers, suppliers and partners. Last updated November 2026.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "published",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "3.0",
    fileFormat: "PDF",
    reviewDate: "2027-11-01",
    tags: [
      "rules of engagement",
      "conduct",
      "safeguarding",
      "confidentiality",
      "data protection",
      "intellectual property",
      "health and safety",
    ],
    relatedRefs: ["TGC-GOV-004", "TGC-POL-002", "TGC-POL-006", "TGC-POL-007"],
    requiresAck: true,
    approvedBy: "The Gathering & Co. management",
    content: `# Rules of Engagement

**The Gathering & Co.**
**Last updated: November 2026**
**Classification: Internal**

These rules apply to everyone who works with The Gathering & Co. — collaborators, volunteers, suppliers, partners and staff. They operate alongside your engagement letter or volunteer briefing. Where the two differ, the engagement letter takes precedence.

## 1. How We Engage You

Collaborators work project by project. Before any work begins, you will receive a written engagement letter setting out the scope of work, dates, deliverables, fees, payment terms and reporting arrangements. No work should begin until that engagement has been agreed in writing.

Volunteers are confirmed per event. A briefing will set out your shifts, responsibilities and the lead you report to. Volunteering is event-specific and unpaid unless a separate written arrangement provides otherwise.

## 2. Professional Conduct

Treat guests, clients, partners, suppliers and colleagues with respect. Arrive on time, follow event instructions, and do not consume alcohol or other substances while on duty.

Harassment, bullying, discrimination and abuse are not tolerated.

## 3. Safeguarding

Do not place yourself alone and out of sight with a child or vulnerable adult, and do not exchange private contact details with them. Concerns must be reported immediately to the appropriate lead or safeguarding contact.

## 4. Confidentiality

Information concerning clients, partners, guests, budgets, programmes and plans remains confidential unless it has been made public by The Gathering & Co. or the client. Separate non-disclosure agreements may be required for certain projects.

## 5. Personal Data

Personal information must be handled in accordance with Kenya's Data Protection Act, 2019.

Guest lists, registration data, contact details and photographs must only be used for the purposes for which they were collected. Do not copy personal data to personal devices or accounts, share it outside the project team, or retain it after the project ends. Report any loss or misuse immediately.

## 6. Brand, Media and Social Media

Only authorised individuals may speak to the press or issue statements on behalf of The Gathering & Co. or its clients. Do not post confidential information, guest details or unreleased plans.

Public event participation may be shared after the event, subject to confidentiality and photography consent requirements.

## 7. Intellectual Property and Portfolio Use

Ownership of work created for a project is determined by your engagement letter and the applicable agreement between The Gathering & Co. and the client. Do not use project work in a portfolio without publication, permission and appropriate credit.

## 8. Conflicts of Interest, Gifts and Suppliers

Declare any personal or financial interest involving suppliers, venues, clients or partners. Unauthorised commissions, payments and favours are prohibited.

## 9. Health and Safety

Comply with venue rules and event safety briefings. Report hazards, injuries and incidents immediately.

## 10. Fees, Invoices and Expenses

Invoices must comply with the relevant engagement letter. Expenses are reimbursed only when approved in advance and supported by receipts.

## 11. Changes, Cancellations and Ending an Engagement

Project changes and cancellations should be communicated as early as possible. Agreed fees are governed by the engagement letter. If you can no longer participate, provide notice and assist with handovers where you can.

## 12. Raising a Concern

Raise concerns with your relevant lead or through **hello@thegatheringandco.online**. They may also be raised directly with the Director of Operations & Event Production or the Founder & Chief Executive Officer.

Concerns will be handled confidentially and fairly, without retaliation against anyone who raises them in good faith.

These rules operate alongside your engagement letter or volunteer briefing. Where the two differ, the engagement letter takes precedence.`,
  },
  {
    title: "Code of Conduct",
    ref: "TGC-POL-002",
    category: "policies",
    subcategory: "Conduct",
    description:
      "Proposed standards of conduct for all personnel representing the organisation.",
    owner: "Director of Operations & Event Production",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 7,
    version: "0.1",
    fileFormat: "PDF",
    reviewDate: "2027-03-01",
    tags: ["conduct", "ethics", "respect", "behaviour"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-009"],
    requiresAck: true,
    content: `# Code of Conduct

> ${DRAFT}

## Purpose

To set a single standard of conduct for everyone representing The Gathering & Co., including staff, collaborators, volunteers, suppliers and partners working on our events.

## Scope

This code applies during on-site delivery, planning periods, online coordination and any public setting where an individual is identifiable as representing the organisation.

## Standards

- Treat colleagues, guests, speakers, partners, suppliers and clients with dignity and respect.
- Do not engage in harassment, bullying, discrimination, intimidation or abuse.
- Follow lawful instructions and escalate concerns through the appropriate lead.
- Do not attend to duties under the influence of alcohol or other substances.
- Avoid conflict between personal interests and organisational responsibilities, and declare any conflict promptly.
- Protect confidential information and personal data.
- Communicate honestly about delivery progress, risks and mistakes.
- Use organisational resources, including systems and brand assets, only for authorised purposes.

## Reporting

Concerns can be raised with a project lead, through hello@thegatheringandco.online, or directly with the Director of Operations & Event Production or the Founder & Chief Executive Officer.

Retaliation against a person who raises a concern in good faith is itself a breach of this code.

## Acknowledgement

Personnel are asked to acknowledge this code at the version in force when they are engaged. A substantive revision requires renewed acknowledgement.`,
  },
  {
    title: "Document Management and Records Governance Framework",
    ref: "TGC-POL-003",
    category: "policies",
    subcategory: "Records governance",
    description:
      "Proposed framework for ownership, classification, approval, retention and disposal of institutional records.",
    owner: "Digital Systems & Technology",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "0.3",
    fileFormat: "PDF",
    reviewDate: "2027-02-01",
    tags: ["records", "governance", "retention", "classification", "audit"],
    relatedRefs: ["TGC-POL-004", "TGC-POL-014", "TGC-GOV-006"],
    requiresAck: true,
    content: `# Document Management and Records Governance Framework

> ${DRAFT}

## Purpose

To ensure that institutional records are created, classified, approved, stored, retrieved, retained and disposed of in a consistent and accountable way.

## Principles

1. **One authoritative copy.** Each document has a record in the Knowledge Hub with an owner and a current version.
2. **Controlled classification.** Every record carries a confidentiality classification and a retention category.
3. **Accountable approval.** Approval is recorded against a version, with reviewer, date and decision.
4. **No silent revision.** Substantive edits create a new version; published documents are superseded rather than overwritten.
5. **Least privilege.** Access follows role, engagement and project assignment, and is enforced on the server.
6. **Traceable actions.** Uploads, decisions, publications, permission changes and archive actions are logged.

## Document lifecycle

Draft → Submitted → Under review → Revision requested → Resubmitted → Approved → Published → Superseded → Archived.

Not every document requires every stage. The administrator may configure workflows by document type, but the record of decisions must remain intact.

## Roles

- **Document owner** — accountable for accuracy, currency and review.
- **Reviewer** — records a decision and comments against a specific version.
- **Publisher** — authorises release to the institutional library.
- **Records administrator** — maintains retention categories, holds and archives.
- **System administrator** — manages access, roles and audit.

## Records integrity

Approved documents must not be edited in place. Archiving preserves content, metadata, version history and provenance. Records subject to legal hold, audit, investigation or contractual preservation must not be disposed of.

## Compliance

This framework is proposed and requires management approval. Retention periods should be reviewed against applicable legal obligations, contractual commitments and operational needs.`,
  },
  {
    title: "Institutional Knowledge Management Framework",
    ref: "TGC-GOV-005",
    category: "governance",
    subcategory: "Knowledge management",
    description:
      "Proposed approach to institutional memory, close-out knowledge capture and knowledge base maintenance.",
    owner: "Digital Systems & Technology",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-04-01",
    tags: ["knowledge management", "institutional memory", "continuity", "handover"],
    relatedRefs: ["TGC-OPS-010", "TGC-GOV-004"],
    requiresAck: false,
    content: `# Institutional Knowledge Management Framework

> ${DRAFT}

## Purpose

To keep organisational knowledge within The Gathering & Co. when individual collaborators, volunteers or leaders move on.

## What we preserve

- **Documents and records** — formal files with versions, approvals and retention rules.
- **Knowledge articles** — readable guidance on how the organisation works.
- **Project memory** — final reports, decisions, lessons learned, contacts, assets and outstanding obligations.
- **System knowledge** — how the organisation's digital infrastructure is administered and accessed.

## Knowledge capture points

Knowledge is captured at four moments: when a project is approved, when a key decision is made, at project close-out, and when a person's engagement ends.

Close-out is not complete until the final report, financial documentation, lessons learned, asset register and outstanding obligations have been lodged against the project.

## Maintenance

Knowledge articles have an owner and a review date. Content that depends on management confirmation must be marked as draft rather than presented as settled policy.

## What this framework does not do

It does not replace the document library, and it does not authorise the publication of unapproved policy. Where guidance and approved policy differ, the approved policy prevails.`,
  },
  {
    title: "Digital Systems and Access Guide",
    ref: "TGC-GOV-006",
    category: "governance",
    subcategory: "Digital infrastructure",
    description:
      "Register and access guidance for the organisation's digital systems, including GatherOS and the Knowledge Hub.",
    owner: "Digital Systems & Technology",
    department: "Digital Systems & Technology",
    status: "under_review",
    classification: "internal",
    retentionCategory: "Administrative records",
    retentionYears: 7,
    version: "0.3",
    fileFormat: "PDF",
    reviewDate: "2027-01-15",
    tags: ["systems", "access", "GatherOS", "infrastructure", "permissions"],
    relatedRefs: ["TGC-POL-012", "TGC-OPS-018"],
    requiresAck: true,
    content: `# Digital Systems and Access Guide

> ${DRAFT} — system inventory requires confirmation by the system administrator.

## Purpose

To document the digital systems that support The Gathering & Co.'s operations and to explain how access is granted, reviewed and withdrawn.

## Systems on record

**GatherOS** — the internal operational management environment supporting contacts, speakers, sponsors, tickets, budgets and content management. Module availability is documented according to the deployed version.

**The Gathering & Co. website** — the public-facing platform communicating the organisation's identity, capabilities, event experiences and institutional work.

**Campaign and event management systems** — dedicated tools and operational environments supporting campaigns, planning, communications and execution. Each system is registered separately as it becomes available for documentation.

**Document Management & Knowledge Hub** — the central institutional repository for formal documents, policies, records and institutional knowledge.

## Access principle

Access is granted according to role, project assignment, operational responsibility, engagement duration, confidentiality requirements and authorisation by the relevant system administrator. Access is not automatic for anyone associated with the organisation.

A volunteer may receive event-specific operational access. A project manager may receive wider project access. A collaborator may receive access to specific GatherOS modules. Some people need one system; others need several.

## Review and revocation

Each access grant should record an end date where the engagement is time-limited. System administrators review access when an engagement ends, when a role changes, or at least annually.

## Requesting access

Requests are made through the relevant project lead or system administrator using the access request procedure. Requests should state the system, the purpose and the period required.`,
  },
  {
    title: "Document Classification Guide",
    ref: "TGC-POL-004",
    category: "policies",
    subcategory: "Records governance",
    description:
      "Definitions and handling requirements for internal, confidential and restricted records.",
    owner: "Digital Systems & Technology",
    department: "Operations",
    status: "draft",
    classification: "internal",
    retentionCategory: "Governance records",
    retentionYears: 10,
    version: "0.2",
    fileFormat: "PDF",
    reviewDate: "2027-02-01",
    tags: ["classification", "confidentiality", "access", "records"],
    relatedRefs: ["TGC-POL-003", "TGC-POL-006"],
    requiresAck: true,
    content: `# Document Classification Guide

> ${DRAFT}

## Classifications

**Internal** — ordinary institutional material available to members with a current engagement. Examples: knowledge articles, operational SOPs, approved brand guidance, event planning documents for assigned projects.

**Confidential** — material whose disclosure could affect the organisation, a partner or an individual. Examples: contracts in negotiation, partner commercial terms, internal financial documentation, project budgets, personnel engagement records.

**Restricted** — material held to a named, limited group. Examples: safeguarding and incident records, identity documents, medical information, legal advice, disciplinary records, donor personal data.

## Handling rules

- Classification is assigned at upload and reviewed at approval.
- A document may carry role-based grants in addition to its classification.
- Restricted records are not quotable in general messages and should not be attached to email.
- Personal data is used only for the purpose for which it was collected.
- Documents subject to legal hold cannot be archived for disposal.

## Choosing a classification

Ask: who would be harmed if this were seen by the wrong person, and what is the narrowest group that needs it? Where the answer is unclear, choose the higher classification and consult the records administrator.

## Review

Classifications and sharing grants should be reviewed at the document's scheduled review date. Access that is no longer needed should be removed rather than left in place.`,
  },
];
