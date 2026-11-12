import type { MutationCtx, QueryCtx } from "./_generated/server";

/**
 * The access policy: for each role and each classification level, whether the
 * role may read, edit and delete documents at that level. The Super
 * Administrator sets it in Administration > Access levels; anything not set
 * there uses the defaults below.
 */
export type Level = "internal" | "confidential" | "restricted";
export type Action = "read" | "edit" | "delete";
export type Cell = { read: boolean; edit: boolean; delete: boolean };
export type Policy = Record<string, Record<Level, Cell>>;

export const LEVELS: Level[] = ["internal", "confidential", "restricted"];

/** Roles the matrix covers. The Super Administrator always has full access. */
export const POLICY_ROLES = [
  "ceo",
  "ops",
  "lead",
  "manager",
  "finance",
  "comms",
  "partnerships",
  "collaborator",
  "volunteer",
  "partner",
] as const;

const SENIOR = ["ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];

function defaultCell(role: string, level: Level): Cell {
  if (role === "ceo") return { read: true, edit: true, delete: false };
  if (role === "partner") return { read: false, edit: false, delete: false };
  if (level === "internal") {
    return { read: true, edit: role !== "volunteer", delete: false };
  }
  if (level === "confidential") {
    const senior = SENIOR.includes(role);
    return { read: senior, edit: senior, delete: false };
  }
  return { read: false, edit: false, delete: false };
}

export function defaultPolicy(): Policy {
  const policy: Policy = {};
  for (const role of POLICY_ROLES) {
    policy[role] = {
      internal: defaultCell(role, "internal"),
      confidential: defaultCell(role, "confidential"),
      restricted: defaultCell(role, "restricted"),
    };
  }
  return policy;
}

/** The policy in force: defaults with the administrator's settings on top. */
export async function loadPolicy(ctx: QueryCtx | MutationCtx): Promise<Policy> {
  const policy = defaultPolicy();
  const rows = await ctx.db.query("accessPolicy").take(200);
  for (const row of rows) {
    const level = row.classification as Level;
    if (!policy[row.role] || !LEVELS.includes(level)) continue;
    policy[row.role][level] = { read: row.read, edit: row.edit, delete: row.delete };
  }
  return policy;
}

/** Legacy roles behave like collaborators. */
export function policyRole(role: string) {
  return role === "user" || role === "member" ? "collaborator" : role;
}

export function cellFor(policy: Policy | undefined, role: string, level: string): Cell {
  const p = policy ?? defaultPolicy();
  const r = policyRole(role);
  return p[r]?.[level as Level] ?? { read: false, edit: false, delete: false };
}
