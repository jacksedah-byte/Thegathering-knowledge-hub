import type { SeedDocument } from "./seedDocs";

const DRAFT = "DRAFT | PENDING MANAGEMENT APPROVAL";

type DraftPolicy = Omit<
  SeedDocument,
  | "category"
  | "status"
  | "owner"
  | "department"
  | "fileFormat"
  | "retentionCategory"
  | "classification"
> & {
  subcategory: string;
  owner?: string;
  department?: string;
  retentionCategory?: string;
  classification?: SeedDocument["classification"];
};

function policy(d: DraftPolicy): SeedDocument {
  return {
    category: "policies",
    status: "draft",
    fileFormat: "PDF",
    owner: d.owner ?? "Director of Operations & Event Production",
    department: d.department ?? "Operations",
    retentionCategory: d.retentionCategory ?? "Governance records",
    ...d,
    classification: d.classification ?? "internal",
  };
}

export const seedPolicies: SeedDocument[] = [
  policy({
    title: "Data Protection and Privacy Policy",
    ref: "TGC-POL-005",
    subcategory: "Data protection",
    description:
      "Proposed policy for personal data handling under Kenya's Data Protection Act, 2019.",
    owner: "Digital Systems & Technology",
    version: "0.2",
    retentionYears: 10,
    reviewDate: "2027-02-01",
    tags: ["data protection", "privacy", "personal data", "consent", "Kenya"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-012"],
    requiresAck: true,
    content: `# Data Protection and Privacy Policy

> ${DRAFT}

## Purpose

To set out how The Gathering & Co. collects, uses, stores, shares and disposes of personal information in line with Kenya's Data Protection Act, 2019 and applicable regulations.

## Scope

All personnel and systems that process personal data, including registration lists, speaker information, volunteer records, photographs, recordings and partner contact details.

## Principles

- **Lawful and transparent** — collect for a stated purpose and tell people what will happen to their data.
- **Purpose limitation** — use data only for the purpose for which it was collected.
- **Minimisation** — collect only what is needed. A field is not added merely because it is possible.
- **Accuracy** — correct inaccurate records on request.
- **Storage limitation** — retain only as long as required and then dispose of securely.
- **Integrity and confidentiality** — protect data with appropriate access, storage and transmission controls.

## Operational requirements

1. Guest and registration lists are held only in approved organisational systems.
2. Personal data is not copied to personal devices, accounts or messaging applications.
3. Photography and filming require appropriate consent and clear signage at events.
4. Sensitive records, including safeguarding and health information, are restricted to named individuals.
5. Data subject requests are routed to the organisation's designated contact and recorded.
6. A suspected data breach is reported immediately for assessment.

## Responsibilities

The system administrator maintains access controls. Project leads determine the minimum data needed for their activity. All personnel handle data in accordance with the Rules of Engagement.

## Review

This policy is proposed and requires management approval, including confirmation of the organisation's registration position and designated data protection contact.`,
  }),
  policy({
    title: "Confidentiality Policy",
    ref: "TGC-POL-006",
    subcategory: "Confidentiality",
    description:
      "Proposed policy governing confidential organisational, client and partner information.",
    version: "0.1",
    retentionYears: 10,
    reviewDate: "2027-02-01",
    tags: ["confidentiality", "NDA", "client information", "security"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-005", "TGC-POL-012"],
    requiresAck: true,
    content: `# Confidentiality Policy

> ${DRAFT}

## Purpose

To define what confidential information is, who may access it and how it must be handled.

## Scope

Information concerning clients, partners, guests, speakers, budgets, programmes, plans, suppliers and internal decisions, in any format.

## Requirements

1. Confidential information is used only for the purpose for which it was shared.
2. It is not disclosed to third parties without authorisation.
3. It is stored in the Knowledge Hub at the appropriate classification, not in personal storage.
4. It is not discussed in public settings or on social media.
5. Access is granted by role and project assignment and removed when the engagement ends.
6. Separate non-disclosure agreements may be required for particular projects.

## Exceptions

Disclosure may be required by law or by a regulator. Where disclosure is required, it should be recorded and limited to what is required.

Information that the organisation or client has formally published is no longer confidential.

## Breach

Suspected or actual disclosure is reported immediately to the project lead and the Director of Operations & Event Production. A record is created and access may be suspended while the matter is reviewed.

## Review

This policy is proposed and requires management approval.`,
  }),
  policy({
    title: "Safeguarding Policy",
    ref: "TGC-POL-007",
    subcategory: "Safeguarding",
    description:
      "Proposed safeguarding policy for events and activities involving children and vulnerable adults.",
    owner: "Director of Operations & Event Production",
    version: "0.1",
    retentionYears: 10,
    reviewDate: "2027-02-01",
    tags: ["safeguarding", "child protection", "vulnerable adults", "incidents"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-013"],
    requiresAck: true,
    content: `# Safeguarding Policy

> ${DRAFT}

## Purpose

To protect children and vulnerable adults who take part in, attend or are affected by The Gathering & Co.'s activities.

## Commitments

- A named safeguarding lead is identified for each event involving children or vulnerable adults.
- Personnel receive a safeguarding briefing before duties begin.
- Ratios of supervision are set according to the activity and age group.
- Physical environments allow supervision in sight of others.
- Photography and filming follow consent requirements.
- Concerns are reported immediately and recorded.

## Prohibited conduct

- Being alone and out of sight with a child or vulnerable adult.
- Exchanging private contact details with a child or vulnerable adult.
- Transporting a child or vulnerable adult without authorisation.
- Any form of physical, emotional or sexual abuse, neglect or exploitation.
- Dismissing or discouraging a concern.

## Reporting

Report immediately to the event's safeguarding lead or the Director of Operations & Event Production. Where a child or vulnerable adult is at immediate risk, contact the appropriate emergency or statutory authority first.

Reports are handled confidentially, shared only with those who need to act, and retained as restricted records.

## Review

This policy is proposed and requires management approval, including confirmation of the designated safeguarding lead and escalation contacts.`,
  }),
  policy({
    title: "Health and Safety Policy",
    ref: "TGC-POL-008",
    subcategory: "Health and safety",
    description:
      "Proposed arrangements for event health, safety, risk assessment and incident reporting.",
    owner: "Director of Operations & Event Production",
    version: "0.1",
    retentionYears: 7,
    reviewDate: "2027-03-01",
    tags: ["health and safety", "risk assessment", "incidents", "venue"],
    relatedRefs: ["TGC-POL-001", "TGC-OPS-002", "TGC-POL-013"],
    requiresAck: true,
    content: `# Health and Safety Policy

> ${DRAFT}

## Purpose

To protect personnel, guests, contractors and the public from harm during planning and delivery.

## Requirements

1. A risk assessment is completed for each event and reviewed as plans change.
2. Venue rules and capacities are confirmed in writing.
3. Emergency arrangements, assembly points and contacts are briefed to all personnel.
4. Suppliers provide evidence of required competence, insurance or certification where relevant.
5. First aid provision is agreed according to audience size and activity.
6. Hazards, near misses, injuries and incidents are reported immediately and recorded.
7. Working hours and rest arrangements are planned to avoid fatigue-related risk.

## Event-day practice

Complete a pre-opening walkthrough. Confirm exits, fire equipment, first aid and communications. Stop or modify an activity where a serious risk cannot be controlled.

## Reporting

Incident records go to the event lead within 24 hours and are retained with the project records. Serious incidents are escalated to the Founder & CEO.

## Review

This policy is proposed and requires management approval. It does not replace venue or statutory obligations.`,
  }),
  policy({
    title: "Conflict of Interest Policy",
    ref: "TGC-POL-009",
    subcategory: "Ethics",
    description:
      "Proposed policy for declaring personal and financial interests involving suppliers, venues and partners.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    version: "0.1",
    retentionYears: 10,
    reviewDate: "2027-03-01",
    tags: ["conflict of interest", "ethics", "suppliers", "gifts", "declaration"],
    relatedRefs: ["TGC-POL-001", "TGC-OPS-007"],
    requiresAck: true,
    content: `# Conflict of Interest Policy

> ${DRAFT}

## Purpose

To protect the integrity of procurement, partnerships and decision-making.

## Definition

A conflict of interest arises where a personal, financial or family interest could influence, or appear to influence, an organisational decision.

## Requirements

1. Declare any interest involving a supplier, venue, client, partner or candidate before a decision is made.
2. Do not participate in a decision where you have a material interest.
3. Do not accept commissions, payments, favours or hospitality that could influence a decision.
4. Offers of gifts or hospitality above a nominal value are recorded and referred to management.
5. Recruitment and engagement decisions are made on documented criteria.

## Register

Declarations are recorded in the conflict of interest register with the nature of the interest, the decision affected and the mitigation applied. The register is restricted to management.

## Review

This policy is proposed and requires management approval, including the threshold for reportable gifts and hospitality.`,
  }),
  policy({
    title: "Intellectual Property Policy",
    ref: "TGC-POL-010",
    subcategory: "Intellectual property",
    description:
      "Proposed policy for ownership, licensing and use of the organisation's creative and intellectual work.",
    owner: "Founder & Chief Executive Officer",
    department: "Executive",
    version: "0.2",
    retentionYears: 10,
    reviewDate: "2027-04-01",
    tags: ["intellectual property", "copyright", "licensing", "portfolio", "assets"],
    relatedRefs: ["TGC-POL-001", "TGC-OPS-005"],
    requiresAck: true,
    content: `# Intellectual Property Policy

> ${DRAFT}

## Purpose

To clarify ownership and permitted use of the organisation's creative and intellectual output.

## Categories of material

- **Organisation-owned** — created by The Gathering & Co. or its personnel within an engagement that assigns ownership to the organisation.
- **Client-owned** — created for a client where the agreement assigns ownership to the client.
- **Licensed** — used under a third-party licence, with conditions recorded.
- **Jointly developed** — shared with a partner under a written arrangement.

## Requirements

1. The ownership position is recorded in the engagement letter or client agreement before work begins.
2. Third-party assets have a recorded licence and permitted use.
3. Portfolio use requires publication, permission and appropriate credit.
4. Brand assets are used only in accordance with the brand guidance and are not altered.
5. Source files and approved final files are preserved in the IP archive.
6. Suspected infringement is reported to management.

## IP register

Each asset records its name, creator, creation date, related project, ownership classification, licence, usage restrictions, publication status, permission records and file locations.

## Review

This policy is proposed and requires management approval. It does not constitute legal advice on ownership or registrability.`,
  }),
  policy({
    title: "Media and Communications Policy",
    ref: "TGC-POL-011",
    subcategory: "Communications",
    description:
      "Proposed policy for public statements, media, social media and photography consent.",
    owner: "Communications and Marketing Lead",
    department: "Communications",
    version: "0.1",
    retentionYears: 7,
    reviewDate: "2027-03-01",
    tags: ["media", "communications", "press", "social media", "consent"],
    relatedRefs: ["TGC-POL-001", "TGC-COM-002"],
    requiresAck: true,
    content: `# Media and Communications Policy

> ${DRAFT}

## Purpose

To ensure the organisation speaks with one voice and protects guests, partners and clients.

## Authority

Only authorised individuals may speak to the press, issue statements or respond to media enquiries on behalf of The Gathering & Co. or its clients. Enquiries should be routed to the Communications Lead.

## Requirements

1. Approved organisational descriptions are used consistently.
2. Client and partner names are not used publicly without permission.
3. Programme details, speaker names and partner involvement are confirmed before release.
4. Photography and filming follow consent and signage requirements.
5. Social media posts must not reveal confidential plans, guest details or internal disagreements.
6. Crisis communications are coordinated by the Communications Lead and the Founder & CEO.
7. Media coverage is recorded in the project archive.

## Consent

Consent for photography or filming is collected where required and recorded. Consent for one event does not extend to future campaigns.

## Review

This policy is proposed and requires management approval.`,
  }),
  policy({
    title: "Information Security Policy",
    ref: "TGC-POL-012",
    subcategory: "Information security",
    description:
      "Proposed controls for accounts, access, devices, storage and incident response.",
    owner: "Digital Systems & Technology",
    department: "Digital Systems & Technology",
    version: "0.1",
    retentionYears: 7,
    reviewDate: "2027-02-01",
    tags: ["security", "access", "passwords", "devices", "incident"],
    relatedRefs: ["TGC-POL-003", "TGC-POL-005", "TGC-POL-006"],
    requiresAck: true,
    classification: "confidential",
    accessRoles: ["admin", "ceo", "ops", "lead"],
    content: `# Information Security Policy

> ${DRAFT}

## Purpose

To protect institutional systems, accounts and information from unauthorised access, loss or disclosure.

## Controls

- Access is granted by role and least privilege, and reviewed when engagements end.
- Accounts are individual. Shared credentials are not permitted.
- Multi-factor authentication is enabled where the system supports it.
- Administrative access is limited to named system administrators.
- Files are stored in approved systems; personal accounts and removable media are not used for institutional records.
- Systems are kept patched and supported.
- Access, permission changes and sensitive actions are logged.

## Handling incidents

Report suspected compromise, loss of a device, phishing or accidental disclosure immediately. The system administrator will contain access, preserve evidence and document the response. Affected individuals and partners are notified where appropriate.

## Backups and recovery

Institutional records are held in managed systems with provider-level backup. The organisation maintains an export of the document register and metadata so records can be recovered if infrastructure changes.

## Review

This policy is proposed and requires management approval.`,
  }),
  policy({
    title: "Complaints and Incident Reporting Procedure",
    ref: "TGC-POL-013",
    subcategory: "Reporting",
    description:
      "Proposed procedure for raising, recording, escalating and resolving complaints and incidents.",
    version: "0.1",
    retentionYears: 7,
    reviewDate: "2027-03-01",
    tags: ["complaints", "incidents", "escalation", "whistleblowing", "records"],
    relatedRefs: ["TGC-POL-001", "TGC-POL-007", "TGC-POL-008"],
    requiresAck: true,
    content: `# Complaints and Incident Reporting Procedure

> ${DRAFT}

## Purpose

To provide clear routes for raising concerns and to ensure incidents are recorded and acted upon.

## Raising a concern

Concerns may be raised with the relevant project lead, through hello@thegatheringandco.online, or directly with the Director of Operations & Event Production or the Founder & Chief Executive Officer.

## Immediate risks

Where there is an immediate risk to a person's safety, contact emergency services first, then notify the event lead.

## Recording

An incident record captures what happened, when, where, who was involved, who witnessed it, immediate action taken and follow-up required. Records involving safeguarding, health or personal data are restricted.

## Escalation

- Operational issues: event lead.
- Safeguarding or conduct: safeguarding lead and Director of Operations.
- Financial irregularity or suspected fraud: Founder & CEO.
- Data breach: system administrator and management.

## Resolution and learning

The responsible lead records the outcome, any corrective action and whether a policy or procedure needs revision. Lessons are considered at project close-out.

## Protection

Concerns raised in good faith will be handled confidentially and without retaliation.

## Review

This procedure is proposed and requires management approval, including named escalation contacts.`,
  }),
  policy({
    title: "Records Retention and Disposal Schedule",
    ref: "TGC-POL-014",
    subcategory: "Records governance",
    description:
      "Proposed retention periods by record category, with review, legal hold and disposal rules.",
    owner: "Digital Systems & Technology",
    department: "Operations",
    version: "0.2",
    retentionYears: 10,
    reviewDate: "2027-02-01",
    tags: ["retention", "disposal", "legal hold", "archive", "schedule"],
    relatedRefs: ["TGC-POL-003", "TGC-POL-004"],
    requiresAck: false,
    content: `# Records Retention and Disposal Schedule

> ${DRAFT} — periods require management and, where appropriate, legal confirmation.

## Principles

Retention periods are minimums, not automatic deletion dates. Records subject to litigation, investigation, audit, contractual commitments or a legal hold must not be disposed of.

## Proposed schedule

| Record category | Proposed minimum | Basis |
| --- | --- | --- |
| Governance records | 10 years | Institutional continuity |
| Financial records | 7 years | Audit and tax practice |
| Legal and contracts | 7 years after expiry | Contractual enforceability |
| Personnel and engagement | 7 years after end | Employment and engagement practice |
| Project and event records | 7 years | Reporting and funder requirements |
| Partnership records | 7 years | Relationship and reporting history |
| Intellectual property | Life of the asset | Ownership evidence |
| Communications records | 5 years | Reference and reputational |
| Administrative records | 5 years | Operational reference |
| Safeguarding and incident records | Per legal advice | Sensitivity and statutory duties |
| Historical archive | Permanent | Institutional memory |

## Disposal

Disposal requires a recorded review, confirmation that no hold applies, and approval by the records administrator. Disposal is logged. Archived records remain discoverable by authorised administrators.

## Review

The schedule is reviewed annually and whenever legal or contractual obligations change.`,
  }),
];
