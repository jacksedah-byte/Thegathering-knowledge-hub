/** Live registers: the fields, who can see and edit each one, and computed columns. Shared by the Hub and its backend. */

export type FieldType = "text" | "longtext" | "number" | "money" | "date" | "select" | "email" | "url";
export type RegisterField = {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  inTable?: boolean;
  width?: number;
};
export type RegisterDef = {
  key: string;
  label: string;
  short: string;
  description: string;
  sourceDoc: string; // the document that governs it
  read: string[]; // roles (admin always)
  edit: string[];
  fields: RegisterField[];
  statusKey?: string;
  closedStatuses?: string[];
};

const ALL_STAFF = ["ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];

export const REGISTERS: RegisterDef[] = [
  {
    key: "risks",
    label: "Risk register",
    short: "Risks",
    description: "Organisational and event risks, scored likelihood × impact. Scores of 15 or more go to the Founder & CEO.",
    sourceDoc: "TGC-GOV-015",
    read: ALL_STAFF,
    edit: ["ceo", "ops", "lead", "manager"],
    statusKey: "status",
    closedStatuses: ["Closed"],
    fields: [
      { key: "ref", label: "ID", type: "text", inTable: true, width: 60 },
      { key: "risk", label: "Risk", type: "text", required: true, inTable: true, width: 220 },
      { key: "category", label: "Category", type: "select", options: ["Financial", "Operational", "Organisational", "Safeguarding", "Health & safety", "Data / legal", "Legal", "Legal / reputational", "Reputational", "People", "Technology", "External"], inTable: true },
      { key: "likelihood", label: "Likelihood (1–5)", type: "number", required: true, inTable: true, width: 70 },
      { key: "impact", label: "Impact (1–5)", type: "number", required: true, inTable: true, width: 70 },
      { key: "controls", label: "Controls in place", type: "longtext" },
      { key: "action", label: "Further action", type: "longtext", inTable: true, width: 200 },
      { key: "owner", label: "Owner", type: "text", inTable: true },
      { key: "reviewDate", label: "Next review", type: "date", inTable: true },
      { key: "status", label: "Status", type: "select", options: ["Open", "Monitoring", "Closed"], inTable: true },
    ],
  },
  {
    key: "decisions",
    label: "Decision log",
    short: "Decisions",
    description: "Significant decisions, who made them and why (Decision Log and Leadership Meeting Minutes).",
    sourceDoc: "TGC-GOV-016",
    read: ["ceo", "ops", "lead", "finance", "partnerships"],
    edit: ["ceo", "ops"],
    fields: [
      { key: "ref", label: "Ref", type: "text", inTable: true, width: 80 },
      { key: "date", label: "Date", type: "date", required: true, inTable: true },
      { key: "decision", label: "Decision", type: "longtext", required: true, inTable: true, width: 260 },
      { key: "options", label: "Options considered", type: "longtext" },
      { key: "reason", label: "Reason", type: "longtext", inTable: true, width: 200 },
      { key: "decidedBy", label: "Decided by", type: "text", inTable: true },
      { key: "commitment", label: "Cost / commitment (KES)", type: "money", inTable: true },
      { key: "reviewDate", label: "Review date", type: "date" },
    ],
  },
  {
    key: "sponsorships",
    label: "Sponsorship & partnership register",
    short: "Sponsorship",
    description: "Pipeline, values, benefits delivery and reporting for every sponsor and partner (Sponsorship Policy).",
    sourceDoc: "TGC-POL-026",
    read: ["ceo", "partnerships", "finance", "ops"],
    edit: ["ceo", "partnerships"],
    statusKey: "stage",
    closedStatuses: ["Won", "Lost"],
    fields: [
      { key: "organisation", label: "Organisation", type: "text", required: true, inTable: true, width: 180 },
      { key: "contact", label: "Contact", type: "text" },
      { key: "event", label: "Event / platform", type: "text", inTable: true },
      { key: "level", label: "Level", type: "select", options: ["Title", "Season", "Gold", "Silver", "Supporter", "In-kind", "Category partner", "Media partner", "Venue partner"], inTable: true },
      { key: "stage", label: "Stage", type: "select", options: ["Identified", "Approached", "Meeting", "Proposal", "Negotiation", "Won", "Lost"], required: true, inTable: true },
      { key: "cash", label: "Cash value (KES)", type: "money", inTable: true },
      { key: "inKind", label: "In-kind value (KES)", type: "money", inTable: true },
      { key: "dueDiligence", label: "Due diligence", type: "select", options: ["Not yet", "Basic", "Standard", "Enhanced"], inTable: true },
      { key: "received", label: "Received (KES)", type: "money" },
      { key: "benefits", label: "Benefits delivered", type: "select", options: ["N/A", "No", "Partly", "Yes"] },
      { key: "reportSent", label: "Report sent", type: "date" },
      { key: "owner", label: "Owner", type: "text" },
      { key: "nextStep", label: "Next step", type: "text", inTable: true, width: 180 },
    ],
  },
  {
    key: "ledger",
    label: "Income & expenditure register",
    short: "Income & expenditure",
    description: "Every transaction in and out, with its fund and evidence (Financial Management Policy).",
    sourceDoc: "TGC-FIN-006",
    read: ["ceo", "finance"],
    edit: ["ceo", "finance"],
    fields: [
      { key: "date", label: "Date", type: "date", required: true, inTable: true },
      { key: "ref", label: "Ref", type: "text", inTable: true, width: 90 },
      { key: "type", label: "Type", type: "select", options: ["In", "Out"], required: true, inTable: true, width: 60 },
      { key: "category", label: "Category", type: "select", options: ["Tickets", "Sponsorship", "Client fees", "Partnerships & grants", "F&B & merchandise", "Venue", "Production & AV", "Catering", "Printing & branding", "Photography & video", "Speakers", "Short-term personnel", "Contractors", "Volunteer expenses", "Marketing", "Licences", "Systems & subscriptions", "Compliance & professional fees", "Insurance", "Bank charges", "Other"], inTable: true },
      { key: "description", label: "Description", type: "text", required: true, inTable: true, width: 220 },
      { key: "party", label: "Paid by / to", type: "text", inTable: true },
      { key: "amount", label: "Amount (KES)", type: "money", required: true, inTable: true },
      { key: "fund", label: "Fund", type: "select", options: ["Unrestricted", "Restricted", "Designated", "In-kind"], inTable: true },
      { key: "method", label: "Method", type: "select", options: ["Bank", "M-Pesa", "Card", "Cash"] },
      { key: "evidence", label: "Receipt / invoice ref", type: "text" },
      { key: "approvedBy", label: "Approved by", type: "text" },
    ],
  },
  {
    key: "expenseClaims",
    label: "Expense claims",
    short: "Expense claims",
    description: "Volunteer, leadership and contractor claims (Volunteer Expense Reimbursement Policy).",
    sourceDoc: "TGC-POL-031",
    read: ["ceo", "finance", "ops"],
    edit: ["ceo", "finance", "ops"],
    statusKey: "status",
    closedStatuses: ["Paid", "Declined"],
    fields: [
      { key: "ref", label: "Claim ref", type: "text", inTable: true, width: 90 },
      { key: "submitted", label: "Submitted", type: "date", required: true, inTable: true },
      { key: "claimant", label: "Claimant", type: "text", required: true, inTable: true },
      { key: "claimantType", label: "Type", type: "select", options: ["Volunteer", "Leadership", "Contractor", "Short-term personnel"], inTable: true },
      { key: "event", label: "Event / project", type: "text", inTable: true },
      { key: "description", label: "Description", type: "text", inTable: true, width: 200 },
      { key: "amount", label: "Claimed (KES)", type: "money", required: true, inTable: true },
      { key: "approvedAmount", label: "Approved (KES)", type: "money", inTable: true },
      { key: "evidence", label: "Evidence", type: "select", options: ["Y", "N", "Declaration"] },
      { key: "approvedBy", label: "Approved by", type: "text" },
      { key: "paidOn", label: "Paid on", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["Submitted", "Approved", "Paid", "Queried", "Declined"], required: true, inTable: true },
    ],
  },
  {
    key: "renewals",
    label: "Licences, insurance & renewals",
    short: "Renewals",
    description: "Licences, subscriptions, insurance and statutory filings with due dates. Reminders go out 30 and 7 days before.",
    sourceDoc: "TGC-FIN-006",
    read: ["ceo", "finance", "ops"],
    edit: ["ceo", "finance"],
    statusKey: "status",
    closedStatuses: ["Cancelled"],
    fields: [
      { key: "item", label: "Item", type: "text", required: true, inTable: true, width: 220 },
      { key: "provider", label: "Provider", type: "text", inTable: true },
      { key: "category", label: "Category", type: "select", options: ["Licence", "Insurance", "Subscription", "Compliance", "Domain"], inTable: true },
      { key: "amount", label: "Amount", type: "text", inTable: true },
      { key: "dueDate", label: "Due / renewal date", type: "date", inTable: true },
      { key: "owner", label: "Owner", type: "text", inTable: true },
      { key: "status", label: "Status", type: "select", options: ["Active", "Due", "Quote needed", "Confirm", "Cancelled"], inTable: true },
      { key: "notes", label: "Notes", type: "longtext" },
    ],
  },
  {
    key: "dataRequests",
    label: "Data subject requests",
    short: "Data requests",
    description: "Requests to access, correct, delete or move personal data (Data Subject Request Procedure).",
    sourceDoc: "TGC-OPS-022",
    read: ["ceo"],
    edit: ["ceo"],
    statusKey: "status",
    closedStatuses: ["Completed", "Partly completed", "Refused"],
    fields: [
      { key: "ref", label: "Ref", type: "text", inTable: true, width: 90 },
      { key: "received", label: "Received", type: "date", required: true, inTable: true },
      { key: "requester", label: "Requester", type: "text", required: true, inTable: true },
      { key: "email", label: "Email", type: "email" },
      { key: "type", label: "Type", type: "select", options: ["Access", "Correction", "Deletion", "Objection", "Portability", "Withdraw consent"], required: true, inTable: true },
      { key: "verified", label: "Identity verified", type: "select", options: ["No", "Yes"], inTable: true },
      { key: "dueDate", label: "Due", type: "date", required: true, inTable: true },
      { key: "systems", label: "Systems searched", type: "longtext" },
      { key: "status", label: "Status", type: "select", options: ["Open", "In progress", "Completed", "Partly completed", "Refused"], required: true, inTable: true },
      { key: "outcome", label: "Outcome and response date", type: "longtext" },
    ],
  },
  {
    key: "complaints",
    label: "Complaints register",
    short: "Complaints",
    description: "Public and partner complaints and how they were resolved (Public Complaints Form and Handling Procedure).",
    sourceDoc: "TGC-OPS-021",
    read: ["ceo", "ops"],
    edit: ["ceo", "ops"],
    statusKey: "status",
    closedStatuses: ["Closed"],
    fields: [
      { key: "ref", label: "Ref", type: "text", inTable: true, width: 90 },
      { key: "received", label: "Received", type: "date", required: true, inTable: true },
      { key: "channel", label: "Channel", type: "select", options: ["Email", "Website form", "Social media", "In person", "Phone"], inTable: true },
      { key: "type", label: "Type", type: "select", options: ["Service", "Conduct", "Safeguarding", "Data protection", "Refund", "Other"], inTable: true },
      { key: "summary", label: "Summary", type: "longtext", required: true, inTable: true, width: 240 },
      { key: "assignedTo", label: "Assigned to", type: "text", inTable: true },
      { key: "respondBy", label: "Respond by", type: "date", inTable: true },
      { key: "outcome", label: "Outcome", type: "select", options: ["Pending", "Upheld", "Partly upheld", "Not upheld"] },
      { key: "actions", label: "Actions", type: "longtext" },
      { key: "status", label: "Status", type: "select", options: ["Open", "Investigating", "Responded", "Closed"], required: true, inTable: true },
    ],
  },
];

export const registerDef = (key: string) => REGISTERS.find((r) => r.key === key);

export function canReadRegister(role: string, key: string) {
  const def = registerDef(key);
  return Boolean(def && (role === "admin" || def.read.includes(role)));
}
export function canEditRegister(role: string, key: string) {
  const def = registerDef(key);
  return Boolean(def && (role === "admin" || def.edit.includes(role)));
}

/** Risk score = likelihood × impact. */
export function riskScore(data: Record<string, unknown>) {
  const l = Number(data.likelihood) || 0;
  const i = Number(data.impact) || 0;
  return l * i;
}
export function riskRating(score: number) {
  if (score >= 15) return "Critical";
  if (score >= 10) return "High";
  if (score >= 5) return "Medium";
  return score ? "Low" : "";
}
export const STAGE_PROBABILITY: Record<string, number> = { Identified: 0.05, Approached: 0.1, Meeting: 0.25, Proposal: 0.5, Negotiation: 0.75, Won: 1, Lost: 0 };

/** Starting entries added by the library update when a register is empty. */
export const STARTING_ENTRIES: Record<string, Record<string, unknown>[]> = {
  risks: [
    ["R01", "Sponsorship income below plan", "Financial", 4, 4, "Diversified income targets; go/no-go points", "Season packages; client pipeline; scale costs to confirmed income", "Head of Partnerships"],
    ["R02", "Cash shortfall before events", "Financial", 4, 4, "Deposits before delivery; cash flow sheet", "Build reserve; stage supplier payments", "Finance lead"],
    ["R03", "Key-person dependency on the founder", "Organisational", 4, 4, "Delegation of authority; documented processes", "Appoint function leads; advisory board", "Founder & CEO"],
    ["R04", "Venue cancels or becomes unusable", "Operational", 2, 5, "Venue agreements with cancellation terms", "Backup venue list per event (Business Continuity Plan)", "Director of Operations"],
    ["R05", "Safeguarding incident at an event", "Safeguarding", 2, 5, "Safeguarding policy; designated lead; briefing pack", "Training for leads; consent forms for children", "Designated safeguarding lead"],
    ["R06", "Injury or medical emergency", "Health & safety", 3, 4, "First aid at events; risk assessments", "Venue checks; emergency plans in run sheets", "Director of Operations"],
    ["R07", "Personal data breach", "Data / legal", 3, 4, "Data protection policy; access controls; breach procedure", "Two-step sign-in; awareness; data minimisation", "Knowledge Hub administrator"],
    ["R08", "Licence breach (TEDx, FuckUp Nights)", "Legal / reputational", 2, 4, "Licensed Event Brands Guide; brand manuals", "Pre-event licence checklist", "Founder & CEO"],
    ["R09", "FuckUp Nights minimum event frequency missed", "Legal", 3, 3, "Four dates planned", "Speaker pipeline; venue partner", "Founder & CEO"],
    ["R10", "Payment provider or ticketing failure", "Operational", 2, 3, "Two payment options", "Manual registration fallback", "Finance lead"],
    ["R11", "Volunteer no-shows or burnout", "People", 3, 3, "Rotas, recognition, reserves list", "Over-recruit by 15%; shift limits", "Volunteer coordinator"],
    ["R12", "Reputational damage from a sponsor", "Reputational", 2, 4, "Sponsorship policy; due diligence", "Enhanced checks for case-by-case sectors", "Head of Partnerships"],
    ["R13", "Fraud or misuse of funds", "Financial", 2, 4, "Two-person approval; receipts", "Anti-Fraud and Anti-Bribery Policy; monthly reconciliation", "Finance lead"],
    ["R14", "Systems outage or account takeover", "Technology", 2, 4, "Two-step verification; backups", "Library export; access reviews", "Knowledge Hub administrator"],
    ["R15", "Security incident or unrest on event day", "External", 2, 5, "Security provider; venue plan", "Monitor advisories; postponement plan", "Director of Operations"],
    ["R16", "Severe weather affecting outdoor elements", "External", 3, 3, "Indoor fallback", "Weather check 72 hours before", "Director of Operations"],
    ["R17", "Missed tax or statutory filings", "Legal", 2, 4, "Accountant; compliance calendar", "Renewals register reminders", "Finance lead"],
    ["R18", "Volunteer roles that are really paid work", "People", 2, 4, "Operating model; engagement types", "Engagement check for every role", "Volunteer coordinator"],
  ].map(([ref, risk, category, likelihood, impact, controls, action, owner]) => ({ ref, risk, category, likelihood, impact, controls, action, owner, status: "Open" })),
  renewals: [
    { item: "FuckUp Nights Nairobi city licence", provider: "FuckUp Nights", category: "Licence", amount: "USD 500 / year", owner: "Founder & CEO", status: "Active", notes: "Minimum 1-year commitment; at least one event every 3 months. Set the renewal date from the licence agreement." },
    { item: "TEDx licence (TEDx Countdown)", provider: "TED", category: "Licence", amount: "No published fee", owner: "Founder & CEO", status: "Confirm", notes: "One licence per event; apply before announcing." },
    { item: "TEDx liability insurance (USD 1,000,000 aggregate, TED Conferences LLC as additional insured)", provider: "[Insurer]", category: "Insurance", amount: "Quote needed", owner: "Director of Operations", status: "Quote needed", notes: "Required by the TEDx licence agreement." },
    { item: "Public liability insurance (company)", provider: "[Insurer]", category: "Insurance", amount: "Quote needed", owner: "Director of Operations", status: "Quote needed", notes: "" },
    { item: "Domain: thegatheringandco.online", provider: "[Registrar]", category: "Domain", amount: "[Amount]", owner: "Founder & CEO", status: "Active", notes: "Set the renewal date from the registrar." },
    { item: "Company annual return", provider: "Business Registration Service", category: "Compliance", amount: "[Fee]", owner: "Finance lead", status: "Active", notes: "" },
    { item: "Tax returns and tax compliance certificate", provider: "KRA", category: "Compliance", amount: "—", owner: "Finance lead", status: "Active", notes: "" },
    { item: "Data controller registration (if required)", provider: "ODPC", category: "Compliance", amount: "[Fee]", owner: "Knowledge Hub administrator", status: "Confirm", notes: "" },
  ],
};
