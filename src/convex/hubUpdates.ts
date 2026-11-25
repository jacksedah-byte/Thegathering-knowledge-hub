/**
 * One-time updates to what is already saved in the Hub. Each runs once (recorded in
 * reminderLog) and is written to the audit log. Signed snapshots and version history
 * are never touched.
 */
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { logAudit } from "./access";

const OLD_EMAIL = "info@thegatheringandco.online";
const NEW_EMAIL = "hello@thegatheringandco.online";
const TABLES = ["documents", "knowledgeArticles", "templates", "announcements", "systems", "positions", "orgFacts"] as const;

async function replaceIn(ctx: MutationCtx, table: (typeof TABLES)[number]) {
  let changed = 0;
  for (const doc of await ctx.db.query(table).collect()) {
    const { _id, _creationTime, ...rest } = doc as unknown as Record<string, unknown> & { _id: never; _creationTime: number };
    void _creationTime;
    const text = JSON.stringify(rest);
    if (!text.includes(OLD_EMAIL)) continue;
    await ctx.db.patch(_id, JSON.parse(text.split(OLD_EMAIL).join(NEW_EMAIL)));
    changed++;
  }
  return changed;
}

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const key = "hub-update:2026-11-26:hello-email";
    if (await ctx.db.query("reminderLog").withIndex("by_key", (q) => q.eq("key", key)).first()) return;
    let changed = 0;
    for (const table of TABLES) changed += await replaceIn(ctx, table);
    await ctx.db.insert("reminderLog", { key, at: Date.now() });
    await logAudit(ctx, { actor: "System", action: "content.updated", targetType: "organisation", targetId: "contact-email", detail: `General address changed from ${OLD_EMAIL} to ${NEW_EMAIL} in ${changed} saved item(s).` });
  },
});
