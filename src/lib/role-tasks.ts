/**
 * Standing duties for each area of the organisation. The profile page shows these as a
 * short checklist, so every person can see what their role must cover each week or month.
 * The same list is offered to the department progress view.
 */

export type TaskCadence = "Daily" | "Weekly" | "Monthly" | "Each event" | "Once";

export type RoleTask = {
  id: string;
  title: string;
  cadence: TaskCadence;
  href?: string;
};

export type RoleArea = "executive" | "operations" | "finance" | "communications" | "partnerships" | "people" | "member";

export const AREA_LABEL: Record<RoleArea, string> = {
  executive: "Executive Office",
  operations: "Operations & Events",
  finance: "Finance",
  communications: "Communications",
  partnerships: "Partnerships",
  people: "People & Engagement",
  member: "Your start here",
};

const TASKS: Record<RoleArea, RoleTask[]> = {
  executive: [
    { id: "exec-approvals", title: "Clear document approvals older than five days", cadence: "Weekly", href: "/workspace" },
    { id: "exec-onboarding", title: "Approve finished onboarding packs", cadence: "Weekly", href: "/onboarding" },
    { id: "exec-risk", title: "Review every critical risk (score 15 or more)", cadence: "Monthly", href: "/registers?tab=risks" },
    { id: "exec-finance", title: "Sign off the monthly finance summary", cadence: "Monthly", href: "/finance" },
    { id: "exec-retention", title: "Decide retention and disposal for archived records", cadence: "Monthly", href: "/archives" },
    { id: "exec-decisions", title: "Record significant decisions in the decision log", cadence: "Each event", href: "/registers?tab=decisions" },
  ],
  operations: [
    { id: "ops-run-sheet", title: "Publish the run sheet for the next event", cadence: "Each event", href: "/projects" },
    { id: "ops-risk", title: "Confirm the event risk assessment is signed", cadence: "Each event", href: "/registers?tab=risks" },
    { id: "ops-reviews", title: "Close document reviews that are past their date", cadence: "Weekly", href: "/documents" },
    { id: "ops-renewals", title: "Check renewals due in the next 60 days", cadence: "Weekly", href: "/registers?tab=renewals" },
    { id: "ops-calendar", title: "Plan the team rota in the shared calendar", cadence: "Weekly", href: "/calendar" },
    { id: "ops-refresh", title: "Refresh old records with the newest facts", cadence: "Monthly", href: "/documents" },
  ],
  finance: [
    { id: "fin-claims", title: "Process expense claims waiting for payment", cadence: "Weekly", href: "/registers?tab=expenseClaims" },
    { id: "fin-ledger", title: "Match ledger entries to receipts", cadence: "Weekly", href: "/registers?tab=ledger" },
    { id: "fin-renewals", title: "Confirm insurance, licences and filings", cadence: "Monthly", href: "/registers?tab=renewals" },
    { id: "fin-budget", title: "Update the budget workbook and cash flow", cadence: "Monthly", href: "/finance" },
    { id: "fin-summary", title: "Send the monthly finance summary to the CEO", cadence: "Monthly", href: "/finance" },
  ],
  communications: [
    { id: "com-plan", title: "Approve the social content plan for the week", cadence: "Weekly", href: "/ref/TGC-COM-004" },
    { id: "com-kit", title: "Check the press kit facts and boilerplate", cadence: "Monthly", href: "/ref/TGC-COM-006" },
    { id: "com-calendar", title: "Book campaign dates in the calendar", cadence: "Weekly", href: "/calendar" },
    { id: "com-brand", title: "Confirm brand assets and templates are current", cadence: "Monthly", href: "/brand" },
    { id: "com-results", title: "Report campaign results", cadence: "Monthly", href: "/projects" },
  ],
  partnerships: [
    { id: "par-pipeline", title: "Move the sponsorship pipeline forward", cadence: "Weekly", href: "/registers?tab=sponsorships" },
    { id: "par-deck", title: "Send the pitch deck to new prospects", cadence: "Weekly", href: "/ref/TGC-PAR-006" },
    { id: "par-benefits", title: "Check that partner benefits are delivered", cadence: "Monthly", href: "/registers?tab=sponsorships" },
    { id: "par-renew", title: "Renew agreements 60 days before they end", cadence: "Monthly", href: "/contracts" },
    { id: "par-meetings", title: "Log partner meetings and next steps", cadence: "Each event", href: "/calendar" },
  ],
  people: [
    { id: "ppl-invite", title: "Invite new members with the right role", cadence: "Weekly", href: "/admin" },
    { id: "ppl-onboarding", title: "Check onboarding progress and approve packs", cadence: "Weekly", href: "/onboarding" },
    { id: "ppl-rota", title: "Plan the volunteer rota for each event", cadence: "Each event", href: "/calendar" },
    { id: "ppl-ends", title: "Confirm engagement end dates and handovers", cadence: "Monthly", href: "/people" },
    { id: "ppl-welfare", title: "Record welfare checks and training renewals", cadence: "Monthly", href: "/registers?tab=training" },
  ],
  member: [
    { id: "mem-pack", title: "Finish your onboarding pack", cadence: "Once", href: "/onboarding" },
    { id: "mem-ack", title: "Read and acknowledge the current policies", cadence: "Once", href: "/policies" },
    { id: "mem-availability", title: "Confirm your availability for the next event", cadence: "Each event", href: "/calendar" },
    { id: "mem-profile", title: "Keep your profile and contact details current", cadence: "Monthly", href: "/profile" },
    { id: "mem-expenses", title: "Claim expenses within two weeks of an event", cadence: "Each event", href: "/registers?tab=expenseClaims" },
  ],
};

const ROLE_AREA: Record<string, RoleArea> = {
  admin: "executive",
  ceo: "executive",
  ops: "operations",
  lead: "operations",
  manager: "operations",
  finance: "finance",
  comms: "communications",
  partnerships: "partnerships",
  collaborator: "member",
  volunteer: "member",
};

/** A department name can move a lead into that department's duties. */
function areaForDepartment(department?: string | null): RoleArea | null {
  const d = (department ?? "").toLowerCase();
  if (!d) return null;
  if (d.includes("finance")) return "finance";
  if (d.includes("communi") || d.includes("market") || d.includes("brand")) return "communications";
  if (d.includes("partner") || d.includes("sponsor")) return "partnerships";
  if (d.includes("people") || d.includes("hr") || d.includes("engagement") || d.includes("volunteer")) return "people";
  if (d.includes("operation") || d.includes("event") || d.includes("production")) return "operations";
  if (d.includes("executive")) return "executive";
  return null;
}

export function areaFor(role?: string | null, department?: string | null): RoleArea {
  const byRole = ROLE_AREA[role ?? ""] ?? "member";
  if (["admin", "ceo", "collaborator", "volunteer"].includes(role ?? "")) return byRole;
  return areaForDepartment(department) ?? byRole;
}

export function roleTasks(role?: string | null, department?: string | null): RoleTask[] {
  return TASKS[areaFor(role, department)];
}
