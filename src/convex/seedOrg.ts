/** Initial organisational structure: projects, registers, knowledge and resources. */

const checklist = (completeCount: number) =>
  [
    "Concept and planning records",
    "Partnerships and stakeholder records",
    "Finance and procurement records",
    "Production and operations records",
    "Communications and media records",
    "Post-event report",
    "Attendance and evaluation records",
    "Lessons learned",
    "Final assets and outstanding obligations",
  ].map((label, i) => ({ label, complete: i < completeCount }));

export const seedProjects = [
  {
    name: "Fuckup Nights Nairobi",
    slug: "fuckup-nights-nairobi",
    programmeType: "Professional networking & entrepreneurship",
    lifecycle: "Active",
    year: "Ongoing platform",
    description:
      "A Nairobi platform centred on candid conversations about failure, learning, entrepreneurship and professional experience.",
    audience:
      "Entrepreneurs, early-career professionals, creatives and students",
    location: "Nairobi, Kenya",
    lead: "Programme Lead",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "TEDx Countdown",
    slug: "tedx-countdown",
    programmeType: "Intellectual convening",
    lifecycle: "Active",
    year: "Independently organised initiative",
    description:
      "An independently organised event initiative focused on climate action and ideas worth spreading.",
    audience: "Climate practitioners, students, policy and community audiences",
    location: "Nairobi, Kenya",
    lead: "Director of Operations & Event Production",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "Gathering Summit",
    slug: "gathering-summit",
    programmeType: "Summit & flagship convening",
    lifecycle: "Concept",
    year: "To be confirmed",
    description:
      "The organisation's proposed flagship intellectual and professional convening platform.",
    audience: "Institutional, professional and creative audiences",
    location: "To be confirmed",
    lead: "Founder & Chief Executive Officer",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "Generation Mental Health Conference",
    slug: "generation-mental-health-conference",
    programmeType: "Conference",
    lifecycle: "Concept",
    year: "Edition to be confirmed",
    description:
      "An event experience platform involving mental health conversations and Global South perspectives. Edition details require confirmation in the archive.",
    audience: "Mental health practitioners, advocates and young people",
    location: "Record to be confirmed",
    lead: "Director of Operations & Event Production",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "Africa Childcare Forum 2026",
    slug: "africa-childcare-forum-2026",
    programmeType: "Partner-led conference",
    lifecycle: "Planning",
    year: "2026",
    description:
      "A partner-led event experience in which The Gathering & Co. has contributed event operations and communications capabilities.",
    audience: "Policy, childcare and development stakeholders",
    location: "Nairobi, Kenya",
    lead: "Event Manager",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "Fuckup Nights Nairobi 2027",
    slug: "fuckup-nights-nairobi-2027",
    programmeType: "Professional networking & entrepreneurship",
    lifecycle: "Proposed",
    year: "2027",
    description:
      "Proposed future edition held as a separate archive structure so editions do not overwrite one another.",
    audience: "Entrepreneurs and early-career professionals",
    location: "Nairobi, Kenya",
    lead: "Programme Lead",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "Gathering Summit 2027",
    slug: "gathering-summit-2027",
    programmeType: "Summit & flagship convening",
    lifecycle: "Concept",
    year: "2027",
    description:
      "Proposed first full edition of the Gathering Summit. No date, venue or partner has been confirmed.",
    audience: "Institutional, professional and creative audiences",
    location: "To be confirmed",
    lead: "Founder & Chief Executive Officer",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
  {
    name: "TEDx Countdown 2027",
    slug: "tedx-countdown-2027",
    programmeType: "Intellectual convening",
    lifecycle: "Concept",
    year: "2027",
    description:
      "Proposed future edition. Subject to licence approval and programme confirmation.",
    audience: "Climate and ideas-focused audiences",
    location: "Nairobi, Kenya",
    lead: "Director of Operations & Event Production",
    partners: [],
    archiveChecklist: checklist(0),
    demo: false,
  },
];

export const seedContracts = [
  {
    title: "Venue Agreement — Demonstration Record",
    ref: "TGC-CON-001",
    type: "Venue agreement",
    counterparty: "Demo Venue Partner (sample record)",
    projectName: "Fuckup Nights Nairobi",
    owner: "Director of Operations & Event Production",
    startDate: "2026-11-01",
    expiryDate: "2026-12-20",
    renewalDate: "2026-12-01",
    currency: "KES",
    paymentTerms: "To be recorded once the agreement is executed",
    deliverables: "One-day venue access, set-up and strike",
    signatureStatus: "Not signed",
    status: "Draft — not executed",
    classification: "confidential" as const,
    demo: true,
    notes:
      "DEMONSTRATION DATA. No real counterparty, venue or commitment. Replace with an approved record.",
  },
  {
    title: "Client Service Agreement — Demonstration Record",
    ref: "TGC-CON-002",
    type: "Client service agreement",
    counterparty: "Demo Client (sample record)",
    projectName: "Africa Childcare Forum 2026",
    owner: "Founder & Chief Executive Officer",
    startDate: "2026-10-15",
    expiryDate: "2027-01-18",
    renewalDate: "2026-12-18",
    currency: "KES",
    paymentTerms: "Milestone invoicing — terms to be recorded",
    deliverables: "Event operations and communications support",
    signatureStatus: "Awaiting signature",
    status: "In negotiation",
    classification: "confidential" as const,
    demo: true,
    notes:
      "DEMONSTRATION DATA. No real client or commitment. Do not begin delivery before execution.",
  },
  {
    title: "Institutional Partnership MoU — Demonstration Record",
    ref: "TGC-CON-003",
    type: "Memorandum of Understanding",
    counterparty: "Demo Institutional Partner (sample record)",
    projectName: undefined,
    owner: "Partnerships & Sponsorship Lead",
    startDate: "2026-09-01",
    expiryDate: "2027-03-31",
    renewalDate: "2027-02-15",
    currency: "KES",
    paymentTerms: "No financial obligation recorded",
    deliverables: "Collaboration framework — to be agreed",
    signatureStatus: "Not signed",
    status: "Draft — not executed",
    classification: "confidential" as const,
    demo: true,
    notes:
      "DEMONSTRATION DATA. A partnership must not be described publicly before signature.",
  },
  {
    title: "Speaker Release Form — Demonstration Record",
    ref: "TGC-CON-004",
    type: "Consent and release",
    counterparty: "Demo Speaker (sample record)",
    projectName: "TEDx Countdown",
    owner: "Programme Lead",
    startDate: "2026-11-05",
    expiryDate: undefined,
    renewalDate: undefined,
    currency: "KES",
    paymentTerms: "Not applicable",
    deliverables: "Recording and publication consent",
    signatureStatus: "Not signed",
    status: "Draft — not executed",
    classification: "confidential" as const,
    demo: true,
    notes:
      "DEMONSTRATION DATA. Consent has not been given. Record the signed release against the session.",
  },
];

export const seedKnowledge = [
  {
    section: "About",
    title: "About The Gathering & Co.",
    slug: "about-the-gathering-and-co",
    summary:
      "Who the organisation is, what it convenes and how its operating model works.",
    status: "Published",
    order: 1,
    body: `The Gathering & Co. is an events, experiences and partnerships company focused on bringing people, ideas and institutions together through thoughtfully designed experiences and meaningful convening.

The organisation develops and delivers intellectual gatherings, professional experiences, conferences, forums and collaborative platforms. Its work spans conceptualisation, programme development, production, partnerships, communications and the operating systems required to deliver well.

## How the organisation works

The company works through a flexible network of internal personnel, project-based collaborators, volunteers, creative professionals, suppliers and institutional partners. Different projects need different capabilities, so engagements are scoped in writing rather than assumed.

Some initiatives are commercially commissioned. Others are partnership-driven, sponsored or primarily public-interest. The Knowledge Hub is designed to hold all of these models without forcing them into one template.

## What we are building

Sustainable event platforms and professional experiences, delivered with strong standards of execution, accountability, creativity and institutional collaboration — and documented so that the knowledge stays with the organisation.`,
  },
  {
    section: "About",
    title: "How We Work",
    slug: "how-we-work",
    summary:
      "Practical guidance on projects, engagement, approvals, documentation and close-out.",
    status: "Published",
    order: 2,
    body: `Every project starts with a written concept note and a decision to proceed. The concept note records the purpose, audience, programme outline, delivery requirements, indicative budget and the person responsible. Supplier commitments and public announcements follow that decision, not the other way round.

## Engagement

Collaborators are engaged through a written engagement letter covering scope, dates, deliverables, fees, payment terms and reporting arrangements. No work begins until the engagement is agreed in writing. Volunteers are confirmed per event through a briefing that establishes shifts, responsibilities and reporting leads.

## Approvals

Documents are submitted for review in the Knowledge Hub. Reviewers approve, request revision or reject with comments, and the decision is recorded against a specific version. A substantive revision requires a new version and a new approval.

Expenses are reimbursed only when approved in advance and supported by receipts.

## Close-out

Every project ends with a close-out record: final report, financial documentation, lessons learned, key contacts, final assets and outstanding obligations. The archive is not complete without them.

## The short version

Agree the scope in writing. Record decisions where the organisation can find them. Protect personal and confidential information. Leave the file in a state someone else could pick up.`,
  },
  {
    section: "Structure",
    title: "Organisational Structure and Responsibilities",
    slug: "structure-and-responsibilities",
    summary:
      "Functional positions, reporting lines and the distinction between structure and appointment.",
    status: "Draft",
    order: 3,
    body: `The organisation's structure is described functionally: executive, operations and event production, programme, communications, partnerships, finance and administration, digital systems, project collaborators and volunteers.

## Structure is not appointment

No functional position on this platform constitutes an appointment. The Administration Centre allows administrators to assign actual individuals and reporting relationships. Until that assignment is recorded and confirmed by management, a position should be described as a function, not as a person's role.

## Reporting

Each project has a named project lead. Supporting responsibilities are recorded in the responsibility matrix for the project. A responsibility with no named owner is treated as unassigned risk.

## Access follows responsibility

Access to documents and systems is granted by role, project assignment and engagement period. A volunteer at one event does not receive access to financial records, unrelated client documents or management files. See the Digital Systems and Access Guide.`,
  },
  {
    section: "Systems",
    title: "Our Systems and Digital Infrastructure",
    slug: "systems-and-infrastructure",
    summary:
      "The system register, access principles and how to request or review access.",
    status: "Published",
    order: 4,
    body: `The Gathering & Co. has developed internal digital infrastructure to support its operations. These are existing systems, not proposed future projects.

## Registered systems

**GatherOS** — internal operational management, supporting contacts, speakers, sponsors, tickets, budgets and content management. Module availability is documented according to the deployed version.

**The Gathering & Co. website** — the public-facing platform communicating identity, capabilities, experiences and institutional work.

**Campaign and event management systems** — dedicated tools supporting campaigns, planning, communications and execution. Each is registered separately as it becomes available for documentation.

**Document Management & Knowledge Hub** — this platform: the central repository for formal documents, policies and institutional knowledge.

## Access principle

Access is not automatic for everyone associated with the organisation. It is provided according to role, project assignment, operational responsibility, engagement duration, confidentiality requirements and authorisation by the relevant system administrator.

Some people need one system. Some need several. A volunteer may need event-specific operational resources; a project manager may need wider project tools. Some people receive no system access at all.

## Review

Access grants record an end date where the engagement is time-limited. Administrators review access when an engagement ends, when a role changes, and at least annually.`,
  },
  {
    section: "Procedures",
    title: "Standard Operating Procedures",
    slug: "standard-operating-procedures",
    summary:
      "How the SOP library is organised, how to use a procedure and how to propose changes.",
    status: "Draft",
    order: 5,
    body: `The SOP library contains nineteen practical procedures covering event initiation and delivery, partnerships, sponsorship, collaborator and volunteer engagement, procurement, financial documentation, close-out and handover.

## Status

Every procedure in the library currently carries the status **DRAFT | PENDING MANAGEMENT APPROVAL**. They are working documents: useful now, but not yet formally adopted.

## Using a procedure

1. Read the purpose and scope to confirm it applies.
2. Follow the steps, adapting detail to the scale of the project.
3. Use the related templates for the required outputs.
4. Record deviations and why they were necessary.
5. Feed improvements back to the document owner.

## Related records

Each SOP lists related policies and templates. Where a procedure and an approved policy conflict, the policy prevails and the procedure should be corrected.

## Proposing a change

Open the SOP in the library, submit a new version with revision notes, and route it for review. Do not edit an approved procedure in place.`,
  },
  {
    section: "Procedures",
    title: "Documents Required to Initiate a New Event",
    slug: "documents-to-initiate-an-event",
    summary:
      "A checklist of what should exist before an event proceeds to delivery.",
    status: "Draft",
    order: 6,
    body: `Before an event proceeds beyond concept, the project file should contain:

1. **Concept note** — purpose, audience, programme outline, model and proposed dates.
2. **Decision to proceed** — recorded, with any conditions.
3. **Project brief and work plan** — with named owners.
4. **Responsibility matrix** — no unassigned deliverables.
5. **Indicative or approved budget** — clearly marked as proposed or approved.
6. **Risk register** — including safeguarding, health and safety and data protection.
7. **Partnership or sponsor documentation** — only where written agreements exist.
8. **Production plan and run of show** — as planning matures.
9. **Communications and consent approach** — including photography and filming.
10. **Close-out plan** — what will be captured and by when.

An event without a named lead, an approved budget or a risk register is not ready for delivery commitments.`,
  },
  {
    section: "Governance",
    title: "Document Governance at a Glance",
    slug: "document-governance",
    summary:
      "Classification, versioning, approvals, retention and audit in plain language.",
    status: "Draft",
    order: 7,
    body: `Every record in the library carries an owner, a version, a status, a confidentiality classification and a retention category.

## Classification

- **Internal** — available to members with a current engagement.
- **Confidential** — contracts, budgets, partner terms and engagement records.
- **Restricted** — safeguarding, legal, financial and personnel records held to a named group.

## Versioning

Approved records are not edited in place. A substantive revision creates a new version with revision notes; previous versions remain available to authorised administrators.

## Approval

Reviewers record a decision against a specific version with comments and a timestamp. The platform records the decision but does not present an internal approval as a legally valid electronic signature. Signed agreements must be uploaded with the signed copy on file.

## Retention

Retention periods are minimums, not automatic deletion dates. Records under legal hold cannot be disposed of. Archived records remain searchable by authorised users.

## Audit

Uploads, downloads, edits, version changes, permission changes, approval decisions, publications, archive actions and failed access attempts are logged and cannot be edited by ordinary users.`,
  },
  {
    section: "Governance",
    title: "Policy Acknowledgement Guide",
    slug: "policy-acknowledgement-guide",
    summary:
      "Which documents require acknowledgement, how it is recorded and when it is renewed.",
    status: "Draft",
    order: 8,
    body: `Certain documents require a recorded acknowledgement that the reader has read and understood them. In this initial corpus these include the Rules of Engagement, the Code of Conduct, How We Work, the Safeguarding Policy and the volunteer briefing.

## How acknowledgement works

Open the document, read the version in force, and use **Acknowledge this version** on the document page. The record captures your identity, the document, the version and the date.

## Renewal

When a policy is substantively revised, the new version resets acknowledgement requirements. An acknowledgement of version 1.0 does not cover version 2.0.

## Limits

An acknowledgement is not a signature and does not replace a signed agreement where a signature is required. It is evidence that guidance was read, not evidence of contractual acceptance.

## Administrators

The acknowledgement register shows who has acknowledged which version. Outstanding acknowledgements appear in My Workspace and on the dashboard for the relevant roles.`,
  },
  {
    section: "Resources",
    title: "Using the Template Library",
    slug: "using-the-template-library",
    summary:
      "How to generate a document from an approved template without losing the brand standard.",
    status: "Draft",
    order: 9,
    body: `The Template Library contains the organisation's standard corporate, event, partnership, people, finance and communications templates.

## Choosing a template

Open Templates, filter by category and read the description. Each template states whether it requires legal, financial or management review before use.

## Generating a document

Select a template to preview it, then generate a draft. Generated drafts inherit the reference, version, classification, footer, logo and watermark standards. They are drafts: complete the placeholders and route them through review.

## Placeholders

Square-bracket placeholders are intentional. They mark information that must be supplied by a named person. Do not leave a placeholder in a document that is published externally.

## Brand standard

Montserrat headings, Open Sans body, navy and paper palette, horizontal logo, discreet icon watermark, document reference, version and classification. Templates should not be redesigned per project.`,
  },
  {
    section: "Resources",
    title: "Building an Institutional Information Pack",
    slug: "institutional-information-pack",
    summary:
      "Reusable, verified organisational content for proposals, applications and partner conversations.",
    status: "Draft",
    order: 10,
    body: `A reusable information pack saves time and reduces inconsistency. It should contain only verified content.

## Suggested contents

Organisational overview · mission and positioning · capabilities · portfolio of experiences · relevant project references (with permission) · partnership history (with permission) · functional structure · operational and event management capability · digital infrastructure · monitoring, evaluation and learning approach.

## Maintenance

Each section has an owner and a source. Where a fact is not verified, the section should say so rather than be filled with an estimate. Proposals adapt verified material to the reader; they do not invent track record.

## What must never go in the pack

Unapproved financial figures, client names without permission, funding awards that are not confirmed, or descriptions of appointments that have not been made.`,
  },
  {
    section: "Operations",
    title: "Event Archive and Close-Out Guide",
    slug: "event-archive-guide",
    summary:
      "What a complete event archive contains and why close-out matters to institutional memory.",
    status: "Draft",
    order: 11,
    body: `Each event or project has its own documentation space, organised into concept and planning, partnerships, finance, production, communications and post-event material.

## What makes an archive complete

- A final report with verified participation information.
- Financial close-out referencing approved records.
- Lessons learned with specific recommendations.
- Final creative assets and approved photography.
- Key contacts and the state of each relationship.
- Outstanding obligations with an owner and due date.

## Why it matters

Event teams disperse. Without a completed archive, the organisation loses the reasoning behind decisions, the relationship history and the practical knowledge that makes the next edition easier.

## Status

Projects move through Concept, Proposed, Approved, Planning, Active, Completed, On Hold or Cancelled. Completed projects remain searchable and can be reactivated for a new edition without overwriting the previous record.`,
  },
  {
    section: "Operations",
    title: "Raising a Concern",
    slug: "raising-a-concern",
    summary:
      "Confidential routes for safeguarding, conduct, safety and financial concerns.",
    status: "Published",
    order: 12,
    body: `Concerns may be raised with the relevant project lead or through **hello@thegatheringandco.online**. They may also be raised directly with the Director of Operations & Event Production or the Founder & Chief Executive Officer.

## Immediate risk

Where someone is at immediate risk, contact emergency services first, then notify the event lead and safeguarding lead.

## What happens next

The concern is recorded, handled confidentially and shared only with those who need to act. The responsible lead records the outcome and any corrective action. Lessons are considered at project close-out.

## Protection

Concerns raised in good faith will be handled fairly and confidentially, without retaliation. Retaliation is itself a breach of the Code of Conduct.

## Records

Safeguarding, conduct and incident records are restricted. They are not discussed in general channels and are retained according to the retention schedule and any legal hold.`,
  },
];

type TemplateSeed = {
  title: string;
  category: string;
  description: string;
  format: string;
  requiresReview: string;
};

const template = (
  title: string,
  category: string,
  format: string,
  requiresReview: string,
  description: string,
): TemplateSeed => ({ title, category, description, format, requiresReview });

export const seedTemplates: TemplateSeed[] = [
  // Corporate and administration
  template("Official Letter", "Corporate and administration", "DOCX", "Management review", "Branded organisational letterhead with reference, date and signatory block."),
  template("Internal Memorandum", "Corporate and administration", "DOCX", "Management review", "Internal memo with audience, subject, decision required and distribution."),
  template("Meeting Agenda", "Corporate and administration", "DOCX", "None", "Timed agenda with chair, attendees, papers and decisions required."),
  template("Meeting Minutes", "Corporate and administration", "DOCX", "Management review", "Decisions, actions, owners and deadlines in a formal record."),
  template("Decision Register", "Corporate and administration", "XLSX", "Management review", "Log of institutional decisions, context, decision-maker and status."),
  template("Management Report", "Corporate and administration", "DOCX", "Management review", "Period report covering delivery, risks, finance reference and priorities."),
  template("Organisational Profile", "Corporate and administration", "DOCX", "Management review", "Verified organisational introduction for external use."),
  template("Company Capability Statement", "Corporate and administration", "DOCX", "Management review", "Capability summary with evidence drawn from approved records."),
  template("Institutional Presentation", "Corporate and administration", "PPTX", "Management review", "Presentation deck using the brand palette and approved descriptions."),
  template("Handover Report", "Corporate and administration", "DOCX", "Management review", "Project status, decisions, contacts, obligations and access changes."),
  // Events and projects
  template("Event Concept Note", "Events and projects", "DOCX", "Management review", "Purpose, audience, programme and business model for a decision to proceed."),
  template("Event Proposal", "Events and projects", "DOCX", "Management review", "Full proposal with delivery approach, assumptions and exclusions."),
  template("Project Brief", "Events and projects", "DOCX", "Management review", "Scope, objectives, deliverables, team and constraints."),
  template("Project Work Plan", "Events and projects", "XLSX", "None", "Workstreams, tasks, owners, dates and dependencies."),
  template("Event Programme", "Events and projects", "DOCX", "None", "Session schedule with speakers, timings and format."),
  template("Event Production Plan", "Events and projects", "DOCX", "Ops review", "Technical, staging, supplier and site requirements."),
  template("Event Run of Show", "Events and projects", "XLSX", "Ops review", "Minute-by-minute cue sheet with owners and contingencies."),
  template("Event Risk Register", "Events and projects", "XLSX", "Management review", "Risks, likelihood, impact, owner, mitigation and escalation."),
  template("Event Checklist", "Events and projects", "XLSX", "None", "Pre-event, event-day and close-out checklist."),
  template("Event Budget", "Events and projects", "XLSX", "Finance review", "Budget structure distinguishing proposed, approved, committed and actual."),
  template("Event Close-Out Report", "Events and projects", "DOCX", "Management review", "Delivery, outcomes, finance reference, issues and archive confirmation."),
  template("Post-Event Evaluation", "Events and projects", "DOCX", "None", "Participant and partner feedback summary with methodology."),
  template("Lessons Learned Report", "Events and projects", "DOCX", "None", "What worked, what did not and recommendations with owners."),
  // Partnerships and fundraising
  template("Partnership Proposal", "Partnerships and fundraising", "DOCX", "Management review", "Shared objectives, contributions, governance and next steps."),
  template("Sponsorship Proposal", "Partnerships and fundraising", "DOCX", "Management and finance review", "Packages, deliverables, reporting and terms."),
  template("Corporate Partnership Letter", "Partnerships and fundraising", "DOCX", "Management review", "Formal approach letter with a tailored ask."),
  template("Funding Opportunity Assessment", "Partnerships and fundraising", "DOCX", "Management review", "Eligibility, fit, effort, capacity and recommendation."),
  template("Grant Application Checklist", "Partnerships and fundraising", "XLSX", "Finance review", "Required documents, owners and submission status."),
  template("Donor Report", "Partnerships and fundraising", "DOCX", "Management and finance review", "Progress against agreed deliverables and reporting requirements."),
  template("Partnership Meeting Brief", "Partnerships and fundraising", "DOCX", "None", "Attendees, relationship history, purpose and desired outcome."),
  template("Institutional Collaboration Letter", "Partnerships and fundraising", "DOCX", "Management review", "Proposed collaboration with scope and next steps."),
  // People and engagement
  template("Role Description", "People and engagement", "DOCX", "Management review", "Purpose, reporting, responsibilities and engagement terms."),
  template("Terms of Reference", "People and engagement", "DOCX", "Management review", "Scope, deliverables, governance and period of engagement."),
  template("Collaborator Engagement Letter", "People and engagement", "DOCX", "Management and legal review", "Scope, fees, IP, confidentiality, payment and termination."),
  template("Volunteer Briefing", "People and engagement", "DOCX", "Ops review", "Assignment, conduct, safeguarding, data and reporting lines."),
  template("Volunteer Assignment Sheet", "People and engagement", "XLSX", "None", "Event, shift, role, reporting lead and contact details."),
  template("Confidentiality Agreement", "People and engagement", "DOCX", "Legal review", "Confidentiality undertaking suitable for project engagements."),
  template("Non-Disclosure Agreement", "People and engagement", "DOCX", "Legal review", "Mutual or one-way NDA, requiring legal review before signature."),
  template("Onboarding Checklist", "People and engagement", "XLSX", "None", "Policies, acknowledgements, access and briefing completion."),
  template("Exit and Handover Checklist", "People and engagement", "XLSX", "None", "Handover, asset return, access revocation and record closure."),
  // Finance and procurement
  template("Budget Template", "Finance and procurement", "XLSX", "Finance review", "Categorised budget with approval and version control."),
  template("Expense Claim Form", "Finance and procurement", "XLSX", "Finance review", "Advance approval, receipts, project coding and approval."),
  template("Reimbursement Form", "Finance and procurement", "XLSX", "Finance review", "Reimbursement with receipts and budget holder approval."),
  template("Purchase Request", "Finance and procurement", "DOCX", "Finance review", "Requirement, justification, quotation and approval."),
  template("Supplier Quotation Comparison", "Finance and procurement", "XLSX", "Finance review", "Like-for-like comparison including exclusions and terms."),
  template("Invoice Register", "Finance and procurement", "XLSX", "Finance review", "Invoice, supplier, project, approval and payment status."),
  template("Payment Tracking Sheet", "Finance and procurement", "XLSX", "Finance review", "Commitments, due dates, payments and outstanding items."),
  template("Financial Close-Out Template", "Finance and procurement", "XLSX", "Finance review", "Reconciliation, variances and unresolved items."),
  // Communications and media
  template("Press Release", "Communications and media", "DOCX", "Comms review", "Announcement with approved quotes, boilerplate and media contact."),
  template("Media Advisory", "Communications and media", "DOCX", "Comms review", "What, when, where, who and accreditation details."),
  template("Social Media Content Calendar", "Communications and media", "XLSX", "Comms review", "Channel, date, copy, asset, owner and approval status."),
  template("Event Communications Plan", "Communications and media", "DOCX", "Comms review", "Audiences, messaging, channels, schedule and approvals."),
  template("Newsletter Template", "Communications and media", "DOCX", "Comms review", "Editorial structure with approved descriptions and links."),
  template("Media Coverage Report", "Communications and media", "DOCX", "None", "Outlet, date, summary, link and reach basis."),
  template("Photography Consent Form", "Communications and media", "DOCX", "Comms review", "Purpose, scope, duration and withdrawal route."),
  template("Video Consent Form", "Communications and media", "DOCX", "Comms review", "Recording, publication and future use consent."),
];

export const seedSystems = [
  {
    name: "GatherOS",
    purpose:
      "Internal operational management and organisational systems environment supporting the coordination of company activities.",
    capabilities: [
      "Contacts and stakeholder records",
      "Speakers and programmes",
      "Sponsors and partners",
      "Tickets and registration",
      "Budgets and operational planning",
      "Content management",
    ],
    intendedUsers:
      "Internal personnel and assigned project collaborators according to responsibility",
    accessLevel: "Role and module specific",
    administrator: "Digital Systems & Technology",
    status: "In operation",
    documentation:
      "Module availability is documented according to the deployed version. Access is requested through the system administrator.",
  },
  {
    name: "The Gathering & Co. Website",
    purpose:
      "Official public-facing platform communicating the organisation's identity, capabilities, event experiences, partnerships and institutional work.",
    capabilities: [
      "Organisational profile",
      "Capability and portfolio presentation",
      "Event and partnership information",
      "Public contact",
    ],
    intendedUsers: "Public audience; content managed by authorised personnel",
    accessLevel: "Public read; restricted content administration",
    administrator: "Communications and Marketing Lead",
    status: "In operation",
    documentation: "Editorial and brand guidance is held in the Communications collection.",
  },
  {
    name: "Campaign and Event Management Systems",
    purpose:
      "Dedicated digital tools supporting event campaigns, planning, communications and execution.",
    capabilities: [
      "Campaign planning",
      "Event communications",
      "Registration and audience coordination",
      "Operational delivery support",
    ],
    intendedUsers: "Assigned project and communications personnel",
    accessLevel: "Project specific",
    administrator: "Director of Operations & Event Production",
    status: "In operation — individual systems to be registered as documented",
    documentation:
      "Each system is documented separately as it becomes available for registration.",
  },
  {
    name: "Document Management & Knowledge Hub",
    purpose:
      "Central institutional repository for formal documentation, policies, institutional resources and organisational memory.",
    capabilities: [
      "Document library and metadata",
      "Controlled versions and approvals",
      "Policies and acknowledgements",
      "Contracts and project archives",
      "Records retention and audit",
      "Role-based access",
    ],
    intendedUsers:
      "Personnel and collaborators according to role and engagement; administrators for governance functions",
    accessLevel: "Role, classification and document specific",
    administrator: "Super Administrator",
    status: "In operation",
    documentation: "This platform. Backup, recovery and export arrangements are documented in the admin centre.",
  },
];

export const seedPositions = [
  { title: "Founder & Chief Executive Officer", reportsTo: "Institutional governance", holder: "To be assigned", category: "Executive", responsibilities: ["Institutional direction", "Approvals and external representation", "Partnership and funding decisions"] },
  { title: "Director of Operations & Event Production", reportsTo: "Founder & Chief Executive Officer", holder: "To be assigned", category: "Operations", responsibilities: ["Event delivery standards", "Production oversight", "Operational records and close-out"] },
  { title: "Project Director", reportsTo: "Director of Operations & Event Production", holder: "To be assigned", category: "Programme", responsibilities: ["Project mandate", "Partner and client relationships", "Delivery accountability"] },
  { title: "Event Manager", reportsTo: "Project Director", holder: "To be assigned", category: "Operations", responsibilities: ["Run of show and logistics", "Supplier coordination", "Volunteer deployment"] },
  { title: "Programme Lead", reportsTo: "Project Director", holder: "To be assigned", category: "Programme", responsibilities: ["Concept and programme design", "Speaker curation", "Session quality"] },
  { title: "Communications and Marketing Lead", reportsTo: "Project Director", holder: "To be assigned", category: "Communications", responsibilities: ["Communications planning", "Media relations", "Brand application"] },
  { title: "Partnerships and Sponsorship Lead", reportsTo: "Founder & Chief Executive Officer", holder: "To be assigned", category: "Partnerships", responsibilities: ["Partner development", "Sponsorship proposals", "Relationship records"] },
  { title: "Finance and Administration", reportsTo: "Founder & Chief Executive Officer", holder: "To be assigned", category: "Finance & Administration", responsibilities: ["Budget documentation", "Procurement records", "Financial reporting support"] },
  { title: "Digital Systems and Technology", reportsTo: "Director of Operations & Event Production", holder: "To be assigned", category: "Digital Systems & Technology", responsibilities: ["System administration", "Access management", "Knowledge Hub governance"] },
  { title: "Project-based Collaborator", reportsTo: "Assigned project lead", holder: "Engaged per project", category: "Collaborators", responsibilities: ["Scoped deliverables", "Reporting as agreed", "Policy acknowledgement"] },
  { title: "Volunteer", reportsTo: "Event Manager or named lead", holder: "Confirmed per event", category: "Volunteers", responsibilities: ["Assigned shift duties", "Briefing compliance", "Safeguarding and conduct"] },
];

export const seedRetention = [
  { category: "Governance records", period: "10 years", basis: "Institutional continuity", notes: "Constitutional and governance records may be permanent." },
  { category: "Administrative records", period: "5 years", basis: "Operational reference", notes: "Review before disposal." },
  { category: "Financial records", period: "7 years", basis: "Audit and tax practice", notes: "Requires finance confirmation of statutory periods." },
  { category: "Legal records", period: "7 years after expiry", basis: "Contractual enforceability", notes: "Extend for disputes or legal hold." },
  { category: "Personnel records", period: "7 years after engagement ends", basis: "Engagement practice", notes: "Restricted access only." },
  { category: "Project records", period: "7 years", basis: "Reporting and funder requirements", notes: "Funder terms may require longer retention." },
  { category: "Event records", period: "7 years", basis: "Institutional memory", notes: "Final reports and key assets may be retained permanently." },
  { category: "Partnership records", period: "7 years", basis: "Relationship and reporting history", notes: "Include correspondence with commitments." },
  { category: "Intellectual property records", period: "Life of the asset", basis: "Ownership evidence", notes: "Do not dispose of ownership records." },
  { category: "Communications records", period: "5 years", basis: "Reference and reputational", notes: "Approved messaging may be retained." },
  { category: "Safeguarding and incident records", period: "Per legal advice", basis: "Statutory and duty of care", notes: "Restricted. Do not dispose of without advice." },
  { category: "Historical archive", period: "Permanent", basis: "Institutional memory", notes: "Preserve provenance and metadata." },
];

export const seedEngagements = [
  {
    personName: "Demonstration record — volunteer",
    category: "Volunteer",
    projectName: "Fuckup Nights Nairobi",
    role: "Event volunteer (demonstration)",
    reportingTo: "Event Manager",
    startDate: "2026-11-20",
    endDate: "2026-11-21",
    scope: "Event-day registration support and guest wayfinding.",
    agreementStatus: "Briefing not yet acknowledged",
    policyAcks: ["Rules of Engagement"],
    accessLevel: "Event documents only",
    status: "Pending confirmation",
    demo: true,
  },
  {
    personName: "Demonstration record — collaborator",
    category: "Project-based collaborator",
    projectName: "Gathering Summit",
    role: "Programme researcher (demonstration)",
    reportingTo: "Founder & Chief Executive Officer",
    startDate: "2026-11-01",
    endDate: "2027-01-31",
    scope: "Research and programme development for a proposed convening.",
    agreementStatus: "Engagement letter draft",
    policyAcks: ["Rules of Engagement", "Confidentiality Policy"],
    accessLevel: "Project documents",
    status: "Draft — not confirmed",
    demo: true,
  },
  {
    personName: "Demonstration record — supplier",
    category: "Supplier",
    projectName: "TEDx Countdown",
    role: "Technical production supplier (demonstration)",
    reportingTo: "Director of Operations & Event Production",
    startDate: "2026-12-01",
    endDate: "2026-12-15",
    scope: "Audio and projection provision for a proposed event.",
    agreementStatus: "Quotation only — no agreement",
    policyAcks: ["Health and Safety Policy"],
    accessLevel: "No repository access",
    status: "Quotation stage",
    demo: true,
  },
];

export const seedAnnouncements = [
  {
    title: "The institutional repository is now live",
    body:
      "The Knowledge Hub has been populated with the organisation's foundational documents, the Rules of Engagement, proposed policies, operating procedures and the initial event archive. Draft records are clearly marked and remain under review.",
    category: "Platform",
    author: "Knowledge Hub Administration",
    pinned: true,
  },
  {
    title: "Policy review cycle — drafts awaiting management approval",
    body:
      "The policies and standard operating procedures marked DRAFT | PENDING MANAGEMENT APPROVAL require review before they are treated as adopted. Reviewers can record a decision against a specific version from the document page.",
    category: "Governance",
    author: "Knowledge Hub Administration",
    pinned: false,
  },
  {
    title: "Project archives need close-out",
    body:
      "Completed and active projects should have their close-out records, lessons learned and final assets lodged in the archive. Use the project page to see which archive sections remain incomplete.",
    category: "Projects",
    author: "Knowledge Hub Administration",
    pinned: false,
  },
];
