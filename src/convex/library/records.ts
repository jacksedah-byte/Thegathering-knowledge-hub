/**
 * Expanded editions of the records, guidance, templates and demonstration
 * records (contracts, finance, events, partnerships, people, communications,
 * IP and templates). Demonstration records keep their DEMONSTRATION DATA label.
 */
const DRAFT = "> DRAFT | PENDING MANAGEMENT APPROVAL";
const DEMO = (what: string) => `> **DEMONSTRATION DATA.** ${what} It must be replaced with real, approved information before operational use.`;

/** Production notes shared by every branded template. */
const BRAND_NOTES = `## Production notes

- Start from the Letterhead (TGC-PACK-009) or the matching Knowledge Hub template, so the logo, contact block, centred circular-logo watermark and navy footer band are already in place.
- Montserrat throughout: navy (#1F3954) bold headings, ink body text, green (#33CC7A / #1A8F52) for labels and highlights.
- Every page carries the reference, version, classification and page number in the footer band.
- Replace everything in [square brackets]; delete instructions in italics before sending.
- Route for review in the Knowledge Hub before external use.`;

export const RECORDS_CONTENT: Record<string, string> = {
  /* Contracts (demonstration) -------------------------------------------- */
  "TGC-CON-001": `# Venue Agreement — Demonstration Record

${DEMO("This is a sample record for the contract register. It is not a real agreement and does not represent a real venue.")}

## Purpose of the record

Shows how venue agreements are documented in the contract register: counterparty, event, dates, obligations, signature status and supporting documents.

## What a venue agreement must cover

| Term | What to record |
| --- | --- |
| Parties | Venue's legal name and the signatory; The Gathering & Co. or the client |
| Event | Name, date(s), set-up and strike windows |
| Spaces | Rooms or areas hired, capacity for each layout |
| Price | Hire fee, catering minimums, deposits and payment schedule |
| Technical | Power, AV, rigging points, internet, stage |
| Accessibility | Step-free access, accessible toilets, parking |
| Safety | Evacuation plan, first aid, security, licences, insurance |
| Cancellation | Notice periods, charges, force majeure |
| Liability | Damage, indemnities and insurance requirements |
| Exclusivity | Mandatory suppliers, branding restrictions |

## Sample status

Draft — not executed. The register must never mark an agreement as executed without a signed copy on file.

## Checks before signature

Finance has approved the deposit; the Director of Operations has checked capacity and safety; insurance requirements are achievable; cancellation terms match the client agreement.`,

  "TGC-CON-002": `# Client Service Agreement — Demonstration Record

${DEMO("This is a sample client agreement record.")}

## What a client service agreement must cover

1. **Scope of services** — which of our services are included, and what is excluded.
2. **Deliverables and milestones** — concept note, programme, production plan, event day, reports.
3. **Fees and payment** — total fee, deposit, instalments, due dates, currency, tax.
4. **Client responsibilities** — approvals, information, speakers, branding, permits.
5. **Changes** — how scope changes are requested, priced and approved.
6. **Cancellation and postponement** — notice, charges and work already done.
7. **Intellectual property** — who owns concepts, designs, footage and reports.
8. **Confidentiality and data protection** — including personal data of guests.
9. **Liability and insurance.**
10. **Term, termination and governing law** (Kenya).

## Approval

Client agreements are approved and signed by the Founder & CEO or a delegate named in writing, before significant spend.`,

  "TGC-CON-003": `# Institutional Partnership MoU — Demonstration Record

${DEMO("This is a sample memorandum of understanding record.")}

## Purpose of an MoU

A memorandum of understanding records what two organisations intend to do together, when the relationship is collaborative rather than a purchase of services.

## Typical contents

- Background and shared objectives.
- What each party will contribute (for example venue, convening power, content, communications, funding).
- Brand use: how each party may use the other's name and logo, and approval of materials.
- Governance: named contacts and how decisions are made.
- Duration, review and how either party may end the MoU.
- Whether the MoU is legally binding [usually not, except confidentiality and IP clauses].

## Sample status

Draft for discussion. Not signed.`,

  "TGC-CON-004": `# Speaker Release Form — Demonstration Record

${DEMO("This is a sample speaker release record.")}

## What the release covers

| Item | Detail |
| --- | --- |
| Recording | Permission to photograph, film and record the session |
| Use | Website, social media, reports, partner and sponsor reporting, archives |
| Licensed formats | For TEDx events, TED's speaker release must also be used |
| Materials | Permission to share slides, with any restrictions |
| Biography and photograph | Approval of the version used in promotion |
| Travel and expenses | What is covered, if anything |
| Conduct | Agreement to the Code of Conduct and the event's guidance |

## Practice

Releases are collected before the event, filed against the event, and checked before any recording is published.`,

  /* Finance -------------------------------------------------------------- */
  "TGC-FIN-001": `# Financial Records Register — Structure and Guidance

${DRAFT}

## Purpose

The financial records register in the Knowledge Hub lists the financial documents for every project, so that budgets, commitments, income and payments can be traced and audited.

## Register fields

| Field | Meaning |
| --- | --- |
| Reference | Hub reference for the record |
| Project | The project or event it relates to |
| Financial year | The year the transaction falls in |
| Record type | Budget, quotation, purchase order, invoice issued, invoice received, receipt, payment, expense claim, report |
| Counterparty | Client, sponsor, funder, supplier or collaborator |
| Amount and currency | As shown on the document |
| Funding source | Client fee, sponsorship, grant, ticketing, own funds |
| Budget category | The budget line it is charged to |
| Payment status | Unpaid, part paid, paid, overdue, cancelled |
| Approval status | Pending, approved, rejected |
| Responsible person | Who owns the record |

## Rules

- Every row links to the source document.
- Amounts are entered exactly as on the document; corrections create a new version.
- Financial records are restricted and visible only to Finance & Administration and leadership.
- The register is reconciled with the Finance & Accounting System monthly.`,

  "TGC-FIN-002": `# Grant Documentation Checklist

${DRAFT}

## Before applying

- [ ] Funding opportunity recorded in the Funding Opportunity Register
- [ ] Eligibility confirmed against the funder's criteria
- [ ] Approval to apply from the Founder & CEO
- [ ] Registration documents, profile and track record ready
- [ ] Budget prepared on the funder's template
- [ ] Letters of support requested

## Submission

- [ ] Final application, budget and annexes saved in the Hub
- [ ] Submission confirmation saved
- [ ] Deadline and contact recorded

## On award

- [ ] Grant agreement signed and filed
- [ ] Reporting dates, conditions and branding requirements recorded
- [ ] Separate budget tracking set up
- [ ] Bank details and payment schedule confirmed

## During and after

- [ ] Spending tracked against the grant budget with receipts
- [ ] Interim and final reports submitted on time
- [ ] Records kept for the period the funder requires`,

  "TGC-FIN-003": `# Expense Approval Reference

${DRAFT}

## Quick reference

| Question | Answer |
| --- | --- |
| Do I need approval before spending? | Yes, always, from your project lead |
| What do I need to claim? | An expense claim form and an original or clear photographed receipt |
| When should I claim? | Within [14] days of spending |
| What is reimbursed? | Approved, necessary costs for our work |
| What is not reimbursed? | Alcohol, fines, personal items, unapproved travel upgrades, anything without a receipt |
| How am I paid? | M-Pesa or bank transfer within [the agreed period] |

## Approval levels

Project lead up to KES [amount]; Director of Operations up to KES [amount]; Founder & CEO above that.

## Transport and meals

[Set the standard allowances for transport and meals on event days, if any.]`,

  /* Events (demonstration) ---------------------------------------------------- */
  "TGC-EVT-001": `# FuckUp Nights Nairobi — Concept Note (Working Draft)

${DEMO("Working concept note, not an approved plan or confirmed licence arrangement.")}

## The idea

FuckUp Nights is a global movement in which entrepreneurs, professionals and creatives share honest stories of failure and what they learned. FuckUp Nights Nairobi would bring the format to Nairobi under licence. Status: in development.

## Purpose

To normalise honest conversation about failure, resilience and learning, and to build a community that supports people taking risks.

## Format

An evening event: three or four speakers, about seven minutes each with images, followed by questions and networking. Licensor rules apply to format, naming and branding.

## Audience

Founders, professionals, creatives, students and supporters of entrepreneurship in Nairobi.

## To confirm

Licence terms; venue; partners; ticketing or free entry; speaker curation and support; safeguarding of speakers sharing personal stories; photography consent.

## Risks

Speakers withdrawing; sensitive disclosures; licence compliance; audience development for a first edition.`,

  "TGC-EVT-002": `# TEDx Countdown — Production Planning Notes

${DEMO("Working planning notes, not an approved production plan or a confirmed licence event.")}

## Context

TEDx Countdown is a proposed climate-focused event on innovation, policy and sustainability, organised under licence from TED. Status: proposed.

## Production structure

1. Programme and speaker running order, within TEDx rules on talk length and content.
2. Technical requirements: audio, projection, recording to TEDx standards, livestream if permitted.
3. Stage and venue layout, including accessibility routes.
4. Crew and volunteer deployment with reporting lines.
5. Supplier schedule and load-in and load-out windows.
6. Emergency arrangements and escalation contacts.

## Editorial considerations

TEDx and Countdown brand rules apply to naming, assets and session formats. No sponsor may influence content. Approval for public communication sits with the licence holder and the Communications Lead.

## Risks recorded

Speaker readiness; recording consent; venue capacity; technical failure; climate-related travel disruption; licence compliance.

## Status

Under review. Production plans require sign-off before supplier commitments.`,

  "TGC-EVT-003": `# Gathering Summit — Concept Note (Working Draft)

${DEMO("Working concept note for the proposed flagship platform; not an approved plan.")}

## The idea

The Gathering Summit is our proposed flagship convening for people shaping institutions, enterprise, leadership and the future. Status: in development.

## Proposed structure

Four rooms, each a strand of the programme:

| Room | Focus |
| --- | --- |
| Power Room | Leadership, governance and institutions |
| Intelligence Room | Technology, research and emerging ideas |
| Enterprise Room | Business, investment and opportunity |
| Human Futures Room | Society, culture and communities |

## Purpose

To create a recurring, high-quality convening that brings different sectors into the same room, and leaves behind relationships, ideas and commitments.

## To develop

Audience and scale; venue options; partners and sponsors; programme curation; ticketing model; communications; budget and funding model; measures of success.`,

  "TGC-EVT-004": `# Generation Mental Health Conference — Close-Out Notes

${DEMO("Sample close-out structure. Published facts: hosted and delivered by The Gathering & Co.; 300+ participants from 25+ countries. Any other detail must be confirmed.")}

## Close-out structure

1. **Summary** — purpose, dates, format and headline figures (300+ participants, 25+ countries).
2. **Programme delivered** — sessions, speakers and partners [to confirm].
3. **Operations** — what worked and what did not.
4. **Communications** — reach and coverage [to confirm, with sources].
5. **Finance** — budget versus actual [restricted].
6. **Safeguarding and wellbeing** — arrangements for a mental health topic, including signposting to support.
7. **Lessons learned.**
8. **Outstanding obligations.**

## Note

Topics involving mental health need care: content warnings, access to support, and sensitive handling of personal stories and data.`,

  "TGC-EVT-005": `# Africa Childcare Forum 2026 — Operations Brief

${DEMO("Sample operations brief. Published facts: social media and live communications by The Gathering & Co., Mombasa, 13–15 October 2026.")}

## Our role

Social media and live communications for the forum.

## Operations brief structure

1. Content plan before, during and after the forum.
2. Live coverage roles: posting, photography, video, monitoring.
3. Approvals: who signs off posts, and how quickly.
4. Brand: the forum's brand rules and partner mentions.
5. Consent: photography and child-focused content rules (the topic is childcare; extra care applies to images of children).
6. Reporting: reach and engagement, with sources.

## Status

Sample structure for the archive.`,

  /* Partnerships ---------------------------------------------------------- */
  "TGC-PAR-001": `# Institutional Capability Statement

${DEMO("Structure of the capability statement. The live version is generated on the website at /capability-statement from approved content.")}

## Contents of a capability statement

1. **Who we are** — from the Organisational Profile.
2. **Core capabilities** — our seven services, with one line each.
3. **Track record** — 600+ attendees, 70+ volunteers, 25+ countries; selected work as published.
4. **How we work** — the six-stage delivery cycle.
5. **Leadership** — the three confirmed leaders.
6. **Why work with us** — one team from first idea to final report.
7. **Contact** — hello@ and partnerships@.

## Rules

Only figures and clients on file; tailor the services section to the reader; route for review before sending.`,

  "TGC-PAR-002": `# Funding Opportunity Register — Guidance

${DRAFT}

## Purpose

The Funding Opportunity Register tracks grants, prizes and funding calls we might pursue, so that decisions are deliberate and nothing misses a deadline.

## Fields

Reference; funder; programme; description; eligibility; amount range; geographic scope; deadline; required documentation; status (identified, assessing, preparing, submitted, awarded, declined, not pursued); owner; next action; outcome; lessons learned; linked documents.

## Process

1. Record each opportunity as it is found.
2. Assess fit using the Funding Opportunity Assessment template.
3. Decide to pursue or not, and record why.
4. Prepare using the Grant Documentation Checklist.
5. Record the outcome and lessons, whatever the result.

## Review

The register is reviewed monthly by the Head of Partnerships & Sponsorships.`,

  "TGC-PAR-003": `# Institutional Information Pack — Structure

${DRAFT}

## Purpose

The information pack is what we send to people joining us in any capacity: team members, collaborators and volunteers. The current pack has twenty documents in four folders, all in the brand design.

## Contents

| Folder | Documents |
| --- | --- |
| 1 Read first | Welcome guide; company information deck; company overview; systems onboarding deck; brand essentials; event day guide |
| 2 Policies | Rules of engagement; code of conduct and safeguarding; team data protection notice; systems and acceptable use policy |
| 3 Sign and return | Confidentiality and NDA; engagement letter; volunteer agreement; collaborator details form; media consent form; policy acknowledgement; onboarding checklist |
| 4 Templates | Invitation letter; letterhead; collaborator invoice template |

Every document is held in the Knowledge Hub under the Onboarding pack collection (TGC-PACK-001 to TGC-PACK-020) with its original file.

## How to send it

Send the invitation letter with the pack. Tell the recipient which documents to sign for their role. Track returns with the onboarding checklist and record acknowledgements in the Hub.`,

  /* People --------------------------------------------------------------- */
  "TGC-PPL-001": `# Role Description — Event Manager

${DRAFT}

| | |
| --- | --- |
| **Reports to** | Project Director, or the Director of Operations & Event Production |
| **Engagement** | Project-based |
| **Location** | Nairobi and event locations |

## Purpose of the role

Leads the operational delivery of an event, turning the approved plan into a gathering that runs safely, on time and on budget.

## Responsibilities

- Own the production plan, run of show and supplier schedule.
- Coordinate venues, suppliers, logistics and accreditation.
- Recruit, brief and deploy volunteers with the volunteer leads.
- Hold the risk register and the safety and safeguarding arrangements on site.
- Run the event-day production desk and manage changes.
- Lead load-in, rehearsal and load-out.
- Contribute to the close-out report and lessons learned.

## What you bring

Experience running events or live productions; calm under pressure; organised, with clear written communication; comfortable leading teams and holding suppliers to what was agreed; available for long event days.

## Working with us

Engaged under an engagement letter, with the NDA, policy acknowledgement and onboarding pack.`,

  "TGC-PPL-002": `# Volunteer Briefing — Event Operations

${DRAFT}

## Welcome

Thank you for supporting this event. This briefing sets out what is expected, how the day will run and how to raise a concern. Read it with the Event Day Guide (TGC-PACK-020) and the Rules of Engagement.

## Your assignment

Your event, role, reporting lead, shift times and check-in point are confirmed in your assignment record. Volunteering is event-specific and unpaid unless a separate written arrangement states otherwise.

## Before the day

- Read the event information and your role description.
- Save your lead's number and join the event channel.
- Plan your journey to arrive before your call time.
- Bring your ID, a charged phone and anything listed in the brief.

## On the day

- Sign in with your lead and collect your badge.
- Join the team briefing; note the exits, assembly point and first aid.
- Stay at your post unless your lead moves you; agree breaks with them.
- Greet guests warmly and find someone who can help if you cannot.

## Conduct

Treat guests, colleagues, partners and suppliers with respect. Arrive on time and stay contactable. Follow instructions from your lead. Do not drink alcohol or use other substances while on duty.

## Safeguarding

Do not be alone and out of sight with a child or vulnerable adult. Do not exchange private contact details with them. Report any concern immediately to the safeguarding contact.

## Data and confidentiality

Use guest and registration information only for your task. Do not photograph lists, copy data to a personal device or discuss guests outside the team.

## Health and safety

Follow venue rules, know your nearest exit and report hazards or injuries immediately. Emergency services: 999 or 112.

## Raising a concern

Speak to your lead, or email hello@thegatheringandco.online. Concerns raised in good faith are handled fairly and confidentially.

## Acknowledgement

Please acknowledge this briefing before your shift.`,

  "TGC-PPL-003": `# Engagement Records — Access and Retention Guidance

${DRAFT}

## What an engagement record contains

Engagement letter or volunteer agreement; collaborator details form; NDA; media consent; policy acknowledgement and declarations; system access approvals; invoices and payments; performance notes; handover report.

## Access

Engagement records are restricted. They are visible to the person's lead, the Director of Operations, Finance & Administration for payment details, and the Founder & CEO. The person may ask to see their own record.

## Retention

Seven years after the engagement ends, except: applications not progressed, [12 months]; emergency contact and event needs, until the end of the engagement; media consent, for as long as images are used.

## Updating

People tell us when their details change; the record is updated and the old details deleted.`,

  /* Communications ---------------------------------------------------------- */
  "TGC-COM-001": `# Brand Identity Guidelines

The full guide is the Brand Essentials document in the information pack (TGC-PACK-019). This record summarises it.

## Name and line

Write our name as **The Gathering & Co.**, with the ampersand and the full stop. Our line is **Good things happen when people come together.**

## Logos

| Version | Use |
| --- | --- |
| Horizontal, navy | Default on light backgrounds |
| Horizontal, white and green | On navy or dark photographs |
| Circular, navy | Square spaces, stamps, document watermarks |
| Circular, white and green | Profile pictures and dark backgrounds |

Use the supplied files only. Leave clear space around the logo. Never stretch, recolour, rotate, crop, add effects or retype the name.

## Colours

| Colour | Hex | Use |
| --- | --- | --- |
| Navy | #1F3954 | Main colour: headings, panels, backgrounds |
| Green | #33CC7A | Accent: highlights, icons, lines |
| Deep navy | #172C42 | Darker panels and covers |
| Dark green | #1A8F52 | Green text on light backgrounds |
| Paper | #FAF6F0 | Warm page background |
| Sand | #EFE7DC | Soft panels |
| Ink | #1B1411 | Body text |

## Typeface

Montserrat for everything: Bold for headings, ExtraBold capitals for labels, Regular for body text, SemiBold for emphasis. Arial where Montserrat is unavailable.

## Documents

Letterhead header with the horizontal logo and contact block; green rule; the circular logo as a faint centred watermark; navy footer band with a green edge carrying the line, document label and page number.

## Voice

Warm, clear, confident and purposeful. Real figures only.`,

  "TGC-COM-002": `# Media and Photography Consent Guidance

${DRAFT}

## Why consent matters

Images of people are personal data. We photograph and film our gatherings to document them and show our work, so we need to know how people are happy for images of them to be used.

## Team, collaborators and volunteers

Collect the Photo, Video and Media Consent Form (TGC-PACK-016) at onboarding. It records each use the person agrees to and how to withdraw.

## Guests

- State on registration pages and at the entrance that the event is photographed and filmed.
- Offer a clear way to opt out, such as a lanyard colour or sticker, where the event allows.
- Remove images on request.

## Speakers

Collect a speaker release before the event; for TEDx, use TED's release as well.

## Children

Photograph children only with parent or guardian consent and where the brief allows. Do not publish names alongside images of children.

## Using images

Check consent before publishing; credit the photographer; store images in the Brand & Marketing OS with the consent record.`,

  /* Intellectual property -------------------------------------------------- */
  "TGC-IP-001": `# Intellectual Property Register — Guidance

${DRAFT}

## Purpose

The IP register records our creative assets and who owns them, so we can prove ownership, respect licences and use assets with confidence.

## Fields

Reference; name; asset type (logo, design, photograph, video, deck, template, system, event property); creator; creation date; project; ownership (ours, client, joint, licensed, third party); copyright notice; licence; usage restrictions; publication status; permission status; source file; final file; linked documents.

## What to register

Our brand assets and event properties; systems and templates; commissioned photography, video and design; licences we hold (TEDx, FuckUp Nights, fonts, stock); permissions from partners to use their marks.

## When

When an asset is created, commissioned or licensed, and when its status changes.`,

  "TGC-IP-002": `# Asset Ownership and Portfolio Use Guidance

${DRAFT}

## Who owns work created for a project

Unless the engagement letter or client agreement says otherwise, work created for a project belongs to The Gathering & Co. or the client, as agreed for that project.

## Portfolio use

Collaborators may show work in a portfolio when the work is public, permission has been given, the work is credited appropriately, and no confidential information is shown.

## Requesting permission

Email the project lead with the work, where it will be shown and the credit line. Permission is recorded in the IP register.

## Licensed and partner material

Licensed formats and partner brands belong to their owners. Never use them in a portfolio in a way that suggests endorsement.`,

  /* Templates -------------------------------------------------------------- */
  "TGC-TPL-001": `# Company Profile Template

> Template. Replace every placeholder. Do not include clients, figures or partnerships that are not supported by approved records.

## Cover

Navy cover with the white-and-green horizontal logo, the circular logo as a large faint mark, the title "Company Profile", the reader's organisation, the date and the classification.

## Sections

1. **Who we are** — the approved description from TGC-GOV-001.
2. **What we do** — the services most relevant to the reader, one line each.
3. **Track record** — 600+ attendees, 70+ volunteers, 25+ countries.
4. **Selected work** — only work on file and published.
5. **Our platforms** — with their current status.
6. **How we work** — the six-stage delivery cycle.
7. **Leadership** — confirmed leaders only.
8. **Contact** — hello@thegatheringandco.online · partnerships@thegatheringandco.online.

${BRAND_NOTES}`,

  "TGC-TPL-002": `# Event Concept Note Template

> Template for TGC-OPS-001, step 3.

## Header

Event name · reference · version · classification: confidential · owner · date.

## Sections

1. **Purpose** — why this gathering should exist; what it must achieve.
2. **Audience** — who, how many, and how we will reach them.
3. **Format and experience** — type, length, setting and the guest journey.
4. **Programme outline** — strands, sessions and the kinds of speakers.
5. **Partners and licences** — who we would work with; any licensor approvals.
6. **Delivery requirements** — venue, production, people.
7. **Indicative budget and funding model.**
8. **Timeline** — key milestones.
9. **Risks** — the main risks and how they would be managed.
10. **Measures of success.**
11. **Decision requested.**

${BRAND_NOTES}`,

  "TGC-TPL-003": `# Event Proposal Template

> Template for client or partner proposals.

## Sections

1. **Cover letter** — on the letterhead, addressed to the decision-maker.
2. **Understanding of the brief** — the client's objectives in their words.
3. **Our approach** — the concept and why it fits.
4. **Programme and experience.**
5. **Scope of services** — what is included and excluded.
6. **Timeline and milestones.**
7. **Team** — confirmed people and roles.
8. **Investment** — fees, payment schedule and assumptions.
9. **Why The Gathering & Co.** — track record on file only.
10. **Next steps and validity.**

${BRAND_NOTES}`,

  "TGC-TPL-004": `# Project Budget Template

> Template. The live version is a spreadsheet; this record describes its structure.

## Structure

| Section | Lines |
| --- | --- |
| Income | Client fee; sponsorship (cash); sponsorship (in kind); grants; ticketing; other |
| Venue | Hire; catering; security; cleaning |
| Production | Staging; AV; lighting; décor; furniture; power; internet |
| People | Collaborator fees; volunteer support; crew |
| Programme | Speaker travel, accommodation and honoraria |
| Communications | Design; printing; advertising; photography and video |
| Logistics | Transport; accreditation; signage; insurance |
| Administration | Licences; bank charges; contingency ([10%]) |

## Columns

Budget; committed; actual; variance; budget owner; notes.

${BRAND_NOTES}`,

  "TGC-TPL-005": `# Partnership Proposal Template

## Sections

1. **Opening** — why we are approaching this partner.
2. **The opportunity** — the event or platform and its purpose.
3. **Shared objectives.**
4. **What we propose together** — the partnership model.
5. **What each side contributes.**
6. **Brand and visibility** — how each side is recognised.
7. **Governance** — contacts and decision-making.
8. **Timeline.**
9. **Next steps.**

${BRAND_NOTES}`,

  "TGC-TPL-006": `# Sponsorship Proposal Template

## Sections

1. **The event** — purpose, audience and date.
2. **Audience profile** — real figures only, with sources.
3. **Why sponsor** — the fit with the sponsor's aims.
4. **Sponsorship tiers** — benefits and investment for each.
5. **Bespoke opportunities.**
6. **Track record** — published figures and selected work.
7. **Reporting** — what the sponsor will receive after the event.
8. **Terms and next steps.**

The live sponsorship prospectus is generated on the website at /sponsorship-prospectus.

${BRAND_NOTES}`,

  "TGC-TPL-007": `# Engagement Letter Template

The issued template is the Engagement Letter in the information pack (TGC-PACK-007).

## Key terms table

Role; project or event; dates; location; scope of work; deliverables; reports to; fee; payment terms; expenses.

## Terms

Nature of the engagement (contract for services); how we work (rules of engagement); confidentiality; personal data; work you create; invoicing; changes and cancellation; ending the engagement; governing law (Kenya).

## Signatures

For The Gathering & Co. and the collaborator: signature, full name, title, date.

${BRAND_NOTES}`,

  "TGC-TPL-008": `# Volunteer Briefing Template

## Sections

1. Welcome and the purpose of the event.
2. Your role, shift, lead and check-in point.
3. Before the day: what to read and bring.
4. On the day: sign-in, briefing, breaks, meals.
5. Conduct and dress code.
6. Safety: exits, assembly point, first aid, emergency numbers.
7. Safeguarding and who to tell.
8. Data, confidentiality and photography.
9. Contacts.
10. Acknowledgement.

Pair it with the Event Day Guide (TGC-PACK-020) and the Volunteer Agreement (TGC-PACK-015).

${BRAND_NOTES}`,

  "TGC-TPL-009": `# Event Report Template

## Sections

1. **Summary** — the event in one page.
2. **Objectives and results** — each objective and whether it was met, with evidence.
3. **Attendance and reach** — figures with their sources.
4. **Programme delivered.**
5. **Partners and sponsors** — benefits delivered.
6. **Communications** — coverage and engagement.
7. **Operations** — what worked and what did not.
8. **Finance** — budget versus actual (restricted annex).
9. **Feedback** — guests, partners and team.
10. **Lessons and recommendations.**
11. **Annexes** — photographs, programme, coverage.

${BRAND_NOTES}`,

  "TGC-TPL-010": `# Lessons Learned Report Template

## Sections

| Section | Prompt |
| --- | --- |
| What we set out to do | Objectives and success measures |
| What happened | Brief account |
| What went well | And why, so we can repeat it |
| What did not go well | And why |
| What surprised us | Assumptions that turned out wrong |
| What we will change | Specific actions, owners and dates |
| What we will keep | Practices and suppliers to reuse |
| Templates to update | Which, and how |

Hold the debrief within [10] working days and file the report with the project.

${BRAND_NOTES}`,

  /* Archive samples -------------------------------------------------------- */
  "TGC-EVT-006": `# FuckUp Nights Nairobi — Previous Edition Concept Note (Archived Sample)

${DEMO("Archived sample showing how a superseded concept note is kept in the archive.")}

## Why this is archived

A concept note is archived when a newer version replaces it or when the edition it describes has closed. The archived copy keeps its original reference, version and approvals so the history can be followed.

## What the archive preserves

The original purpose, format and audience; the decision recorded at the time; the reason it was superseded; links to the current version.`,

  "TGC-PPL-004": `# Volunteer Briefing 2025 — Superseded (Archived Sample)

${DEMO("Archived sample of a superseded briefing.")}

## Why this is archived

The volunteer briefing has been replaced by the current version (TGC-PPL-002) and the Event Day Guide (TGC-PACK-020). This copy is kept so we can see what volunteers were told at the time.`,
};
