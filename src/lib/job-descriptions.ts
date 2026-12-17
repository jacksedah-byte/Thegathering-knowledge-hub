/**
 * The roles the organisation recruits and appoints for, with the content a job
 * description needs: purpose, responsibilities, profile and measures. The
 * builder in the Templates board uses this to fill a job description as soon
 * as a role is chosen, so nobody types the same facts twice.
 */

export type JobRole = {
  key: string;
  title: string;
  department: string;
  reportsTo: string;
  level: string;
  engagement: string;
  hours: string;
  location: string;
  area: string;
  purpose: string;
  responsibilities: string[];
  profile: string[];
  measures: string[];
  worksWith: string[];
  boundaries: string[];
};

export const DEPARTMENTS = [
  "Executive Office",
  "Operations & Event Production",
  "Partnerships & Sponsorships",
  "Finance",
  "Communications & Marketing",
  "People & Engagement",
  "Systems & Records",
  "Legal & Governance",
  "Board & Governance",
] as const;

export const REPORTS_TO = [
  "Founder & Chief Executive Officer",
  "Director of Operations & Event Production",
  "Head of Partnerships & Sponsorships",
  "Finance Lead",
  "Communications Lead",
  "Personnel Management Lead",
  "Steering Committee",
  "Board of Advisors",
] as const;

export const LEVELS = [
  "Leadership",
  "Management",
  "Team",
  "Advisory",
  "Volunteer",
  "Placement",
] as const;

export const ENGAGEMENTS = [
  "Full-time",
  "Part-time",
  "Advisory, part-time",
  "Project-based",
  "Voluntary",
  "Fixed-term contract",
] as const;

export const LOCATIONS = [
  "Remote, with meetings and events in Nairobi as agreed",
  "Hybrid, Nairobi",
  "Nairobi, Kenya",
  "Remote",
] as const;

