import type { SeedDocument } from "./seedDocs";

const DRAFT = "DRAFT | PENDING MANAGEMENT APPROVAL";

type Draft = Omit<
  SeedDocument,
  | "category"
  | "status"
  | "owner"
  | "department"
  | "fileFormat"
  | "retentionCategory"
  | "classification"
  | "retentionYears"
  | "version"
  | "requiresAck"
> & {
  subcategory: string;
  owner?: string;
  department?: string;
  classification?: SeedDocument["classification"];
  retentionYears?: number;
  version?: string;
  requiresAck?: boolean;
};

function policy(d: Draft): SeedDocument {
  return {
    ...d,
    category: "policies",
    status: "draft",
    fileFormat: "PDF",
    owner: d.owner ?? "Director of Operations & Event Production",
    department: d.department ?? "Operations",
    retentionCategory: "Governance records",
    retentionYears: d.retentionYears ?? 7,
    reviewDate: d.reviewDate ?? "2027-03-31",
    version: d.version ?? "0.1",
    tags: d.tags ?? ["policy", "draft", d.subcategory.toLowerCase()],
    requiresAck: d.requiresAck ?? false,
    classification: d.classification ?? "internal",
    content: `> **${DRAFT}**\n\n${d.content}`,
  };
}

/**
 * Policies named in the institutional policy schedule that are not covered by
 * the initial ten policy drafts. All remain proposed until management approval.
 */
