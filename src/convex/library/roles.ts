/**
 * Role descriptions and terms of engagement for the roles that did not yet have them
 * (November 2026): the Advisory Board, the management team, the Founder & CEO, and the
 * Business Development, Social Media & Marketing and Personnel Management leads, plus
 * terms for core team members and collaborators. Branded files are generated in the Hub
 * when each document is approved.
 */
import type { AdditionDocument } from "./additions";

const EDITION = "2026.11.8";

const BASIS = `## Basis of engagement

The Gathering & Co. is primarily volunteer-based at present. Unless we agree otherwise with you in writing, this role is voluntary and unpaid. Any fees, stipends or other financial arrangements will be discussed and agreed in writing when we reach that stage.

Reasonable expenses approved in advance are reimbursed against receipts, under the Volunteer Expense Reimbursement Policy.`;

const STANDARDS = `## Standards that apply

Everyone in this role follows the Rules of Engagement, the Code of Conduct and Safeguarding Policy, and the confidentiality, data protection and other policies introduced during onboarding.

## Authority

The role holder may approve, sign and speak for the organisation only within the limits set for this role in the Roles, Responsibilities and Delegation of Authority Matrix. Anything beyond those limits goes to the person the role reports to.

## Review

This role description is reviewed every 12 months and whenever the role changes.`;

function role(p: {
  ref: string;
  title: string;
  department: string;
  reportsTo: string;
  level: string;
  hours: string;
  purpose: string;
  responsibilities: string[];
  profile: string[];
  works: string;
  measures: string[];
}): AdditionDocument {
  const content = `# Role Description — ${p.title}

## Role summary

| Item | Detail |
|---|---|
| Role | ${p.title} |
| Department or body | ${p.department} |
| Reports to | ${p.reportsTo} |
| Works closely with | ${p.works} |
| Level | ${p.level} |
| Time commitment | ${p.hours} |
| Place of work | Remote, with meetings and events in Nairobi as agreed |
| Basis | Voluntary and unpaid at present (see below) |

## Purpose of the role

${p.purpose}

## Main responsibilities

${p.responsibilities.map((r, i) => `${i + 1}. ${r}`).join("\n")}

## How success is measured

${p.measures.map((m) => `- ${m}`).join("\n")}

Targets are agreed with the person the role reports to after a baseline review.

## What we are looking for

${p.profile.map((m) => `- ${m}`).join("\n")}

${BASIS}

${STANDARDS}
`;
  return {
    ref: p.ref,
    title: `Role Description — ${p.title}`,
    category: "people",
    folder: "02",
    owner: "Founder & Chief Executive Officer",
    department: p.department,
    classification: "internal",
    approvalAuthority: "Founder & Chief Executive Officer",
    requiresAck: false,
    description: `Role description: purpose, responsibilities, measures, profile, authority and basis of engagement for the ${p.title}.`,
    content,
    fileFormat: "DOCX",
    files: [],
    edition: EDITION,
  };
}

const SIGN_BLOCK = (party: string) => `| ${party} | For The Gathering & Co. |
|---|---|
| Full name: [ ] | Name: [ ] |
| Role: [ ] | Title: [ ] |
| Signature: [ ] | Signature: [ ] |
| Date: [ ] | Date: [ ] |`;

function terms(p: { ref: string; title: string; department: string; description: string; content: string; classification?: "internal" | "confidential" }): AdditionDocument {
  return {
    ref: p.ref,
    title: p.title,
    category: "people",
    folder: "02",
    owner: "Founder & Chief Executive Officer",
    department: p.department,
    classification: p.classification ?? "confidential",
    approvalAuthority: "Founder & Chief Executive Officer",
    requiresAck: false,
    description: p.description,
    content: p.content,
    fileFormat: "DOCX",
    files: [],
    edition: EDITION,
  };
}

