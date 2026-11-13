export const CATEGORIES = [
  {
    slug: "onboarding",
    label: "Onboarding & Information Pack",
    short: "Onboarding pack",
    description:
      "The information pack sent to everyone joining us: guides, decks, policies, agreements, forms and templates.",
  },
  {
    slug: "governance",
    label: "Governance & Administration",
    short: "Governance",
    description:
      "Institutional identity, structure, governance arrangements and administrative foundation.",
  },
  {
    slug: "policies",
    label: "Policies, Procedures & Compliance",
    short: "Policies",
    description:
      "The organisation's central policy repository and compliance guidance.",
  },
  {
    slug: "operations",
    label: "Operations & Procedures",
    short: "Operations",
    description:
      "Standard operating procedures for concept, delivery, partnerships, people, procurement, finance and close-out.",
  },
  {
    slug: "contracts",
    label: "Contracts & Legal",
    short: "Contracts",
    description:
      "Agreements with clients, partners, venues, suppliers, speakers and collaborators.",
  },
  {
    slug: "finance",
    label: "Finance & Procurement",
    short: "Finance",
    description:
      "Restricted documentation of budgets, procurement, funding and financial reporting.",
  },
  {
    slug: "events",
    label: "Events, Experiences & Projects",
    short: "Projects & Events",
    description:
      "Project archives covering concept, production, partnerships and close-out.",
  },
  {
    slug: "partnerships",
    label: "Partnerships, Funding & Relations",
    short: "Partnerships",
    description:
      "Institutional relations, funding opportunities and reusable organisational information.",
  },
  {
    slug: "people",
    label: "People & Engagement",
    short: "People",
    description:
      "Engagement records, role descriptions, volunteer briefings and handover material.",
  },
  {
    slug: "communications",
    label: "Communications, Media & Brand",
    short: "Communications",
    description:
      "Brand standards, media guidance and approved organisational messaging.",
  },
  {
    slug: "ip",
    label: "Intellectual Property & Creative Assets",
    short: "Intellectual Property",
    description:
      "Ownership, licensing and permissions for the organisation's creative work.",
  },
  {
    slug: "templates",
    label: "Templates & Resources",
    short: "Templates",
    description:
      "Approved organisational templates with editable placeholders and instructions.",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function categoryLabel(slug: string, short = false) {
  const match = CATEGORIES.find((c) => c.slug === slug);
  if (!match) return slug;
  return short ? match.short : match.label;
}

export const CLASSIFICATIONS = {
  internal: {
    label: "Internal",
    description: "Available to members with a current engagement.",
    className: "border-border bg-muted text-foreground",
  },
  confidential: {
    label: "Confidential",
    description:
      "Client, partner, financial or engagement material with restricted circulation.",
    className: "border-navy/25 bg-navy/10 text-navy",
  },
  restricted: {
    label: "Restricted",
    description:
      "Held to a named group: safeguarding, legal, financial and personnel records.",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
} as const;

export type Classification = keyof typeof CLASSIFICATIONS;

export const STATUSES: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  draft: {
    label: "Draft",
    className: "border-border bg-paper text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  submitted: {
    label: "Submitted",
    className: "border-navy/20 bg-navy/5 text-navy",
    dot: "bg-navy",
  },
  under_review: {
    label: "Under review",
    className: "border-navy/25 bg-navy/10 text-navy",
    dot: "bg-navy",
  },
  revision_requested: {
    label: "Revision requested",
    className: "border-chart-3/40 bg-chart-3/10 text-ink",
    dot: "bg-chart-3",
  },
  approved: {
    label: "Approved",
    className: "border-green/50 bg-green/10 text-deep-navy",
    dot: "bg-green",
  },
  published: {
    label: "Published",
    className: "border-green/60 bg-green/15 text-deep-navy",
    dot: "bg-green",
  },
  superseded: {
    label: "Superseded",
    className: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  archived: {
    label: "Archived",
    className: "border-border bg-secondary text-navy",
    dot: "bg-navy",
  },
};

export function statusMeta(status: string) {
  return (
    STATUSES[status] ?? {
      label: status.replace(/_/g, " "),
      className: "border-border bg-muted text-muted-foreground",
      dot: "bg-muted-foreground",
    }
  );
}

export const LIFECYCLES = [
  "Concept",
  "Proposed",
  "Approved",
  "Planning",
  "Active",
  "Completed",
  "On Hold",
  "Cancelled",
] as const;

export const ROLES = [
  {
    value: "admin",
    label: "Super Administrator",
    description:
      "Full technical and administrative control, including users, permissions, retention, audit and archives.",
  },
  {
    value: "ceo",
    label: "Founder & CEO",
    description:
      "Executive access to governance, strategy, agreements, financial and operational records.",
  },
  {
    value: "ops",
    label: "Director of Operations",
    description:
      "Operational documentation, event archives, production resources, suppliers and procedures.",
  },
  {
    value: "lead",
    label: "Functional Lead",
    description:
      "Documentation associated with an assigned function, plus confidential operational records.",
  },
  {
    value: "manager",
    label: "Project / Event Manager",
    description:
      "Access to the projects and events the member is responsible for managing.",
  },
  {
    value: "finance",
    label: "Finance Manager",
    description:
      "Finance & Administration: the Finance page and register, funding register, budgets, invoices and all finance records, including restricted ones.",
  },
  {
    value: "comms",
    label: "Communications & Marketing Lead",
    description:
      "Brand, media and communications records (including restricted ones), the brand and IP registers, and confidential operational records.",
  },
  {
    value: "partnerships",
    label: "Partnerships & Sponsorships Lead",
    description:
      "Partnership and sponsorship records, contracts and the contracts register, the funding and IP registers, and confidential operational records.",
  },
  {
    value: "collaborator",
    label: "Collaborator",
    description:
      "Restricted access to documents relevant to an assigned engagement.",
  },
  {
    value: "volunteer",
    label: "Volunteer",
    description:
      "Volunteer resources, event briefs, schedules, training and assigned operational documents only.",
  },
  {
    value: "partner",
    label: "External Partner",
    description:
      "Optional restricted sharing of specifically approved documentation. No internal repository access.",
  },
  {
    value: "user",
    label: "Standard member",
    description: "Legacy standard membership role.",
  },
  {
    value: "member",
    label: "Member",
    description: "Legacy member role.",
  },
] as const;

export function roleLabel(role?: string | null) {
  return ROLES.find((r) => r.value === role)?.label ?? "Member";
}

export const ACTIVITY_LABELS: Record<string, string> = {
  "document.imported": "Record imported",
  "document.created": "Document created",
  "document.generated": "Document generated",
  "document.revised": "New version created",
  "document.submitted": "Submitted for review",
  "document.published": "Published",
  "document.archived": "Archived",
  "document.viewed": "Confidential record viewed",
  "document.downloaded": "Downloaded",
  "document.file_uploaded": "File attached",
  "document.deleted": "Document deleted",
  "document.version_restored": "Version restored",
  "document.commented": "Comment added",
  "document.updated": "Updated",
  "approval.approved": "Approved",
  "approval.rejected": "Rejected",
  "approval.revision_requested": "Revision requested",
  "policy.acknowledged": "Policy acknowledged",
  "access.denied": "Access denied",
  "access.requested": "Access requested",
  "access.revoked": "Access revoked",
  "access.restored": "Access restored",
  "access_request.approved": "Access request approved",
  "access_request.rejected": "Access request rejected",
  "permission.role_changed": "Role changed",
  "account.created": "Account created",
  "account.created.admin": "Administrator account created",
  "project.created": "Project created",
  "project.lifecycle_changed": "Project lifecycle changed",
  "archive.checklist_updated": "Archive checklist updated",
  "contract.created": "Agreement recorded",
  "contract.updated": "Agreement updated",
  "announcement.published": "Announcement published",
  "system.initialised": "System initialised",
};

export function activityLabel(action: string) {
  return ACTIVITY_LABELS[action] ?? action.replace(/[._]/g, " ");
}

export function formatDate(value?: string | number | null) {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value?: string | number | null) {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relativeTime(value: number) {
  const diff = Date.now() - value;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

export function formatBytes(bytes?: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function slugToTitle(slug: string) {
  return slug
    .split("-")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
}

/** The library's fifteen folders (the organisational documentation structure). */
export const FOLDERS = [
  { key: "01", label: "Corporate Governance & Organisational Management" },
  { key: "02", label: "People, Volunteers & Personnel" },
  { key: "03", label: "Contractors, Freelancers & Consultants" },
  { key: "04", label: "Clients, Commercial Agreements & Suppliers" },
  { key: "05", label: "Institutional Partnerships & Sponsorships" },
  { key: "06", label: "Events, Experiences & Programme Delivery" },
  { key: "07", label: "Finance, Budgets & Resource Management" },
  { key: "08", label: "Funding, Grants & Business Development" },
  { key: "09", label: "Brand, Marketing & Communications" },
  { key: "10", label: "Digital Systems, Technology & Information Security" },
  { key: "11", label: "Intellectual Property & Confidentiality" },
  { key: "12", label: "Risk, Safety, Welfare & Safeguarding" },
  { key: "13", label: "Monitoring, Evaluation & Impact Reporting" },
  { key: "14", label: "Templates, Forms & Standard Operating Procedures" },
  { key: "15", label: "Archived & Superseded Documents" },
] as const;

const CATEGORY_FOLDER: Record<string, string> = {
  governance: "01",
  policies: "01",
  onboarding: "02",
  people: "02",
  contracts: "04",
  partnerships: "05",
  events: "06",
  finance: "07",
  communications: "09",
  ip: "11",
  operations: "14",
  templates: "14",
};

/** The folder a record sits in: its own setting, else its collection's, archived and superseded records in 15. */
export function folderOf(doc: { folder?: string | null; category: string; status: string }) {
  if (doc.status === "archived" || doc.status === "superseded") return "15";
  return doc.folder || CATEGORY_FOLDER[doc.category] || "14";
}

export function folderLabel(key: string) {
  const f = FOLDERS.find((x) => x.key === key);
  return f ? `${f.key} · ${f.label}` : key;
}
