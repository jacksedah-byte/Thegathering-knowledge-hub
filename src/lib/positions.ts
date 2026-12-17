/**
 * Positions (opportunities) the Super Administrator can give people when inviting or editing them.
 * Each position suggests a permission role and a department; both can still be changed.
 * Add new positions here and they appear in the invite and member forms.
 */
export type PositionRole =
  | "admin"
  | "ceo"
  | "ops"
  | "lead"
  | "manager"
  | "finance"
  | "comms"
  | "partnerships"
  | "collaborator"
  | "volunteer"
  | "partner";

export type Position = { title: string; role: PositionRole };
export type PositionGroup = { group: string; department: string; positions: Position[] };

export const POSITION_GROUPS: PositionGroup[] = [
  {
    group: "Leadership & Executive",
    department: "Executive",
    positions: [
      { title: "Founder & Chief Executive Officer", role: "ceo" },
      { title: "Co-Founder", role: "lead" },
      { title: "Director of Operations & Chief Technical Officer", role: "ops" },
      { title: "Director of Operations & Event Production", role: "ops" },
      { title: "Director of Communications, Production & Public Relations", role: "comms" },
      { title: "Head of Partnerships & Sponsorships", role: "partnerships" },
      { title: "Administration, Governance & Coordination Lead", role: "lead" },
      { title: "Chief of Staff", role: "lead" },
      { title: "Advisory Board Member", role: "collaborator" },
      { title: "Strategic Advisor", role: "collaborator" },
    ],
  },
  {
    group: "Operations & Production",
    department: "Operations",
    positions: [
      { title: "Operations Manager", role: "manager" },
      { title: "Project Director", role: "manager" },
      { title: "Project Manager", role: "manager" },
      { title: "Event Manager", role: "manager" },
      { title: "Production Manager", role: "manager" },
      { title: "Stage Manager", role: "manager" },
      { title: "Logistics Coordinator", role: "lead" },
      { title: "Venue & Site Coordinator", role: "lead" },
      { title: "Technical Production Lead (Sound, Light & AV)", role: "lead" },
      { title: "Run-of-Show Coordinator", role: "lead" },
      { title: "Guest Experience Lead", role: "lead" },
      { title: "Registration & Accreditation Coordinator", role: "lead" },
      { title: "Hospitality & Catering Coordinator", role: "lead" },
      { title: "Transport & Accommodation Coordinator", role: "lead" },
      { title: "Health, Safety & Security Lead", role: "lead" },
      { title: "Supplier & Procurement Coordinator", role: "lead" },
    ],
  },
  {
    group: "Programme & Content",
    department: "Programme",
    positions: [
      { title: "Programme Lead", role: "lead" },
      { title: "Programme Coordinator", role: "lead" },
      { title: "Speaker & Talent Coordinator", role: "lead" },
      { title: "Content & Research Lead", role: "lead" },
      { title: "Mediation & Dialogue Lead", role: "lead" },
      { title: "Curator", role: "lead" },
      { title: "Facilitator / Moderator", role: "collaborator" },
      { title: "MC / Host", role: "collaborator" },
    ],
  },
  {
    group: "Communications & Marketing",
    department: "Communications",
    positions: [
      { title: "Communications & Marketing Lead", role: "comms" },
      { title: "Public Relations Lead", role: "comms" },
      { title: "Media Liaison", role: "comms" },
      { title: "Social Media Manager", role: "comms" },
      { title: "Community Manager", role: "comms" },
      { title: "Content Creator", role: "collaborator" },
      { title: "Copywriter", role: "collaborator" },
      { title: "Graphics Lead", role: "comms" },
      { title: "Graphic Designer", role: "collaborator" },
      { title: "Photographer", role: "collaborator" },
      { title: "Videographer", role: "collaborator" },
    ],
  },
  {
    group: "Partnerships & Business Development",
    department: "Partnerships",
    positions: [
      { title: "Partnerships & Sponsorships Lead", role: "partnerships" },
      { title: "Sponsorship Coordinator", role: "partnerships" },
      { title: "Business Development Lead", role: "partnerships" },
      { title: "Client Relations Manager", role: "partnerships" },
      { title: "Partner Liaison", role: "partnerships" },
      { title: "Grants & Funding Officer", role: "partnerships" },
    ],
  },
  {
    group: "Finance, Administration & People",
    department: "Finance & Administration",
    positions: [
      { title: "Finance Manager", role: "finance" },
      { title: "Finance & Administration Officer", role: "finance" },
      { title: "Accounts Assistant", role: "finance" },
      { title: "Executive Assistant", role: "lead" },
      { title: "Administrative Assistant", role: "collaborator" },
      { title: "Governance & Compliance Officer", role: "lead" },
      { title: "Legal & Compliance Advisor", role: "lead" },
      { title: "People & HR Lead", role: "lead" },
      { title: "Volunteer Coordinator", role: "lead" },
      { title: "Safeguarding Officer", role: "lead" },
    ],
  },
  {
    group: "Digital Systems & Technology",
    department: "Digital Systems & Technology",
    positions: [
      { title: "Digital Systems & Technology Lead", role: "lead" },
      { title: "Systems Administrator", role: "lead" },
      { title: "Web Developer", role: "collaborator" },
      { title: "Data & Insights Analyst", role: "collaborator" },
      { title: "IT Support", role: "collaborator" },
    ],
  },
  {
    group: "Collaborators, Interns & Fellows",
    department: "Collaborators",
    positions: [
      { title: "Project-based Collaborator", role: "collaborator" },
      { title: "Consultant", role: "collaborator" },
      { title: "Freelancer", role: "collaborator" },
      { title: "Event Designer / Decor Stylist", role: "collaborator" },
      { title: "Interpreter / Translator", role: "collaborator" },
      { title: "Sign Language Interpreter", role: "collaborator" },
      { title: "Intern — Operations", role: "collaborator" },
      { title: "Intern — Communications", role: "collaborator" },
      { title: "Intern — Partnerships", role: "collaborator" },
      { title: "Intern — Programme", role: "collaborator" },
      { title: "Graduate Trainee", role: "collaborator" },
      { title: "Fellow", role: "collaborator" },
      { title: "Attachment Student", role: "collaborator" },
    ],
  },
  {
    group: "Volunteers",
    department: "Volunteers",
    positions: [
      { title: "Volunteer", role: "volunteer" },
      { title: "Event Volunteer", role: "volunteer" },
      { title: "Volunteer Team Leader", role: "volunteer" },
      { title: "Usher", role: "volunteer" },
      { title: "Registration Desk Volunteer", role: "volunteer" },
      { title: "Logistics Volunteer", role: "volunteer" },
      { title: "Guest Relations Volunteer", role: "volunteer" },
      { title: "Speaker Liaison Volunteer", role: "volunteer" },
      { title: "Social Media Volunteer", role: "volunteer" },
      { title: "Campus Ambassador", role: "volunteer" },
    ],
  },
  {
    group: "External Partners",
    department: "",
    positions: [
      { title: "External Partner", role: "partner" },
      { title: "Sponsor Representative", role: "partner" },
      { title: "Client Representative", role: "partner" },
      { title: "Venue Partner", role: "partner" },
      { title: "Media Partner", role: "partner" },
      { title: "Supplier / Vendor Contact", role: "partner" },
    ],
  },
];

export const ALL_POSITIONS = POSITION_GROUPS.flatMap((g) => g.positions.map((p) => ({ ...p, group: g.group, department: g.department })));

export function findPosition(title: string) {
  const t = title.trim().toLowerCase();
  return ALL_POSITIONS.find((p) => p.title.toLowerCase() === t);
}