export const ROLE_ADDITIONS: AdditionDocument[] = [
  role({
    ref: "TGC-PPL-029",
    title: "Advisory Board Member",
    department: "Advisory Board",
    reportsTo: "Founder & Chief Executive Officer (through the Chair of the Advisory Board, once appointed)",
    works: "Founder & Chief Executive Officer; Steering Committee; heads of department when asked for advice",
    level: "Advisory (non-executive)",
    hours: "About [4 to 6] hours a month, including one board meeting a quarter",
    purpose: "Gives independent, expert advice that helps The Gathering & Co. make better decisions about strategy, partnerships, programmes and reputation. Advisers advise; they do not direct staff or volunteers or make decisions for the organisation.",
    responsibilities: [
      "Prepare for and take part in Advisory Board meetings, usually once a quarter.",
      "Give honest, independent advice on strategy, programmes, partnerships, funding and risk within your area of expertise.",
      "Open doors where appropriate: introductions to partners, sponsors, speakers and institutions, always declared and with consent.",
      "Act as an ambassador for the organisation and its gatherings, in line with our brand and communications rules.",
      "Review papers and plans when asked, and respond within agreed times.",
      "Declare any conflict of interest as soon as it arises and step back from related discussions.",
      "Keep everything learned through the Board confidential under the NDA and the Adviser Code.",
    ],
    measures: [
      "Attendance and preparation for Board meetings",
      "Quality and timeliness of advice given when asked",
      "Introductions and opportunities opened, where appropriate",
      "Conflicts declared promptly; confidentiality kept",
    ],
    profile: [
      "Recognised experience in a field relevant to our work: convening, events, communications, partnerships, governance, finance, law, youth or development.",
      "Independent judgement and willingness to challenge constructively.",
      "Commitment to our purpose: good things happen when people come together.",
      "Integrity and discretion.",
    ],
  }),
  terms({
    ref: "TGC-PPL-030",
    title: "Advisory Board Letter of Appointment and Terms of Engagement",
    department: "Advisory Board",
    description: "The letter that appoints an Advisory Board member, with the terms of engagement: term, duties, time, conduct, conflicts, confidentiality, ending the appointment and acceptance.",
    content: `# Advisory Board Letter of Appointment and Terms of Engagement

**Date:** [ ]

Dear [First name],

On behalf of The Gathering & Co., I am delighted to invite you to join our Advisory Board. This letter sets out the terms of your appointment. Please read it with the Advisory Board Terms of Reference and Adviser Code (TGC-GOV-014) and the Role Description — Advisory Board Member (TGC-PPL-029).

## 1. Appointment and term

You are appointed as a member of the Advisory Board from [start date] for an initial term of [two] years. The term may be renewed once by mutual agreement in writing.

## 2. Your role

The Advisory Board gives independent advice to the Founder & Chief Executive Officer and the Steering Committee. Advisers advise; you will not direct staff or volunteers, commit the organisation, or speak on its behalf unless asked to in writing.

## 3. Time commitment

We expect about [4 to 6] hours a month, including one meeting a quarter (online or in Nairobi) and short reviews of papers between meetings.

## 4. Basis of engagement

The Gathering & Co. is primarily volunteer-based at present. This appointment is voluntary and unpaid. Any fees or financial arrangements will be discussed and agreed separately in writing at a later stage. Reasonable expenses approved in advance are reimbursed against receipts.

## 5. Conduct and conflicts of interest

You agree to follow the Adviser Code, the Rules of Engagement and our Code of Conduct and Safeguarding Policy. You will complete the Acceptance of Appointment and Declaration of Interests (TGC-PPL-014) and update it whenever your interests change, and you will step back from any discussion in which you have a conflict.

## 6. Confidentiality and intellectual property

You remain bound by the Confidentiality, Non-Disclosure and Information Protection Agreement you have signed. Ideas and materials you contribute in your advisory role may be used by The Gathering & Co.; your own pre-existing work remains yours.

## 7. Use of your name

With your consent, we may list your name, photograph, title and short biography on our website and materials as a member of the Advisory Board. You may withdraw this consent at any time.

## 8. Ending the appointment

Either of us may end this appointment at any time with [30] days' written notice. We may end it at once if the Adviser Code or our policies are seriously breached. Your duty of confidentiality continues after the appointment ends.

We are glad to have your wisdom and experience with us.

Yours sincerely,

**[Name]**

Founder & Chief Executive Officer, The Gathering & Co.

## Acceptance

I accept appointment to the Advisory Board on the terms set out in this letter.

${SIGN_BLOCK("Adviser")}
`,
  }),
  terms({
    ref: "TGC-PPL-031",
    title: "Management Team Terms of Engagement",
    department: "Executive",
    description: "Terms of engagement for members of the management team (heads of department and leads): responsibilities as a team, decision-making, time, conduct, confidentiality, performance check-ins and ending the engagement, with acceptance.",
    content: `# Management Team Terms of Engagement

**Date:** [ ]

These terms apply to every member of the management team of The Gathering & Co.: the Founder & Chief Executive Officer, heads of department and leads. They sit alongside your Letter of Appointment and your role description.

## 1. Your appointment

| Item | Detail |
|---|---|
| Name | [Full name] |
| Role | [Role title] |
| Department | [Department] |
| Reports to | [Reports to] |
| Start date | [Start date] |
| Time commitment | About [8 to 12] hours a week, more in event weeks |

## 2. What the management team does together

- Sets and reviews the annual operating plan and departmental objectives with the Founder & CEO.
- Meets [every two weeks] to review delivery, risks, decisions and people.
- Makes sure every event, project and partnership has a named owner, a plan and a budget.
- Looks after the volunteers and collaborators in their departments: fair treatment, clear briefings, recognition.
- Keeps records in our shared systems up to date: decisions, risks, registers and documents.

## 3. Your responsibilities as a member

1. Lead your department or area as set out in your role description.
2. Take decisions only within the limits in the Roles, Responsibilities and Delegation of Authority Matrix; escalate anything beyond them.
3. Prepare for and attend management meetings, and report honestly on progress and problems.
4. Model our standards: punctuality, respect, inclusion, safeguarding and care for people's time.
5. Develop the people who work with you and plan for handover so nothing depends on one person.

## 4. Basis of engagement

The Gathering & Co. is primarily volunteer-based at present. Unless agreed otherwise in writing, this engagement is voluntary and unpaid. Any fees, stipends or other financial arrangements will be discussed and agreed separately in writing at a later stage. Reasonable expenses approved in advance are reimbursed against receipts.

## 5. Conduct, conflicts and confidentiality

You follow the Rules of Engagement, the Code of Conduct and Safeguarding Policy and our other policies. You declare conflicts of interest using the Acceptance of Appointment and Declaration of Interests. You remain bound by the Confidentiality, Non-Disclosure and Information Protection Agreement.

## 6. Check-ins and review

You will have a short check-in with the person you report to each month and a review of objectives every six months. Concerns on either side are raised early and handled fairly.

## 7. Ending the engagement

Either side may end this engagement with [30] days' written notice. Before leaving, you complete the End of Appointment Letter and Handover Checklist and return all organisational property, accounts and access. Confidentiality continues after the engagement ends.

## Acceptance

I have read and accept these terms of engagement.

${SIGN_BLOCK("Management team member")}
`,
  }),
  role({
    ref: "TGC-PPL-032",
    title: "Business Development Lead",
    department: "Executive",
    reportsTo: "Founder & Chief Executive Officer",
    works: "Director of Operations & Event Production; Head of Partnerships & Sponsorships; communications, finance and project leads",
    level: "Level 2: Lead",
    hours: "About [8 to 12] hours a week",
    purpose: "Builds a disciplined, visible pipeline of clients, partners and collaborators who share our purpose, and turns the right opportunities into well-scoped, deliverable work.",
    responsibilities: [
      "Research the market and keep a prioritised list of prospective clients and collaborators.",
      "Qualify enquiries through structured discovery before committing proposal effort.",
      "Coordinate tailored proposals with programme, operations, communications and finance input.",
      "Recommend pricing and terms; negotiate only within delegated authority.",
      "Keep the shared pipeline up to date, with an owner and next step for every opportunity.",
      "Pass sponsorship leads for our platforms to the Head of Partnerships & Sponsorships.",
      "Hand over confirmed work to the delivery lead with a complete handover pack.",
      "Report pipeline, forecast and win/loss monthly to the Founder & CEO.",
    ],
    measures: ["Qualified pipeline value and coverage", "Proposal win rate and revenue secured", "Repeat work and referrals", "Share of work that fits our purpose", "Completeness of pipeline records and handovers"],
    profile: ["Experience in business development, sales, partnerships or account management.", "Clear proposal writing and confident presentation.", "Sound commercial judgement and honesty with clients.", "Organised, persistent and collaborative."],
  }),
  role({
    ref: "TGC-PPL-033",
    title: "Social Media & Marketing Lead",
    department: "Communications",
    reportsTo: "Director of Production & Communications",
    works: "Founder & Chief Executive Officer; Head of Partnerships & Sponsorships; Business Development Lead; event and project leads",
    level: "Level 2: Lead",
    hours: "About [8 to 12] hours a week, more in event weeks",
    purpose: "Grows our audience, community and reputation through consistent, on-brand storytelling, so that more of the right people come together at our gatherings and our partners see the value of working with us.",
    responsibilities: [
      "Own the social media and marketing plan: audiences, content pillars, channels and a weekly rhythm.",
      "Keep a content calendar aligned with events, platforms and campaigns.",
      "Create posts, graphics, short videos and copy using the brand kit and templates.",
      "Lead live coverage on event days and publish recaps afterwards.",
      "Manage our accounts and respond to comments and messages professionally.",
      "Deliver agreed partner and sponsor visibility on time and report on it.",
      "Confirm photo consent and follow licensed-brand rules before publishing.",
      "Report monthly on reach, engagement, growth and registrations.",
    ],
    measures: ["Audience and subscriber growth", "Engagement rate", "Registrations driven by campaigns", "Partner visibility delivered on time", "Posting rhythm and brand compliance"],
    profile: ["Experience managing social media or marketing for events, organisations or causes.", "Strong writing and storytelling; design and short-video skills.", "Calm judgement during live coverage.", "Careful with facts, consent and confidentiality."],
  }),
  role({
    ref: "TGC-PPL-034",
    title: "Personnel Management Lead",
    department: "Operations",
    reportsTo: "Head of Operations, and other department heads as directed",
    works: "Founder & Chief Executive Officer; event and project leads; volunteer coordinators; communications and finance",
    level: "Level 2: Lead",
    hours: "About [8 to 12] hours a week, more in event weeks",
    purpose: "Builds and runs a clear, caring and well-documented people and volunteer structure — from recruitment to recognition — so that every gathering is staffed by people who are prepared, protected and proud to be part of The Gathering & Co.",
    responsibilities: [
      "Design and keep the volunteer and personnel structure: teams, roles, coordinators and reporting lines.",
      "Agree staffing needs with operations and department heads for each event and project.",
      "Run fair recruitment for volunteers, interns and fellows.",
      "Make sure every person signs the right agreements before starting, and confidential material is shared only after the NDA.",
      "Deliver induction and keep training and acknowledgement records.",
      "Build rosters, run volunteer briefings and be the people contact on event days.",
      "Uphold safeguarding, conduct and anti-harassment policies; handle concerns fairly and on record.",
      "Run recognition, references and offboarding; report quarterly on people and retention.",
    ],
    measures: ["Roles filled on time and turn-up rate", "Agreements signed and induction completed before start", "Volunteer satisfaction and retention", "Issues handled promptly and fairly", "Accuracy of people records"],
    profile: ["Experience coordinating volunteers, teams or community programmes.", "Warm, clear communication and fair judgement.", "Discretion with personal information.", "Organised with rosters, records and deadlines."],
  }),
  role({
    ref: "TGC-PPL-035",
    title: "Founder & Chief Executive Officer",
    department: "Executive",
    reportsTo: "Steering Committee",
    works: "Management team; Advisory Board; Steering Committee",
    level: "Level 1: Executive",
    hours: "As the role requires",
    purpose: "Sets the direction of The Gathering & Co., leads the management team and is accountable for its gatherings, partnerships, people and reputation.",
    responsibilities: [
      "Set strategy and the annual operating plan with the management team, for Steering Committee oversight.",
      "Lead the management team and make sure every department has clear objectives and owners.",
      "Lead key relationships with clients, institutions, partners and funders.",
      "Approve and sign agreements within the Delegation of Authority Matrix.",
      "Oversee the development of our own platforms.",
      "Make sure risks, finances and records are well managed and reported.",
      "Represent the organisation publicly and protect its reputation.",
    ],
    measures: ["Delivery of the annual operating plan", "Health of partnerships and pipeline", "People and volunteer retention", "Risk, finance and records in good order"],
    profile: ["Vision, leadership and the ability to bring people together.", "Integrity and good judgement.", "Experience in convening, events, partnerships or organisational leadership."],
  }),
  terms({
    ref: "TGC-PPL-036",
    title: "Core Team and Collaborator Terms of Engagement",
    department: "People",
    description: "Terms of engagement for core team members and collaborators: role, time, conduct, confidentiality, use of work, check-ins and ending the engagement, with acceptance.",
    content: `# Core Team and Collaborator Terms of Engagement

**Date:** [ ]

Dear [First name],

Thank you for joining The Gathering & Co. These terms explain how we work together. They apply to members of the core team and to collaborators who support particular departments, events or projects.

## 1. Your engagement

| Item | Detail |
|---|---|
| Name | [Full name] |
| Role | [Role title] |
| Department or project | [Department] |
| Reports to | [Reports to] |
| Start date | [Start date] |
| Expected time | About [ ] hours a week, more in event weeks |

## 2. What we ask of you

1. Carry out the tasks agreed with the person you report to, on time and to a good standard.
2. Communicate early if you cannot meet a commitment.
3. Follow the Rules of Engagement, the Code of Conduct and Safeguarding Policy and our other policies.
4. Keep records and files in the shared folders we give you, not only on personal devices.
5. Treat everyone you meet through our work with respect and care.

## 3. What you can expect from us

- A clear brief, the right documents and the access you need.
- A named person to go to for help.
- Fair treatment, recognition for your contribution and a reference when you leave in good standing.

## 4. Basis of engagement

The Gathering & Co. is primarily volunteer-based at present. Unless agreed otherwise in writing, this engagement is voluntary and unpaid. Any fees or financial arrangements will be discussed and agreed separately in writing at a later stage. Reasonable expenses approved in advance are reimbursed against receipts.

## 5. Confidentiality and use of work

You remain bound by the Confidentiality, Non-Disclosure and Information Protection Agreement. Work you create for The Gathering & Co. may be used by the organisation, and we will credit your contribution where appropriate.

## 6. Ending the engagement

Either of us may end this engagement with [14] days' notice. When it ends, you hand over your work and return property, accounts and access. Confidentiality continues afterwards.

## Acceptance

I have read and accept these terms of engagement.

${SIGN_BLOCK("Team member or collaborator")}
`,
  }),
];