export const JOB_ROLES: JobRole[] = [
  {
    key: "legal-counsel",
    title: "Legal Counsel (Advisory)",
    department: "Legal & Governance",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Advisory",
    engagement: "Advisory, part-time",
    hours: "About [X] hours a month, reviewed after three months",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Legal & Governance",
    purpose:
      "To give The Gathering & Co. clear, practical legal advice, so that we sign sound agreements, protect the people and data we hold, and run every event with its legal risks understood and managed.",
    responsibilities: [
      "Review and redline venue, supplier, client, sponsorship and partnership agreements, and explain the key risks before signature.",
      "Draft and maintain the company's standard templates and a short pre-signing checklist.",
      "Advise on compliance with Kenya's Data Protection Act, 2019, including consent, guest and speaker data, photography and data sharing.",
      "Review company policies and the confidentiality agreement at least once a year.",
      "Flag legal, permit, insurance and liability issues for major events before they are confirmed.",
      "Advise on protecting the company's name, brand and content, and on using partners' brands and licensed formats.",
      "Advise on early-stage disputes and recommend when outside counsel is needed.",
    ],
    profile: [
      "Advocate of the High Court of Kenya with a current practising certificate from the Law Society of Kenya.",
      "Experience in commercial, contracts or corporate work.",
      "Working knowledge of data protection law in Kenya.",
      "Experience with events, hospitality, media, non-profits or partnerships is an advantage.",
      "Turns legal detail into short, practical advice for non-lawyers.",
      "Reliable on agreed turnaround times and discreet with confidential matters.",
    ],
    measures: [
      "No significant agreement is signed without review.",
      "The team uses standard templates for its most common agreements.",
      "Requests are answered within the agreed turnaround times.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Administration, Governance & Coordination Lead",
      "Head of Partnerships & Sponsorships",
      "Director of Operations & Event Production",
    ],
    boundaries: [
      "Does not represent the company in court, tribunals or formal litigation.",
      "Does not sign on the company's behalf unless delegated in writing.",
      "Does not give personal advice to team members, partners or guests.",
      "Does not cover tax, audit or accounting advice.",
    ],
  },
  {
    key: "founder-ceo",
    title: "Founder & Chief Executive Officer",
    department: "Executive Office",
    reportsTo: "Steering Committee",
    level: "Leadership",
    engagement: "Full-time",
    hours: "Full-time, with event and partner commitments in the evenings and at weekends as agreed",
    location: "Hybrid, Nairobi",
    area: "Executive",
    purpose:
      "To set the direction of The Gathering & Co., win the work that funds it, and hold the organisation to the standard it promises.",
    responsibilities: [
      "Set the strategy, annual priorities and the shape of the programme.",
      "Lead client and institutional relationships, proposals and agreements.",
      "Approve budgets, appointments and significant commitments.",
      "Hold the leadership team to agreed targets and standards.",
      "Represent the organisation publicly and protect its name and relationships.",
    ],
    profile: [
      "Proven record in events, partnerships or institutional work.",
      "Able to hold both the commercial and the human side of a growing organisation.",
      "Calm, decisive and clear in writing and in the room.",
      "Believes that good things happen when people come together.",
    ],
    measures: [
      "The annual programme is delivered within budget.",
      "Institutional partnerships are renewed or replaced each year.",
      "The leadership team meets its agreed targets.",
    ],
    worksWith: [
      "Director of Operations & Event Production",
      "Head of Partnerships & Sponsorships",
      "Finance Lead",
      "Steering Committee",
    ],
    boundaries: [
      "Does not commit the organisation to spending outside the approved budget without the Finance Lead and Steering Committee.",
      "Does not sign agreements that conflict with the confidentiality or data protection policies.",
    ],
  },
  {
    key: "operations",
    title: "Director of Operations & Event Production",
    department: "Operations & Event Production",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Full-time",
    hours: "Full-time, with event weeks as agreed",
    location: "Hybrid, Nairobi",
    area: "Operations",
    purpose:
      "To lead the delivery of every event, from the brief to the close-out, so that each gathering runs on time, on budget and to our standard.",
    responsibilities: [
      "Turn approved concepts into production plans, budgets and running orders.",
      "Lead venue, supplier and crew selection, contracts and schedules.",
      "Hold health, safety, safeguarding and accessibility standards on every event.",
      "Run the production team and volunteers on event days.",
      "Close out each event with a cost review, lessons learned and a filed archive.",
    ],
    profile: [
      "Experience producing events of 100 to 1,000 guests.",
      "Strong grasp of budgets, suppliers and technical production.",
      "Calm under pressure and clear with a team on the day.",
      "Committed to safety, accessibility and detail.",
    ],
    measures: [
      "Events are delivered on the agreed date and budget.",
      "No serious safety incident goes unmanaged.",
      "Close-out reports are filed within 30 days.",
    ],
    worksWith: [
      "Project Lead",
      "Event Manager",
      "Finance Lead",
      "Volunteer Coordinator",
    ],
    boundaries: [
      "Does not sign venue or supplier agreements above the approved limit.",
      "Does not change an approved event budget without the Finance Lead.",
    ],
  },
  {
    key: "partnerships",
    title: "Head of Partnerships & Sponsorships",
    department: "Partnerships & Sponsorships",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Full-time",
    hours: "Full-time, with partner meetings as agreed",
    location: "Hybrid, Nairobi",
    area: "Partnerships",
    purpose:
      "To build the relationships that fund and strengthen our gatherings, from first contact to signed agreement and reporting.",
    responsibilities: [
      "Build and maintain the pipeline of partners, sponsors and funders.",
      "Prepare proposals, tiers and bespoke partnership offers.",
      "Negotiate terms and take agreements through review and signature.",
      "Deliver what was promised: visibility, access and reporting.",
      "Keep partner records, renewals and obligations current in the Hub.",
    ],
    profile: [
      "A record of winning and keeping institutional partnerships.",
      "Confident in proposals, negotiation and partner reporting.",
      "Careful with brand use and confidentiality.",
      "Able to say no clearly and keep the relationship.",
    ],
    measures: [
      "The annual partnership target is met or a clear plan closes the gap.",
      "Every partner receives its agreed benefits and report.",
      "No partner obligation goes unmet without being recorded.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Communications Lead",
      "Finance Lead",
      "Project Leads",
    ],
    boundaries: [
      "Does not agree exclusivity or brand rights without the Founder & CEO.",
      "Does not sign agreements that have not been reviewed under the contracts procedure.",
    ],
  },
  {
    key: "finance",
    title: "Finance Lead",
    department: "Finance",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Part-time",
    hours: "Part-time, about two days a week, with month-end cover",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Finance",
    purpose:
      "To keep the organisation's money and financial records in order, so that every event, partner and payment can be traced and explained.",
    responsibilities: [
      "Maintain budgets, cash flow and management accounts.",
      "Run procurement checks and approve payments within limits.",
      "Keep the invoice, expense and payment registers current.",
      "Prepare financial reports for management, partners and funders.",
      "Keep financial records filed and ready for audit.",
    ],
    profile: [
      "Qualified or part-qualified accountant, or equivalent experience.",
      "Careful with records and clear in reporting.",
      "Able to hold a budget line without losing the relationship.",
      "Understands restricted funds and grant reporting.",
    ],
    measures: [
      "Accounts are closed within the agreed time each month.",
      "Payments are made on the agreed terms.",
      "Records pass review without material findings.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Director of Operations & Event Production",
      "Head of Partnerships & Sponsorships",
    ],
    boundaries: [
      "Does not approve spending above the delegated limit.",
      "Does not provide audit or tax opinions; those go to external advisers.",
    ],
  },
  {
    key: "communications",
    title: "Communications Lead",
    department: "Communications & Marketing",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Part-time",
    hours: "Part-time, about three days a week",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Communications",
    purpose:
      "To keep the brand and the story consistent, so that every page, post and room feels like The Gathering & Co.",
    responsibilities: [
      "Own the brand standards and apply them across every channel.",
      "Plan and deliver event communications, before, during and after.",
      "Write and approve press material, newsletters and social copy.",
      "Manage media relationships and coverage records.",
      "Keep partner and sponsor mentions accurate and approved.",
    ],
    profile: [
      "Strong writer and editor in English.",
      "A good eye for layout, type and image.",
      "Organised across several channels and deadlines.",
      "Careful with approvals and sensitive information.",
    ],
    measures: [
      "Every public channel uses the approved brand and messaging.",
      "Event communications land on the agreed schedule.",
      "Coverage and reach are recorded with sources.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Social Media & Marketing Lead",
      "Head of Partnerships & Sponsorships",
      "Project Leads",
    ],
    boundaries: [
      "Does not publish figures or claims that are not on file.",
      "Does not alter partner or licensor marks.",
    ],
  },
  {
    key: "volunteer-coordinator",
    title: "Volunteer Coordinator",
    department: "People & Engagement",
    reportsTo: "Personnel Management Lead",
    level: "Management",
    engagement: "Voluntary",
    hours: "About 10 hours a week, more in event weeks",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "People",
    purpose:
      "To recruit, prepare and look after our volunteers, so that each person knows their role and is supported on the day.",
    responsibilities: [
      "Recruit volunteers and keep the volunteer register current.",
      "Brief volunteers and confirm shifts, posts and contacts.",
      "Make sure agreements, consent and safeguarding steps are complete.",
      "Run check-in and check-out on event days.",
      "Gather feedback and recognise contribution after each event.",
    ],
    profile: [
      "Warm and organised with people.",
      "Comfortable with rotas, registers and follow-up.",
      "Calm when plans change on the day.",
      "Committed to safeguarding and inclusion.",
    ],
    measures: [
      "Every volunteer is briefed before the event.",
      "Shifts are covered, with a named stand-by for each post.",
      "Volunteers are thanked and their contribution recorded.",
    ],
    worksWith: [
      "Personnel Management Lead",
      "Director of Operations & Event Production",
      "Event Manager",
    ],
    boundaries: [
      "Does not promise payment or expenses that have not been approved.",
      "Does not place a volunteer in a role without the required briefing.",
    ],
  },
  {
    key: "systems",
    title: "Systems and Records Administrator",
    department: "Systems & Records",
    reportsTo: "Director of Operations & Event Production",
    level: "Management",
    engagement: "Part-time",
    hours: "About 15 hours a week",
    location: "Remote",
    area: "Systems & Records",
    purpose:
      "To keep our internal systems, access and records in order, so that the team can find what it needs and nothing is lost.",
    responsibilities: [
      "Administer the Knowledge Hub: accounts, roles and access.",
      "Keep the document register, references and versions correct.",
      "Run retention, archiving and disposal on schedule.",
      "Keep backups, exports and integrations working.",
      "Support the team with records questions and permissions.",
    ],
    profile: [
      "Comfortable with document systems and permissions.",
      "Careful, methodical and clear in writing.",
      "Discreet with confidential records.",
      "Able to explain a process to a non-specialist.",
    ],
    measures: [
      "Access matches the approved role list.",
      "Records are filed, versioned and retrievable.",
      "Retention checks are completed on schedule.",
    ],
    worksWith: [
      "Director of Operations & Event Production",
      "Founder & Chief Executive Officer",
      "Finance Lead",
    ],
    boundaries: [
      "Does not grant access without an approved invitation or request.",
      "Does not delete records outside the retention schedule.",
    ],
  },
  {
    key: "project-lead",
    title: "Project Lead",
    department: "Operations & Event Production",
    reportsTo: "Director of Operations & Event Production",
    level: "Management",
    engagement: "Project-based",
    hours: "Per project, as set in the project brief",
    location: "Hybrid, Nairobi",
    area: "Projects",
    purpose:
      "To lead one event or engagement from go-ahead to close-out, so that the client gets what was promised and the team knows what to do.",
    responsibilities: [
      "Own the project brief, plan and budget for one engagement.",
      "Coordinate workstreams, suppliers and the project team.",
      "Run client and partner communication for the project.",
      "Track risks, decisions and changes in writing.",
      "Close out with a report, costs and lessons learned.",
    ],
    profile: [
      "Has run projects with several workstreams.",
      "Clear with people and firm on deadlines.",
      "Comfortable with budgets and change control.",
      "Writes well and keeps records.",
    ],
    measures: [
      "The project is delivered to the agreed brief and budget.",
      "The client confirms satisfaction at close-out.",
      "Close-out records are filed within 30 days.",
    ],
    worksWith: [
      "Director of Operations & Event Production",
      "Event Manager",
      "Finance Lead",
      "Communications Lead",
    ],
    boundaries: [
      "Does not approve scope changes without written client agreement.",
      "Does not commit spend beyond the project budget.",
    ],
  },
  {
    key: "event-manager",
    title: "Event Manager",
    department: "Operations & Event Production",
    reportsTo: "Project Lead",
    level: "Team",
    engagement: "Project-based",
    hours: "Per event, with the event week and day as agreed",
    location: "Nairobi, Kenya",
    area: "Events",
    purpose:
      "To plan and manage events within the operations team, so that the running order holds and the room works.",
    responsibilities: [
      "Prepare and maintain the production plan and run of show.",
      "Brief and manage suppliers, crew and volunteers on the day.",
      "Check the venue, technical set-up and accessibility before doors.",
      "Hold the cue sheet and solve problems as they arise.",
      "Record incidents and hand over notes for close-out.",
    ],
    profile: [
      "Has managed event days end to end.",
      "Unflustered when the plan changes.",
      "Good with suppliers and volunteers.",
      "Careful with safety and accessibility.",
    ],
    measures: [
      "The run of show is followed or changes are recorded.",
      "Suppliers deliver what was booked.",
      "Incidents are recorded and handed over.",
    ],
    worksWith: ["Project Lead", "Director of Operations & Event Production", "Volunteer Coordinator"],
    boundaries: [
      "Does not book or change suppliers without the Project Lead.",
      "Does not admit guests without accreditation.",
    ],
  },
  {
    key: "business-development",
    title: "Business Development Lead",
    department: "Partnerships & Sponsorships",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Part-time",
    hours: "About 20 hours a week",
    location: "Hybrid, Nairobi",
    area: "Business development",
    purpose:
      "To build the pipeline of clients, partners and collaborators who bring work to The Gathering & Co.",
    responsibilities: [
      "Identify and qualify new client and partner opportunities.",
      "Prepare proposals with the project and finance leads.",
      "Keep the pipeline, contacts and next steps current.",
      "Take opportunities through to signed agreements.",
      "Record what was won, lost and why.",
    ],
    profile: [
      "A record of opening and closing opportunities.",
      "Strong writer of proposals and short pitches.",
      "Comfortable with figures and pricing.",
      "Persistent without being pushy.",
    ],
    measures: [
      "The pipeline holds enough qualified opportunities for the year.",
      "Proposals go out on time and in the approved format.",
      "Win and loss reasons are recorded.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Head of Partnerships & Sponsorships",
      "Finance Lead",
    ],
    boundaries: [
      "Does not quote prices outside the approved rate card.",
      "Does not promise scope that operations has not costed.",
    ],
  },
  {
    key: "social-media",
    title: "Social Media & Marketing Lead",
    department: "Communications & Marketing",
    reportsTo: "Communications Lead",
    level: "Management",
    engagement: "Part-time",
    hours: "About 15 hours a week",
    location: "Remote",
    area: "Communications",
    purpose:
      "To grow our audience and tell our story on every channel, in the voice and the look of The Gathering & Co.",
    responsibilities: [
      "Plan and publish the content calendar across channels.",
      "Write copy and brief visuals in the brand style.",
      "Cover events live and turn them into content.",
      "Track reach, engagement and what worked.",
      "Keep approvals and partner mentions correct.",
    ],
    profile: [
      "Strong short-form writer.",
      "Confident with design tools and brand rules.",
      "Organised with a publishing calendar.",
      "Reads the numbers and adjusts.",
    ],
    measures: [
      "The calendar is published and followed.",
      "Audience and engagement grow each quarter.",
      "Every post uses approved brand assets.",
    ],
    worksWith: ["Communications Lead", "Project Leads", "Head of Partnerships & Sponsorships"],
    boundaries: [
      "Does not post on sensitive matters without the Communications Lead.",
      "Does not use unlicensed music or images.",
    ],
  },
  {
    key: "personnel",
    title: "Personnel Management Lead",
    department: "People & Engagement",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Leadership",
    engagement: "Part-time",
    hours: "About 20 hours a week",
    location: "Hybrid, Nairobi",
    area: "People",
    purpose:
      "To run the people structure, from recruitment and onboarding to support, review and recognition.",
    responsibilities: [
      "Keep role descriptions and the organisation chart current.",
      "Run recruitment, invitations and onboarding.",
      "Make sure agreements, checks and briefings are complete before work starts.",
      "Support role holders and handle concerns fairly.",
      "Keep people records accurate and confidential.",
    ],
    profile: [
      "Experience in people management or volunteer management.",
      "Fair, discreet and organised.",
      "Knows Kenyan employment and data protection basics.",
      "Able to have a difficult conversation well.",
    ],
    measures: [
      "Every role holder has a current role description and agreement.",
      "Onboarding is complete before the first day of work.",
      "People records are accurate and confidential.",
    ],
    worksWith: [
      "Founder & Chief Executive Officer",
      "Volunteer Coordinator",
      "Director of Operations & Event Production",
    ],
    boundaries: [
      "Does not make employment law decisions without advice.",
      "Does not share people records outside the approved access.",
    ],
  },
  {
    key: "steering",
    title: "Steering Committee member",
    department: "Board & Governance",
    reportsTo: "Steering Committee",
    level: "Advisory",
    engagement: "Voluntary",
    hours: "One meeting a quarter, plus reading time",
    location: "Hybrid, Nairobi",
    area: "Governance",
    purpose:
      "To give strategic direction and oversight, so that the organisation stays accountable to its mission and its commitments.",
    responsibilities: [
      "Attend quarterly meetings and read the papers beforehand.",
      "Give oversight on strategy, risk and financial health.",
      "Challenge and support the leadership team.",
      "Declare conflicts of interest and withdraw where they exist.",
      "Keep committee business confidential.",
    ],
    profile: [
      "Senior experience in governance, business or the sector.",
      "Independent judgement and discretion.",
      "Able to challenge constructively.",
      "Committed to the mission.",
    ],
    measures: [
      "Quorum is met at each meeting.",
      "Decisions and actions are minuted.",
      "Conflicts are declared and recorded.",
    ],
    worksWith: ["Founder & Chief Executive Officer", "Finance Lead", "Board of Advisors"],
    boundaries: [
      "Does not manage day-to-day operations.",
      "Does not speak for the organisation unless asked.",
    ],
  },
  {
    key: "advisory",
    title: "Advisory Board member",
    department: "Board & Governance",
    reportsTo: "Founder & Chief Executive Officer",
    level: "Advisory",
    engagement: "Voluntary",
    hours: "One meeting a quarter, plus advice by email",
    location: "Remote, with quarterly meetings in Nairobi where possible",
    area: "Advisory",
    purpose:
      "To give independent, expert advice to the Founder & CEO and the Steering Committee.",
    responsibilities: [
      "Attend quarterly advisory meetings.",
      "Give expert advice on your area of practice.",
      "Review papers and proposals when asked.",
      "Introduce the organisation to useful networks.",
      "Declare conflicts of interest.",
    ],
    profile: [
      "Recognised expertise in your field.",
      "Independent and generous with advice.",
      "Reliable on response times.",
      "Discreet with confidential information.",
    ],
    measures: [
      "Advice is given within the agreed time.",
      "Meetings are attended or apologies given.",
      "Conflicts are declared.",
    ],
    worksWith: ["Founder & Chief Executive Officer", "Steering Committee"],
    boundaries: [
      "Does not make management decisions.",
      "Does not represent the organisation without written authority.",
    ],
  },
  {
    key: "consultant",
    title: "Consultant or contractor",
    department: "Operations & Event Production",
    reportsTo: "Director of Operations & Event Production",
    level: "Advisory",
    engagement: "Fixed-term contract",
    hours: "As set in the engagement letter",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Consulting",
    purpose:
      "To deliver a defined piece of work under an engagement letter, to the agreed scope and standard.",
    responsibilities: [
      "Deliver the scope set in the engagement letter.",
      "Agree milestones, dates and reporting at the start.",
      "Keep the organisation informed of progress and risks.",
      "Invoice against the agreed terms.",
      "Hand over work, files and records at the end.",
    ],
    profile: [
      "Proven experience in the work being commissioned.",
      "Reliable on dates and communication.",
      "Able to work within our brand and data rules.",
      "Insured where the work requires it.",
    ],
    measures: [
      "Deliverables are accepted against the brief.",
      "Milestones are met or changes are agreed in writing.",
      "Handover is complete at the end.",
    ],
    worksWith: ["Project Lead", "Director of Operations & Event Production"],
    boundaries: [
      "Does not expand the scope without a written change.",
      "Does not use subcontractors without approval.",
    ],
  },
  {
    key: "team-member",
    title: "Core team member or collaborator",
    department: "Operations & Event Production",
    reportsTo: "Project Lead",
    level: "Team",
    engagement: "Voluntary",
    hours: "As agreed with the project lead",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Team",
    purpose:
      "To carry a defined part of the work within a department or project, and to work to the standards of the organisation.",
    responsibilities: [
      "Deliver the tasks agreed with your lead.",
      "Keep your lead informed of progress and problems.",
      "Follow the policies and brand standards in the Hub.",
      "Keep records of your work in the right place.",
      "Take part in briefings and debriefs.",
    ],
    profile: [
      "Reliable and organised.",
      "Comfortable working remotely with a small team.",
      "Willing to learn the Hub and the standards.",
      "Careful with confidential information.",
    ],
    measures: [
      "Agreed tasks are delivered on time.",
      "Records are filed correctly.",
      "Briefings and debriefs are attended.",
    ],
    worksWith: ["Project Lead", "Department lead", "Volunteer Coordinator"],
    boundaries: [
      "Does not speak for the organisation publicly.",
      "Does not share confidential records outside the Hub.",
    ],
  },
  {
    key: "volunteer",
    title: "Event volunteer",
    department: "Operations & Event Production",
    reportsTo: "Volunteer Coordinator",
    level: "Volunteer",
    engagement: "Voluntary",
    hours: "One shift or more per event, as agreed",
    location: "Nairobi, Kenya",
    area: "Volunteers",
    purpose:
      "To give time on event days so that guests are welcomed well and the event runs as planned.",
    responsibilities: [
      "Attend the briefing before your shift.",
      "Carry out the post you are given.",
      "Welcome guests and answer questions politely.",
      "Follow safety, safeguarding and photography rules.",
      "Check in and out, and report anything that goes wrong.",
    ],
    profile: [
      "Friendly and punctual.",
      "Comfortable on your feet for a shift.",
      "Able to follow instructions under pressure.",
      "Respectful of guests and colleagues.",
    ],
    measures: [
      "Arrives on time and completes the shift.",
      "Follows the briefing for the post.",
      "Reports issues to the coordinator.",
    ],
    worksWith: ["Volunteer Coordinator", "Event Manager"],
    boundaries: [
      "Does not speak to media or guests on the record.",
      "Does not take payments or handle cash unless assigned.",
    ],
  },
  {
    key: "intern",
    title: "Intern or fellow",
    department: "Operations & Event Production",
    reportsTo: "Project Lead",
    level: "Placement",
    engagement: "Fixed-term contract",
    hours: "As set in the placement agreement, about three days a week",
    location: "Hybrid, Nairobi",
    area: "Placements",
    purpose:
      "To learn the work of the organisation on a structured placement, while contributing to a real project.",
    responsibilities: [
      "Deliver the tasks set in your learning plan.",
      "Attend supervision and take notes.",
      "Support the project team as directed.",
      "Follow the policies and data rules.",
      "Complete a short reflection at the end.",
    ],
    profile: [
      "Studying or recently qualified in a relevant field.",
      "Curious, organised and reliable.",
      "Able to take feedback.",
      "Careful with confidential information.",
    ],
    measures: [
      "The learning plan is completed.",
      "Tasks are delivered to the agreed standard.",
      "Supervision sessions are attended.",
    ],
    worksWith: ["Project Lead", "Personnel Management Lead"],
    boundaries: [
      "Does not sign documents or speak for the organisation.",
      "Does not access restricted records.",
    ],
  },
  {
    key: "graphics-lead",
    title: "Graphics Lead",
    department: "Communications & Marketing",
    reportsTo: "Communications Lead",
    level: "Management",
    engagement: "Part-time",
    hours: "About 15 hours a week, more in event weeks",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Communications",
    purpose:
      "To lead the visual design of The Gathering & Co., so that every event, campaign and document looks like us and is ready on time.",
    responsibilities: [
      "Set the graphic style for each event and campaign, within the brand standards.",
      "Design and adapt key assets: event identities, backdrops, signage, slides, social graphics and print items.",
      "Brief and check the work of designers and freelancers on the team.",
      "Keep the design files, templates and asset library in order.",
      "Plan design work with the Communications Lead and project leads, and meet the agreed deadlines.",
      "Check final artwork before it goes to print or is published.",
    ],
    profile: [
      "Strong portfolio of event, brand or campaign design.",
      "Confident with design tools such as Adobe Creative Suite, Figma or Canva.",
      "Good eye for type, layout, colour and print production.",
      "Organised across several deadlines and clear in feedback.",
      "Careful with partner logos and brand permissions.",
    ],
    measures: [
      "Every event and campaign has its design assets on time.",
      "Published and printed work follows the approved brand.",
      "Design files are filed and easy to find.",
    ],
    worksWith: [
      "Communications Lead",
      "Social Media & Marketing Lead",
      "Project Leads",
      "Head of Partnerships & Sponsorships",
    ],
    boundaries: [
      "Does not change the brand identity without the Communications Lead.",
      "Does not use unlicensed images, fonts or music.",
      "Does not publish or send artwork without approval.",
    ],
  },
  {
    key: "graphic-designer",
    title: "Graphic Designer",
    department: "Communications & Marketing",
    reportsTo: "Graphics Lead",
    level: "Team",
    engagement: "Project-based",
    hours: "Per project, with more hours in event weeks",
    location: "Remote, with meetings and events in Nairobi as agreed",
    area: "Communications",
    purpose:
      "To design clear, on-brand graphics for our events, campaigns and documents, so that our work looks consistent everywhere.",
    responsibilities: [
      "Adapt brand templates for social posts, slides, flyers, signage and event materials.",
      "Prepare artwork files for print and digital use, to the agreed sizes and formats.",
      "Apply feedback from the Graphics Lead and Communications Lead, and keep versions clear.",
      "Keep the shared asset library and design files up to date.",
      "Meet the agreed design deadlines for each event or campaign.",
    ],
    profile: [
      "A portfolio of graphic design work.",
      "Confident with design tools such as Adobe Creative Suite, Figma or Canva.",
      "Good eye for type, layout and colour.",
      "Takes feedback well and meets deadlines.",
      "Careful with partner logos and brand permissions.",
    ],
    measures: [
      "Design requests are delivered on the agreed date.",
      "Work follows the approved brand and templates.",
      "Final files are filed and easy to find.",
    ],
    worksWith: ["Graphics Lead", "Communications Lead", "Social Media & Marketing Lead"],
    boundaries: [
      "Does not alter partner or licensor marks.",
      "Does not use unlicensed images, fonts or music.",
      "Does not publish or send final artwork without approval.",
    ],
  },
];

