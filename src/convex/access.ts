import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { cellFor, loadPolicy, type Policy } from "./policy";
import { addressMayEnter } from "./orgDomain";
import { signingHoldFor } from "./joining";

export type Viewer = {
  userId: Id<"users">;
  name: string;
  email: string;
  role: string;
  title: string;
  department: string;
  notificationMutes: string[];
  /** True when the member may read records outside their own department. */
  onboardingApproved: boolean;
  onboardingSubmittedAt?: number;
  onboardingApprovedBy?: string;
  /** The access policy in force, loaded once per request. */
  policy: Policy;
  /** Paused for a missed signing deadline: only their own documents and signing pages work. */
  signingHold?: boolean;
  /** When their documents must be signed by, while any are outstanding. */
  signingDueAt?: number;
};

/** Roles that must finish the information pack before the wider library opens. */
export const ONBOARDING_GATED_ROLES = ["collaborator", "volunteer"];

export function needsOnboardingApproval(role: string, approvedAt?: number) {
  return ONBOARDING_GATED_ROLES.includes(role) && !approvedAt;
}

/** Resolve the signed-in institutional member, or null. */
export async function getViewer(
  ctx: QueryCtx | MutationCtx,
): Promise<Viewer | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  const user = await ctx.db.get(userId);
  if (!user) return null;
  if (user.accessRevoked) return null;
  // An account with no role has not been let in yet (see accounts.ensureProfile).
  if (!user.role) return null;
  // Company addresses only, unless the Super Administrator allowed this one.
  if (!(await addressMayEnter(ctx, user))) return null;
  const raw = user.role as string;
  const role = raw === "user" || raw === "member" ? "collaborator" : raw;
  const hold = await signingHoldFor(ctx, user, role);
  return {
    signingHold: hold.hold || undefined,
    signingDueAt: hold.dueAt,
    userId,
    name: user.name ?? user.email ?? "Institutional member",
    email: user.email ?? "",
    role,
    title: user.title ?? "",
    department: user.department ?? "",
    notificationMutes: user.notificationMutes ?? [],
    onboardingApproved: !needsOnboardingApproval(role, user.onboardingApprovedAt),
    onboardingSubmittedAt: user.onboardingSubmittedAt,
    onboardingApprovedBy: user.onboardingApprovedBy,
    policy: await loadPolicy(ctx),
  };
}

export const PRIVILEGED_ROLES = ["admin", "ceo"];

/** Functional lead roles: each owns an area of the library. */
export const FUNCTIONAL_ROLES = ["finance", "comms", "partnerships"];

/** Document categories each functional role owns, including restricted records. */
export const FUNCTION_AREAS: Record<string, string[]> = {
  finance: ["finance"],
  comms: ["communications"],
  partnerships: ["partnerships", "contracts"],
};
export const REVIEW_ROLES = ["admin", "ceo", "ops", "lead"];
export const PUBLISH_ROLES = ["admin", "ceo", "ops"];

export function isPrivileged(role: string) {
  return PRIVILEGED_ROLES.includes(role);
}

/**
 * Document-level access rules. Enforced on the server for every read, edit,
 * delete, download, search result and AI retrieval — never only in the
 * interface. The Super Administrator always has full access; everyone else
 * follows the access policy set in Administration > Access levels.
 */
/** Who is asking: a role on its own, or a signed-in person (role, account and department). */
export type Who = string | { role: string; userId?: Id<"users">; department?: string; signingHold?: boolean };

function whoOf(who: Who) {
  return typeof who === "string" ? { role: who, userId: undefined, department: "" } : { role: who.role, userId: who.userId, department: who.department ?? "" };
}

export function sameDepartment(a?: string, b?: string) {
  return Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
}

/** A named person's access is live until its end date, if one was set. */
export function grantLive(until: Record<string, number> | undefined, userId: string) {
  const end = until?.[userId];
  return !end || end > Date.now();
}