export const seedPolicyAdditions: SeedDocument[] = [
  policy({
    title: "Anti-Harassment and Non-Discrimination Policy",
    ref: "TGC-POL-015",
    subcategory: "People and conduct",
    description:
      "Proposed policy prohibiting harassment, bullying and discrimination across all engagements.",
    owner: "Founder & Chief Executive Officer",
    tags: ["policy", "harassment", "discrimination", "conduct", "draft"],
    content: `# Anti-Harassment and Non-Discrimination Policy

## Purpose

To state clearly that harassment, bullying and discrimination are not tolerated in any activity associated with The Gathering & Co., and to establish how concerns are raised and handled.

## Scope

Applies to personnel, collaborators, volunteers, consultants, suppliers, speakers, partners, guests and clients across events, offices, digital environments and related communication.

## Policy statements

- Everyone is entitled to work in an environment free from harassment, intimidation, bullying and unlawful discrimination.
- Prohibited conduct includes unwelcome physical contact, sexual advances, offensive remarks, demeaning behaviour, exclusion and retaliation.
- Concerns are handled with discretion, fairness and without retaliation against a person who raises them in good faith.
- Serious concerns may require immediate separation of the people involved and temporary changes to event duties while an assessment takes place.
- Where conduct may constitute a criminal offence, the organisation may advise the person affected to report it to the appropriate authority.

## Responsibilities

Leads and event managers must intervene when they witness prohibited conduct, record the concern and escalate it promptly. No manager should investigate a complaint in which they are personally involved.

## Raising a concern

Concerns may be raised with the relevant lead, the Director of Operations & Event Production or the Founder & Chief Executive Officer, or by writing to hello@thegatheringandco.online. The reporting route in the Complaints and Grievance Handling Procedure should be followed.

## Review

This policy is a draft. It requires management approval, legal review where appropriate and communication to all personnel before it can be treated as adopted.`,
  }),
  policy({
    title: "Child Protection Guidelines",
    ref: "TGC-POL-016",
    subcategory: "Safeguarding",
    description:
      "Proposed practical guidelines for protecting children and young people at events and in digital engagement.",
    owner: "Director of Operations & Event Production",
    tags: ["policy", "safeguarding", "children", "draft"],
    content: `# Child Protection Guidelines

## Purpose

To translate the organisation's safeguarding commitments into practical requirements for events and activities that involve children or young people.

## Scope

Applies to all personnel, collaborators, volunteers, suppliers and partners who may come into contact with anyone under 18, including in registration, photography, transport, mentoring and digital programming.

## Core requirements

1. No adult should be alone and out of sight with a child or vulnerable young person.
2. Private contact details should not be exchanged with a child or young person; communication should go through a parent, guardian or the responsible organisation.
3. Photography and filming require the consent arrangements in the Media and Photography Consent Guidance.
4. Registration should collect only the information needed for participation, consent and emergency contact.
5. Ratios of responsible adults to children must be agreed in the event plan and reflected in the risk assessment.
6. Any concern about a child's safety must be reported immediately to the designated safeguarding lead. If a child is in immediate danger, emergency services should be contacted first.

## Reporting

Concerns must be recorded factually, shared only with those who need to know, and handled under the Safeguarding Policy and Incident Reporting Procedure. Confidentiality must not delay an urgent safety response.

## Review

These guidelines are a draft and require management approval, safeguarding review and confirmation of the designated contacts before use.`,
  }),
  policy({
    title: "Gifts and Hospitality Policy",
    ref: "TGC-POL-017",
    subcategory: "Ethics and conduct",
    description:
      "Proposed rules for declaring and managing gifts, hospitality and personal interests involving suppliers and partners.",
    owner: "Founder & Chief Executive Officer",
    tags: ["policy", "gifts", "hospitality", "conflict of interest", "draft"],
    content: `# Gifts and Hospitality Policy

## Purpose

To prevent gifts, hospitality or personal interests from improperly influencing procurement, partnership, venue, supplier or client decisions.

## Scope

Applies to personnel, collaborators and volunteers involved in selecting suppliers, negotiating agreements, approving expenditure or representing the organisation with partners.

## Policy statements

- Gifts, hospitality, travel and entertainment offered because of an organisational role must be declared and recorded.
- No one may accept a gift or benefit that could reasonably be seen as an inducement to award work, inflate a budget or overlook a supplier failure.
- Modest hospitality may be accepted where refusal would cause genuine offence and where it is declared promptly; this does not authorise lavish entertainment or repeated benefits.
- Cash, cash equivalents, commissions, kickbacks and undisclosed payments are prohibited.
- A personal or financial interest in a supplier, venue, client or partner must be declared and the person must step back from the relevant decision.

## Procedure

Declare the offer to the Director of Operations & Event Production or Founder & Chief Executive Officer before accepting anything beyond trivial value. Declarations should record the donor, nature and approximate value, and the decision taken. Declarations are kept with the Conflict of Interest records.

## Review

This policy is a draft requiring management approval and confirmation of the declaration route and review authority.`,
  }),
  policy({
    title: "Financial Management Policy",
    ref: "TGC-POL-018",
    subcategory: "Finance",
    description:
      "Proposed policy for budgeting, approvals, payments, records and financial controls.",
    owner: "Finance and Administration",
    department: "Finance",
    classification: "confidential",
    tags: ["policy", "finance", "budget", "approval", "draft"],
    content: `# Financial Management Policy

## Purpose

To establish proportionate financial controls for a small organisation that delivers projects through a network of collaborators and suppliers.

## Scope

Applies to organisational, project and event budgets; commitments; payments; reimbursements; grant funds; sponsorship income and close-out reporting.

## Policy statements

- Every event or project should have a budget approved before commitments are made, except where an authorised person records a specific exception.
- Budgets distinguish proposed, approved, committed and actual expenditure. A proposal is not an approved budget.
- Purchase commitments and payments require approval from an authorised officer. The same person should not both initiate and approve a payment.
- Supporting documentation — quotation, invoice, receipt or agreement — must be retained with the financial record.
- Expenses are reimbursed only when approved in advance and supported by receipts, under the Financial Documentation SOP.
- Restricted funds must be used for the purposes agreed with the funder and reported against those purposes.
- Financial figures in the Knowledge Hub are only records of documentation; the platform is not an accounting ledger.

## Responsibilities

Project leads prepare and monitor budgets. The Finance and Administration function maintains records and payment status. The Founder & Chief Executive Officer approves at the level set by the delegation of authority, once confirmed.

## Review

This policy is a draft requiring management approval and confirmation of approval thresholds and delegated authorities.`,
  }),
  policy({
    title: "Procurement and Supplier Management Policy",
    ref: "TGC-POL-019",
    subcategory: "Finance",
    description:
      "Proposed policy for supplier selection, quotations, conflicts of interest and performance review.",
    owner: "Director of Operations & Event Production",
    tags: ["policy", "procurement", "suppliers", "draft"],
    content: `# Procurement and Supplier Management Policy

## Purpose

To obtain value for money, manage delivery risk and ensure supplier decisions are fair, documented and free from undeclared interests.

## Scope

Applies to venues, production suppliers, caterers, equipment providers, photographers, designers, security, transport and professional services.

## Policy statements

- Requirements should be defined before quotations are requested, including deliverables, timing, safety and insurance expectations.
- Proportionate competition is required: at least two comparable quotations for material purchases where practical, with the reason recorded if that is not possible.
- Supplier selection considers price, capability, reliability, compliance and safeguarding or data protection requirements, not price alone.
- Any personal relationship or interest in a supplier must be declared under the Conflict of Interest Policy.
- Agreements and purchase orders must be in writing before work begins, except for low-value incidental purchases approved under the Financial Management Policy.
- Supplier performance, incidents and unresolved issues should be recorded for future decisions.

## Responsibilities

The responsible event or project lead obtains and compares quotations, records the recommendation and monitors delivery. Approval follows the financial delegation in force.

## Review

This policy is a draft requiring management approval, confirmation of procurement thresholds and alignment with the Procurement and Supplier Management SOP.`,
  }),
  policy({
    title: "Risk Management Policy",
    ref: "TGC-POL-020",
    subcategory: "Operations",
    description:
      "Proposed framework for identifying, assessing, treating and reviewing event and organisational risks.",
    owner: "Director of Operations & Event Production",
    tags: ["policy", "risk", "events", "draft"],
    content: `# Risk Management Policy

## Purpose

To make risk assessment a routine part of planning rather than a document produced after decisions are made.

## Scope

Applies to organisational, financial, reputational, safeguarding, health and safety, data protection, partnership and delivery risks.

## Approach

Each event or project maintains a risk register recording the risk, likelihood, impact, owner, mitigation and residual position. Risks are reviewed at planning milestones and before delivery.

Priority should be given to risks that could cause serious harm to a person, irreparable reputational damage, loss of restricted data, or financial commitments the organisation cannot meet.

## Policy statements

- Significant risks must be escalated to the Director of Operations & Event Production or Founder & Chief Executive Officer.
- Health and safety, safeguarding and data protection risks require specific controls, not generic mitigation statements.
- Contingency arrangements should be proportionate and tested where practical.
- Incidents and near misses inform the next review.
- Insurance and contractual risk allocation should be considered before commitments are made; the existence of cover is not assumed unless confirmed.

## Responsibilities

The project lead owns the register. Functional leads own the risks in their area. Management reviews escalated risks and records decisions.

## Review

This policy is a draft requiring management approval and confirmation of the organisation's risk appetite and escalation levels.`,
  }),
  policy({
    title: "Whistleblowing and Reporting Concerns Procedure",
    ref: "TGC-POL-021",
    subcategory: "Ethics and conduct",
    description:
      "Proposed procedure for raising serious concerns confidentially and without retaliation.",
    owner: "Founder & Chief Executive Officer",
    tags: ["policy", "whistleblowing", "reporting", "draft"],
    content: `# Whistleblowing and Reporting Concerns Procedure

## Purpose

To allow anyone working with The Gathering & Co. to raise a serious concern without fear of retaliation, including where the concern involves someone senior.

## What can be reported

Suspected fraud, bribery, falsified records, undisclosed conflicts, safeguarding failures, serious health and safety risks, unlawful discrimination, misuse of personal data, or deliberate concealment of any of these.

## Routes

1. Raise the concern with the relevant lead or the Director of Operations & Event Production.
2. If the concern involves that person, or the reporter is not comfortable using that route, write to the Founder & Chief Executive Officer.
3. Concerns may also be sent to hello@thegatheringandco.online with a request for confidential handling.

## Handling

- Concerns are acknowledged, assessed and investigated proportionately.
- Information is shared only with those who need it for the assessment or investigation.
- Records are kept securely and separately from ordinary project files.
- A person raising a concern in good faith will not be subjected to retaliation, disadvantage or exclusion.
- The organisation will consider whether external advice or reporting is required, including to a regulator or the police.

## Limits

This procedure does not replace emergency services, statutory reporting duties or legal advice. It is a draft and requires management approval and confirmation of the confidential reporting mailbox and handling authority.`,
  }),
  policy({
    title: "Business Continuity Guidelines",
    ref: "TGC-POL-022",
    subcategory: "Operations",
    description:
      "Proposed arrangements for continuing critical operations during disruption and recovering institutional records.",
    owner: "Digital Systems & Technology",
    department: "Digital Systems & Technology",
    tags: ["policy", "continuity", "backup", "draft"],
    content: `# Business Continuity Guidelines

## Purpose

To reduce the risk that an event, loss of access, supplier failure or system outage prevents the organisation from meeting its commitments or preserving its records.

## Critical functions

- Delivery of live events and the safety of participants and personnel.
- Communication with clients, partners, suppliers and participants.
- Access to contracts, event plans and contact information.
- Preservation of financial and governance records.
- Access to the institutional document repository.

## Minimum arrangements

1. Maintain an up-to-date contact list for key personnel, venues, suppliers and partners, accessible to more than one authorised person.
2. Export the document register and retain it in a separate access-controlled location at agreed intervals.
3. Confirm who can act for each critical function if the usual lead is unavailable.
4. Keep offline copies of run-of-show, emergency contacts and key supplier details for live events.
5. Record system dependencies and the practical workaround if a system is unavailable.
6. Review arrangements after a disruption, near miss or major event.

## Record recovery

Recovery of institutional records takes priority over cosmetic restoration. Access must be restored through authorised accounts, with audit logging preserved where possible.

## Review

These guidelines are a draft. The backup frequency, recovery objectives and named continuity owner require management confirmation and a tested recovery exercise.`,
  }),
  policy({
    title: "Volunteer Management Guidelines",
    ref: "TGC-POL-023",
    subcategory: "People and engagement",
    description:
      "Proposed policy for recruiting, briefing, supporting and closing out volunteer participation.",
    owner: "Event Manager",
    tags: ["policy", "volunteers", "engagement", "draft"],
    content: `# Volunteer Management Guidelines

## Purpose

To ensure volunteers are engaged clearly, safely and consistently, and understand that participation is event-specific unless a separate written arrangement says otherwise.

## Engagement principles

- Volunteers are confirmed per event through a briefing that sets out shifts, responsibilities, reporting lines, conduct expectations and safety arrangements.
- Volunteer participation is unpaid unless a separate written arrangement provides otherwise. Reasonable agreed expenses may be reimbursed under the financial procedure.
- No volunteer should be asked to perform a role requiring professional certification, safeguarding authority or financial approval without the appropriate authorisation and checks.
- Volunteers receive access only to the event resources needed for their role, not to the wider institutional repository.
- Concerns, incidents and safeguarding matters are reported through the routes in the Safeguarding Policy and Incident Reporting Procedure.

## Before the event

Confirm identity and contact details, share the briefing, record policy acknowledgements, agree availability and explain what to bring. Minors require the additional child protection arrangements.

## After the event

Record attendance and any incidents, collect issued materials, confirm expenses, provide a debrief and update the engagement record. Access is removed or reviewed when the event ends.

## Review

These guidelines are a draft requiring management approval and alignment with the Volunteer Management SOP and Rules of Engagement.`,
  }),
  policy({
    title: "Collaborator Engagement Guidelines",
    ref: "TGC-POL-024",
    subcategory: "People and engagement",
    description:
      "Proposed policy for engaging project-based collaborators through written, scoped arrangements.",
    owner: "Director of Operations & Event Production",
    tags: ["policy", "collaborators", "engagement", "draft"],
    content: `# Collaborator Engagement Guidelines

## Purpose

To ensure project-based collaborators are engaged deliberately, with clear scope, deliverables, fees and reporting arrangements.

## Engagement principles

- Collaborators work project by project through a written engagement letter specifying scope, dates, deliverables, fees, payment terms and reporting arrangements.
- No work should begin until the engagement has been agreed in writing.
- The engagement letter determines ownership and permitted portfolio use of work created for a project, alongside any client agreement.
- Collaborators receive access only to the documentation, systems and project resources required for the assigned work.
- Confidentiality, data protection, safeguarding and conflict of interest requirements apply from the first conversation, and are confirmed in the engagement letter.
- Changes to scope, timing or fees must be agreed in writing before additional work is performed.

## Records

The engagement register records the person, category, project, role, reporting line, dates, agreement status, policy acknowledgements and access level. Personal information is limited to what is needed for the engagement.

## Ending an engagement

The collaborator should provide reasonable notice, return or transfer project materials, complete a handover and stop using institutional access. The organisation reviews access and outstanding obligations.

## Review

These guidelines are a draft requiring management approval and alignment with the Rules of Engagement and Collaborator Engagement SOP.`,
  }),
];