export const JOB_ROLE_BY_KEY: Record<string, JobRole> = Object.fromEntries(
  JOB_ROLES.map((r) => [r.key, r]),
);

/** Lower-case words only, so "Graphics Lead", "graphics lead" and "Graphics-Lead" all match. */
function normRole(text: string) {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Other names people use for each role in the library. */
const ROLE_ALIASES: Record<string, string[]> = {
  "legal-counsel": ["legal counsel", "legal advisor", "legal adviser", "legal and compliance advisor", "legal and compliance officer", "lawyer", "advocate"],
  "founder-ceo": ["founder", "co-founder", "ceo", "chief executive", "chief executive officer", "founder and ceo"],
  "operations": ["director of operations", "operations director", "head of operations", "operations lead", "director of operations and event production", "event production director"],
  "partnerships": ["head of partnerships", "head of partnerships and sponsorships", "partnerships lead", "partnerships and sponsorships lead", "sponsorships lead"],
  "finance": ["finance lead", "finance manager", "finance officer", "finance and administration officer", "accountant", "accounts assistant", "bookkeeper", "treasurer", "finance"],
  "communications": ["communications lead", "communications and marketing lead", "comms lead", "communications manager", "head of communications", "public relations lead", "pr lead", "communications", "comms"],
  "volunteer-coordinator": ["volunteer coordinator", "volunteers coordinator", "volunteer manager", "volunteer lead"],
  "systems": ["systems and records administrator", "systems administrator", "records administrator", "systems lead", "it lead", "it support", "technology lead", "digital systems lead", "web developer"],
  "project-lead": ["project lead", "project manager", "programme lead", "program manager", "programme coordinator", "project coordinator"],
  "event-manager": ["event manager", "events manager", "event coordinator", "events coordinator", "logistics coordinator", "production manager", "stage manager"],
  "business-development": ["business development lead", "business development manager", "bd lead", "business development"],
  "social-media": ["social media and marketing lead", "social media lead", "social media manager", "marketing lead", "marketing manager", "digital marketing lead", "content creator", "copywriter", "community manager", "social media"],
  "personnel": ["personnel management lead", "people lead", "people and hr lead", "people manager", "hr lead", "hr manager", "human resources lead", "hr"],
  "steering": ["steering committee member", "steering committee"],
  "advisory": ["advisory board member", "advisory board", "strategic advisor", "advisor", "adviser"],
  "consultant": ["consultant", "contractor", "freelancer", "freelance consultant"],
  "team-member": ["core team member", "team member", "collaborator", "core team member or collaborator"],
  "volunteer": ["event volunteer", "volunteer", "usher", "campus ambassador"],
  "intern": ["intern", "fellow", "graduate trainee", "attachment student"],
  "graphics-lead": ["graphics lead", "graphic design lead", "design lead", "creative lead", "visual design lead", "head of design", "head of graphics", "brand lead"],
  "graphic-designer": ["graphic designer", "designer", "visual designer", "brand designer", "illustrator", "creative designer"],
};

/** Word rules for titles that are not in the library, most specific first. */
const ROLE_RULES: [RegExp, string][] = [
  [/(graphic|design|visual|creative).*(lead|head|manager|director)|(lead|head|manager|director).*(graphic|design|visual|creative)/, "graphics-lead"],
  [/graphic|designer|illustrat|creative/, "graphic-designer"],
  [/social media|marketing|content|copywrit|community manager/, "social-media"],
  [/partnership|sponsor|grant|fundrais/, "partnerships"],
  [/business development|\bbd\b|\bsales\b/, "business-development"],
  [/communicat|comms|public relations|\bpr\b|media|press|brand/, "communications"],
  [/volunteer/, "volunteer-coordinator"],
  [/personnel|human resources|\bhr\b|people/, "personnel"],
  [/steering/, "steering"],
  [/advis|board member|board advisor/, "advisory"],
  [/legal|lawyer|advocate|compliance|governance/, "legal-counsel"],
  [/finance|financ|account|bookkeep|treasur|audit|budget/, "finance"],
  [/operations|event production/, "operations"],
  [/logistic|venue|production|health|safety|security|hospitality|transport|registration|stage|technical|event/, "event-manager"],
  [/programme|program|project|speaker|talent|curator|research/, "project-lead"],
  [/system|records|\bit\b|technology|digital|web|data/, "systems"],
  [/intern|fellow|trainee|attachment|placement/, "intern"],
  [/consult|contractor|freelanc/, "consultant"],
  [/founder|chief executive|\bceo\b/, "founder-ceo"],
  [/team|collaborator|member|coordinator|assistant|officer/, "team-member"],
];

/**
 * Find the role content for a typed title. An exact title, key or alias
 * returns the library role. Any other title uses the closest role family, so
 * the whole sheet updates as soon as a new role is typed. A title that
 * matches no words falls back to the general team member role.
 */
export function roleForTitle(text: string): { role: JobRole; exact: boolean } {
  const t = normRole(text);
  const fallback = JOB_ROLE_BY_KEY["team-member"] ?? JOB_ROLES[0];
  if (!t) return { role: fallback, exact: false };
  for (const role of JOB_ROLES) {
    if (normRole(role.title) === t || normRole(role.key) === t) return { role, exact: true };
  }
  for (const [key, aliases] of Object.entries(ROLE_ALIASES)) {
    if (aliases.some((a) => normRole(a) === t) && JOB_ROLE_BY_KEY[key]) {
      return { role: JOB_ROLE_BY_KEY[key], exact: true };
    }
  }
  for (const [re, key] of ROLE_RULES) {
    if (re.test(t) && JOB_ROLE_BY_KEY[key]) return { role: JOB_ROLE_BY_KEY[key], exact: false };
  }
  return { role: fallback, exact: false };
}

export type JobLayout = "invitation" | "description";

export type JobDraft = {
  layout: JobLayout;
  person: string;
  roleKey: string;
  title: string;
  department: string;
  reportsTo: string;
  level: string;
  engagement: string;
  hours: string;
  location: string;
  preparedBy: string;
  date: string;
  includeAbout: boolean;
  includeScope: boolean;
  includeBoundaries: boolean;
  includeFirst90: boolean;
  includeGain: boolean;
};

function draftFromRole(role: JobRole, title = role.title): Omit<JobDraft, "person" | "date"> {
  return {
    layout: "invitation",
    roleKey: role.key,
    title,
    department: role.department,
    reportsTo: role.reportsTo,
    level: role.level,
    engagement: role.engagement,
    hours: role.hours,
    location: role.location,
    preparedBy: "Founder & Chief Executive Officer",
    includeAbout: true,
    includeScope: true,
    includeBoundaries: true,
    includeFirst90: true,
    includeGain: true,
  };
}

/** The starting draft for a role: every field the role already knows. */
export function draftForRole(roleKey: string): Omit<JobDraft, "person" | "date"> {
  return draftFromRole(JOB_ROLE_BY_KEY[roleKey] ?? JOB_ROLES[0]);
}

/**
 * Start a draft from any typed role title, such as "Graphics Lead".
 * A known title takes the library title and content. A new title keeps the
 * typed words and takes the content of the closest role family.
 */
export function draftForTitle(text: string): Omit<JobDraft, "person" | "date"> {
  const typed = text.replace(/\s+/g, " ").trim();
  const { role, exact } = roleForTitle(typed);
  return draftFromRole(role, typed ? (exact ? role.title : typed) : role.title);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function longDate(value: string) {
  const d = new Date(`${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return value || "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function bullets(items: string[]) {
  return items.map((i) => `- ${i}`).join("\n");
}

function numbered(items: string[]) {
  return items.map((i, n) => `${n + 1}. ${i}`).join("\n");
}

function firstName(person: string) {
  return person.trim().split(/\s+/)[0] || "there";
}

const ABOUT = `The Gathering & Co. designs and delivers gatherings for companies, institutions and communities: conferences, forums, launches, dialogues and in-house events. We handle the whole journey, from concept and programme to venue, suppliers, guests, the day itself and the close-out.

We work remote-first with a small leadership team, project teams and volunteers. Our team includes a certified mediator, and careful, principled handling of agreements matters to us and to the people we work with.`;

const SECTION = (title: string, body: string) => `## ${title}\n\n${body}`;

/** Build the job description as the text the Hub stores and prints. */
export function buildJobDescription(draft: JobDraft): string {
  const role = JOB_ROLE_BY_KEY[draft.roleKey] ?? JOB_ROLES[0];
  const title = draft.title.trim() || role.title;
  const person = draft.person.trim();
  const date = longDate(draft.date);
  const invited = draft.layout === "invitation";

  const head = invited
    ? `# ${title}

**${role.area.toUpperCase()} · ROLE INVITATION**

A ${draft.engagement.toLowerCase()} role at The Gathering & Co.: what we would ask of you, how the work would run, and what you would help us build.

| Prepared for | ${person || "[Name]"} |
|---|---|
| Reports to | ${draft.reportsTo} |
| Engagement | ${draft.engagement} |
| Time commitment | ${draft.hours} |
| Location | ${draft.location} |
| Status | Invitation to discuss. Nothing here is binding until agreed in writing. |

${date} · The Gathering & Co.`
    : `# Job description — ${title}

| Item | Detail |
|---|---|
| Role | ${title} |
| Department or body | ${draft.department} |
| Reports to | ${draft.reportsTo} |
| Works closely with | ${role.worksWith.join("; ")} |
| Level | ${draft.level} |
| Engagement | ${draft.engagement} |
| Time commitment | ${draft.hours} |
| Place of work | ${draft.location} |
| Prepared for | ${person || "[Name]"} |
| Date | ${date} |
| Prepared by | ${draft.preparedBy} |`;

  const note = invited
    ? SECTION(
        "A note before you read",
        `Dear ${firstName(person)},

Thank you for considering this. We want to get our foundations right from the start, not fix them later. That is why we are inviting you to join us as our ${title}: a role that gives us clear, practical work where it matters most.

This document sets out how we see the role. It is an invitation to a conversation, so please question any part of it. We would value your view on what the role should be.

${draft.preparedBy}
The Gathering & Co.`,
      )
    : "";

  const about = draft.includeAbout && invited
    ? SECTION("About The Gathering & Co.", ABOUT)
    : "";

  const purpose = SECTION(
    invited ? "The role at a glance" : "Purpose of the role",
    `${role.purpose}${invited ? `\n\nThe title reflects the work: ${draft.level.toLowerCase()} level, reporting to the ${draft.reportsTo}. We are open to your view.` : ""}`,
  );

  const scope = draft.includeScope
    ? SECTION(
        "Scope of work",
        invited
          ? `| Area | What you would do |\n|---|---|\n${role.responsibilities
              .map((r) => `| ${role.area} | ${r.replace(/\|/g, "/")} |`)
              .join("\n")}`
          : `### Key responsibilities\n\n${numbered(role.responsibilities)}\n\n### What we are looking for\n\n${bullets(role.profile)}\n\n### How success is measured\n\n${bullets(role.measures)}`,
      )
    : "";

  const arrangement = invited
    ? SECTION(
        "Working arrangement",
        `| Item | Proposed arrangement (open to discussion) |\n|---|---|\n| Time commitment | ${draft.hours} |\n| Engagement | ${draft.engagement} |\n| Location | ${draft.location} |\n| Reports to | ${draft.reportsTo} |\n| Works most closely with | ${role.worksWith.join("; ")} |\n| Advice and reporting | In writing, with a short note on decisions and next steps |`,
      )
    : "";

  const first90 = draft.includeFirst90 && invited
    ? SECTION(
        "Your first 90 days",
        `**Days 1–30 · Settle in.** Read the role description, meet the team you will work with, and agree how requests reach you.

**Days 31–60 · Foundations.** Take on the first pieces of work in the scope above and agree the standards we will use.

**Days 61–90 · Embed.** Work independently on the agreed scope, give one short briefing to the team, and hold the three-month review together.`,
      )
    : "";

  const boundaries = draft.includeBoundaries
    ? SECTION(invited ? "Boundaries of the role" : "Authority and boundaries", bullets(role.boundaries))
    : "";

  const gain = draft.includeGain && invited
    ? SECTION(
        "What you would gain",
        `- A founding role. Shape the work of a growing events company from its early days.
- Recognition. Listed in our materials with your agreed title.
- Varied work. Gatherings, partners and institutions across the events, media and dispute resolution sectors.
- Flexibility. ${draft.engagement} and ${draft.location}, provided no conflict of interest arises.
- A network. Access to the organisations, speakers and partners we bring together.`,
      )
    : "";

  const terms = invited
    ? SECTION(
        "Terms and next steps",
        `1. Read this through and note any questions or changes you would suggest.
2. Book a 30-minute conversation with ${draft.preparedBy}, or reply by email.
3. If we agree, we send the engagement letter and confidentiality agreement for signature.

The Gathering & Co. is primarily volunteer-based at present. Remuneration or any honorarium is discussed separately and agreed in writing. Either side may end the engagement with 30 days' written notice.`,
      )
    : SECTION(
        "Basis of engagement",
        `The Gathering & Co. is primarily volunteer-based at present. Unless we agree otherwise in writing, this role is voluntary and unpaid. Any fees, stipends or other arrangements are discussed and agreed in writing.

Reasonable expenses approved in advance are reimbursed against receipts.

## Standards that apply

Everyone in this role follows the Rules of Engagement, the Code of Conduct and Safeguarding Policy, and the confidentiality and data protection policies introduced during onboarding. This role description is reviewed every 12 months and whenever the role changes.

## Approval

Prepared by: ${draft.preparedBy} · Reviewed by: [Name] · Approved by: [Name] · Date: ${date}`,
      );

  return [head, note, about, purpose, scope, arrangement, first90, boundaries, gain, terms]
    .filter(Boolean)
    .join("\n\n") + "\n\n---\n\nThe Gathering & Co. · Good things happen when people come together.";
}

/** The suggested file and record title for a draft. */
export function jobDocumentTitle(draft: JobDraft) {
  const role = JOB_ROLE_BY_KEY[draft.roleKey] ?? JOB_ROLES[0];
  const title = draft.title.trim() || role.title;
  const person = draft.person.trim();
  return draft.layout === "invitation"
    ? `Role Invitation — ${title}${person ? ` — ${person}` : ""}`
    : `Role Description — ${title}`;
}