export function canReadDocument(
  who: Who,
  doc: {
    classification: string;
    category: string;
    accessRoles?: string[];
    accessUsers?: Id<"users">[];
    accessDepartments?: string[];
    accessUntil?: Record<string, number>;
    createdBy?: Id<"users">;
    owner?: string;
  },
  policy?: Policy,
): boolean {
  const { role, userId, department } = whoOf(who);
  // Past the signing deadline with documents unsigned: the library stays closed until they are signed.
  if (typeof who !== "string" && who.signingHold) return false;
  if (role === "admin") return true;
  // The person who added a record can always open it.
  if (userId && doc.createdBy === userId) return true;

  // A document shared with named roles, people or departments is visible to them only.
  const roles = doc.accessRoles ?? [];
  const people = doc.accessUsers ?? [];
  const departments = doc.accessDepartments ?? [];
  if (roles.length > 0 || people.length > 0 || departments.length > 0) {
    return (
      role === "ceo" ||
      roles.includes(role) ||
      Boolean(userId && people.includes(userId) && grantLive(doc.accessUntil, userId)) ||
      departments.some((d) => sameDepartment(d, department))
    );
  }

  // Functional leads always see their own area's records.
  const area = FUNCTION_AREAS[role];
  if (area && area.includes(doc.category)) return true;

  // Volunteers only ever see volunteer-facing material.
  if (role === "volunteer" && !["knowledge", "templates", "policies", "onboarding"].includes(doc.category)) {
    return false;
  }
  return cellFor(policy, role, doc.classification).read;
}

/**
 * Until a new member's pack is approved, records owned by other departments stay
 * closed. Their own department, the pack, policies, knowledge and templates stay open.
 */
export function onboardingBlocks(
  viewer: { role: string; department: string; onboardingApproved: boolean },
  doc: { category: string; department?: string },
): boolean {
  if (viewer.onboardingApproved) return false;
  if (["onboarding", "knowledge", "policies", "templates"].includes(doc.category)) return false;
  if (!doc.department) return false;
  if (viewer.department && sameDepartment(viewer.department, doc.department)) return false;
  return true;
}

/** May this role change the document (new versions, files, submitting it)? */
export function canEditDocument(
  who: Who,
  doc: { classification: string; category: string; accessRoles?: string[]; accessUsers?: Id<"users">[]; accessDepartments?: string[]; accessUntil?: Record<string, number>; createdBy?: Id<"users">; editRestricted?: boolean; editors?: Id<"users">[] },
  policy?: Policy,
  userIdArg?: Id<"users">,
): boolean {
  const { role } = whoOf(who);
  const userId = userIdArg ?? whoOf(who).userId;
  if (role === "admin") return true;
  // Editing limited to named people by the Super Administrator.
  if (doc.editRestricted) return Boolean(userId && (doc.editors ?? []).includes(userId));
  if (!canReadDocument(who, doc, policy)) return false;
  const area = FUNCTION_AREAS[role];
  if (area && area.includes(doc.category)) return true;
  return cellFor(policy, role, doc.classification).edit;
}

/** May this role create a document at this classification level? */
export function canCreateAt(role: string, classification: string, policy?: Policy): boolean {
  if (role === "admin") return true;
  return cellFor(policy, role, classification).edit;
}

/** May this role permanently delete the document? */
export function canDeleteDocument(
  role: string,
  doc: { classification: string; category: string; accessRoles?: string[] },
  policy?: Policy,
): boolean {
  if (role === "admin") return true;
  if (!canReadDocument(role, doc, policy)) return false;
  return cellFor(policy, role, doc.classification).delete;
}

export function canContribute(role: string) {
  return ["admin", "ceo", "ops", "lead", "manager", "collaborator", ...FUNCTIONAL_ROLES].includes(role);
}

export function canReview(role: string) {
  return REVIEW_ROLES.includes(role);
}

export function canPublish(role: string) {
  return PUBLISH_ROLES.includes(role);
}

export function canManageAdmin(role: string) {
  return role === "admin";
}

export async function logAudit(
  ctx: MutationCtx,
  entry: {
    actor: string;
    actorId?: Id<"users">;
    action: string;
    targetType: string;
    targetId?: string;
    detail?: string;
  },
) {
  await ctx.db.insert("auditLogs", { ...entry, createdAt: Date.now() });
}

export type DocumentRecord = Doc<"documents">;
