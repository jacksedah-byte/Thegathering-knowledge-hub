/** Expanded editions of the standard operating procedures TGC-OPS-001 to TGC-OPS-010. */
const DRAFT = "> DRAFT | PENDING MANAGEMENT APPROVAL";

const sop = (owner: string, when: string) => `| | |
| --- | --- |
| **Procedure owner** | ${owner} |
| **Applies when** | ${when} |
| **Records produced** | Listed under each step and filed in the project space |`;

export const OPERATIONS_CONTENT: Record<string, string> = {
  "TGC-OPS-001": `# Event Concept Development SOP

${DRAFT}

${sop("Founder & Chief Executive Officer, with the Programme Lead", "a new event, platform or commissioned project is being considered")}

## Purpose

To make sure every gathering starts with a clear reason, a defined audience and a realistic plan, and that the decision to proceed is taken deliberately and recorded.

## Steps

| # | Step | Output | Owner |
| --- | --- | --- | --- |
| 1 | Capture the idea or enquiry and the person proposing it | Entry in the GatherOS pipeline | Proposer |
| 2 | Discovery: objective, audience, context, stakeholders and what success looks like | Discovery notes | Programme Lead |
| 3 | Draft the concept note using the Event Concept Note template | Concept note v0.1 | Programme Lead |
| 4 | Outline format, programme, experience and indicative scale | Programme outline | Programme Lead |
| 5 | Prepare an indicative budget and funding model (commissioned, sponsored, ticketed, grant or mixed) | Indicative budget | Finance & Administration |
| 6 | Identify partners, licensors and approvals needed (for example TED or the FuckUp Nights licensor) | Partner and approvals list | Partnerships lead |
| 7 | List the main risks and how they would be managed | Initial risk list | Director of Operations |
| 8 | Submit the concept note in the Knowledge Hub for review | Submitted record | Programme Lead |
| 9 | Decision: proceed, revise or stop, recorded against the version | Approval record | Founder & CEO |
| 10 | If approved, open the project file and appoint the project lead | Project space | Director of Operations |

## Quality checks

- Is the purpose specific enough that we could tell afterwards whether it was achieved?
- Is the audience defined, and do we know how we will reach them?
- Is the budget realistic, with a contingency?
- Have we checked the brand and licence rules for any licensed format?

## Do not

Book venues, sign suppliers, announce publicly or approach sponsors with specific terms before the decision in step 9.`,

  "TGC-OPS-002": `# Event Planning and Production SOP

${DRAFT}

${sop("Director of Operations & Event Production", "an event has been approved to proceed")}

## Purpose

To turn an approved concept into an event that runs safely, on time and on budget, with every responsibility owned.

## Planning timeline (indicative for a mid-sized event)

| Weeks before | Milestones |
| --- | --- |
| 12+ | Project lead appointed; budget approved; venue shortlisted; responsibility matrix drafted |
| 10 | Venue contracted; key suppliers quoted; programme framework agreed |
| 8 | Speakers confirmed; registration opened; communications plan running; risk register drafted |
| 6 | Suppliers contracted; production plan v1; volunteer recruitment opened |
| 4 | Run of show draft; accreditation plan; safeguarding and safety arrangements confirmed |
| 2 | Final numbers to venue and caterers; briefing pack; volunteer briefing |
| 1 | Final run of show; technical rehearsal booked; contingency plans checked |
| 0 | Load-in, rehearsal, delivery, load-out |

## Core documents

Production plan; event budget; responsibility matrix; risk register; supplier schedule; run of show and cue sheets; accreditation list; volunteer assignment sheet; briefing pack; event day guide; contact sheet.

## Event day

1. Load-in against the supplier schedule; check every delivery.
2. Team briefing: roles, run of show, safety, safeguarding, emergency arrangements, contacts.
3. Technical rehearsal and walk-through.
4. Doors, delivery and live management from the production desk; changes logged.
5. Load-out, venue handback and a first quick debrief.

## Controls

- Every line in the budget has an owner; spend above the line needs approval.
- Every high risk has a control before the event goes ahead.
- Every supplier has a named contact and a confirmed arrival time.
- One person holds the master run of show; changes go through them.`,

  "TGC-OPS-003": `# Partnership Development SOP

${DRAFT}

${sop("Head of Partnerships & Sponsorships", "we approach, negotiate with or manage an institutional, community, media or venue partner")}

## Purpose

To build partnerships that are genuinely useful to both sides, documented clearly and managed well.

## Steps

| # | Step | Output |
| --- | --- | --- |
| 1 | Identify the partner and the value to both sides | Partner profile in GatherOS |
| 2 | Check for conflicts of interest and reputational risk | Note on the record |
| 3 | First conversation: listen, explore fit, agree next steps | Meeting brief and notes |
| 4 | Draft a partnership proposal or letter using the template | Proposal |
| 5 | Agree contributions on both sides, brand use and reporting | Agreed terms |
| 6 | Formalise in an MoU, letter or agreement, approved and signed | Signed agreement |
| 7 | Onboard: contacts, brand assets, timelines, approvals | Partner pack |
| 8 | Deliver what was promised; keep the partner informed | Updates |
| 9 | Report back after the event | Partner report |
| 10 | Review the relationship and plan what comes next | Relationship review |

## Principles

- Promise only what we can deliver, and deliver what we promise.
- Use partner logos only with permission and exactly as supplied.
- Keep the relationship record current so anyone can pick it up.`,

  "TGC-OPS-004": `# Sponsorship and Resource Mobilisation SOP

${DRAFT}

${sop("Head of Partnerships & Sponsorships", "we seek sponsorship, in-kind support, grants or other resources for an event or platform")}

## Purpose

To raise the resources our gatherings need in a way that is honest, well documented and good for sponsors.

## Steps

1. **Define the need** from the approved budget: cash, in-kind and the gap to fill.
2. **Build the offer**: sponsorship tiers and benefits in the Sponsorship Prospectus, based on real audience figures and only claims on file.
3. **Research prospects** whose aims fit the event; record them in the GatherOS pipeline.
4. **Approach** with a tailored proposal using the Sponsorship Proposal template.
5. **Negotiate** benefits, brand use, deliverables and payment terms; record changes.
6. **Contract** with a signed sponsorship agreement before announcing the sponsor.
7. **Invoice** promptly and track payment.
8. **Deliver benefits** and keep evidence (photographs, mentions, reports).
9. **Report** to the sponsor after the event.
10. **Thank and renew**: review and agree next steps.

For grants, use the Funding Opportunity Register and the Grant Documentation Checklist, and keep every submission and award document in the Hub.

## Integrity

No sponsor influences editorial content or speaker selection beyond what has been openly agreed. Benefits are never promised on audience figures we cannot evidence.`,

  "TGC-OPS-005": `# Collaborator Engagement SOP

${DRAFT}

${sop("Director of Operations & Event Production", "we engage a project-based collaborator, consultant or freelancer")}

## Steps

| # | Step | Record |
| --- | --- | --- |
| 1 | Confirm the need, budget line and role description | Role description |
| 2 | Recruit: advertise the opportunity on the website or approach known collaborators; review applications in the CMS | Application record |
| 3 | Select and agree terms | Notes of agreed terms |
| 4 | Send the invitation letter and information pack | Invitation letter |
| 5 | Issue the engagement letter for signature | Signed engagement letter |
| 6 | Collect the NDA, details form, media consent and policy acknowledgement | Signed documents |
| 7 | Request system access with the access request form | Approved request |
| 8 | Brief the collaborator and add them to the project channel | Briefing notes |
| 9 | Manage delivery: check-ins, feedback, approvals | Project file |
| 10 | Close: handover, access removed, invoice paid, debrief | Close-out entry |

The onboarding checklist (TGC-PACK-011) tracks steps 4 to 8.

## Rules

No work begins before step 5. Payment follows the engagement letter. Access is removed within [2] working days of the engagement ending.`,

  "TGC-OPS-006": `# Volunteer Management SOP

${DRAFT}

${sop("Event Manager", "an event needs volunteers")}

## Steps

1. **Plan** the number of volunteers, roles, shifts and supervision from the production plan.
2. **Recruit** through the website opportunity page and partner networks; review applications.
3. **Confirm** each volunteer with the Volunteer Agreement and media consent form.
4. **Assign** roles and shifts on the Volunteer Assignment Sheet.
5. **Brief** volunteers before the event, in person or online, using the volunteer briefing template and the Event Day Guide.
6. **Equip** them with badges, event wear, meals and water as agreed.
7. **Supervise** on the day through named leads; check in at the start and end of every shift.
8. **Thank** them personally and send certificates or references on request.
9. **Debrief** and record what to improve.
10. **Delete** volunteer personal data on schedule.

## Safety

Volunteers under 18 need a guardian's signature and close supervision. Every volunteer knows the safeguarding contact and the emergency arrangements.`,

  "TGC-OPS-007": `# Procurement and Supplier Management SOP

${DRAFT}

${sop("Director of Operations & Event Production, with Finance & Administration", "we buy goods or services for a project")}

## Steps

| # | Step | Record |
| --- | --- | --- |
| 1 | Write the specification from the production plan | Specification |
| 2 | Check the budget line and approval threshold | Budget reference |
| 3 | Request quotations (one, three, or three plus CEO approval, by value) | Quotations |
| 4 | Compare on quality, price, reliability, safety and references | Supplier Quotation Comparison |
| 5 | Declare and manage any conflicts of interest | Declaration |
| 6 | Approve the selection | Approval record |
| 7 | Contract with a purchase order or supplier agreement | PO or agreement |
| 8 | Confirm delivery details and contacts in the supplier schedule | Supplier schedule |
| 9 | Check delivery against the order on the day | Delivery note |
| 10 | Pay against a valid invoice and record the payment | Payment record |
| 11 | Rate the supplier after the event | Supplier rating |

## Rules

Verify bank or M-Pesa details by phone before the first payment. Never split purchases to avoid a threshold.`,

  "TGC-OPS-008": `# Financial Documentation SOP

${DRAFT}

${sop("Finance & Administration", "money is committed, received or paid for any project")}

## What must be filed for every project

| Record | When |
| --- | --- |
| Approved budget | Before commitments |
| Signed client, sponsor or grant agreements | On signature |
| Invoices issued and receipts of income | When issued or received |
| Supplier quotations, comparisons and approvals | Before purchase |
| Purchase orders and supplier agreements | On commitment |
| Supplier and collaborator invoices | On receipt |
| Proof of payment | On payment |
| Expense claims with receipts | Within [14] days of spend |
| Budget versus actual report | Within [30] days of the event |

## Steps

1. Create the project's finance folder and record in the Finance & Accounting System when the budget is approved.
2. Record every transaction with its reference, date, counterparty, amount and approver.
3. Reconcile weekly during delivery and at close-out.
4. Produce the financial close-out report.
5. File everything in the Hub as restricted records.

## Rules

No payment without an approved invoice; no reimbursement without a receipt; no record held only in personal email.`,

  "TGC-OPS-009": `# Event Close-Out and Reporting SOP

${DRAFT}

${sop("Project lead", "an event has been delivered")}

## Within 48 hours

- Thank guests, speakers, partners, sponsors, suppliers and volunteers.
- Secure photographs and video; check consent before use.
- Log incidents and complaints.

## Within 10 working days

| Task | Output |
| --- | --- |
| Team debrief: what worked, what to improve | Debrief notes |
| Partner and sponsor reports | Reports with evidence of benefits delivered |
| Supplier ratings | Ratings in GatherOS |
| Final attendance and engagement figures, with sources | Figures sheet |
| Media coverage collected | Coverage report |

## Within 30 days

| Task | Output |
| --- | --- |
| Financial close-out: budget versus actual | Financial close-out report |
| Final event report | Event Report |
| Lessons learned | Lessons Learned Report |
| Archive: final documents, assets, contacts, obligations | Complete project file |
| Personal data deleted from working folders | Confirmation |
| Access removed for those who no longer need it | Access register update |

## Archive checklist

Concept note, approvals, budget and actuals, contracts, run of show, risk register, incident log, attendance figures, reports, photography with consents, lessons learned, outstanding obligations.`,

  "TGC-OPS-010": `# Institutional Handover SOP

${DRAFT}

${sop("The person leaving a role, with their lead", "someone leaves a role, changes role, or ends an engagement")}

## Purpose

To make sure knowledge, responsibilities and access pass cleanly to someone else, and nothing is lost.

## The handover report

Using the Handover Report template, record:

1. Responsibilities and where each currently stands.
2. Open tasks, deadlines and decisions pending.
3. Key contacts and the state of each relationship.
4. Where the relevant records are in the Knowledge Hub and GatherOS.
5. Commitments made to clients, partners, suppliers or volunteers.
6. Risks and issues to watch.
7. Passwords and accounts to be transferred by the administrator (never written in the report).

## Steps

| # | Step | Owner |
| --- | --- | --- |
| 1 | Agree the handover date and the person receiving | Lead |
| 2 | Complete the handover report | Person leaving |
| 3 | Walk through it together | Both |
| 4 | Move any files held elsewhere into the Hub | Person leaving |
| 5 | Return equipment, badges and materials | Person leaving |
| 6 | Delete organisational and personal data from personal devices and confirm | Person leaving |
| 7 | Remove or change access across all systems | Digital Systems & Technology |
| 8 | Exit conversation and feedback | Lead |

Confidentiality obligations continue after the engagement ends, as set out in the NDA.`,
};
