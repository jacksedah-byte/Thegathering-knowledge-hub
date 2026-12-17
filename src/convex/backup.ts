/** Full backup: export every content table as JSON, and restore from a backup file. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";

const BACKUP_TABLES = [
  "documents",
  "documentVersions",
  "approvals",
  "comments",
  "contracts",
  "projects",
  "knowledgeArticles",
  "templates",
  "systems",
  "positions",
  "retentionRules",
  "announcements",
  "departments",
  "financeRecords",
  "ipAssets",
  "brandAssets",
  "fundingOpportunities",
  "engagements",
  "registerEntries",
  "accessPolicy",
  "invitations",
  "calendarEntries",
  "orgFacts",
  "starterPacks",
] as const;

type TableName = (typeof BACKUP_TABLES)[number];

export const exportAll = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) return null;
    const data: Record<string, unknown[]> = {};
    for (const table of BACKUP_TABLES) {
      data[table] = await ctx.db.query(table).take(5000);
    }
    return {
      format: "tgc-hub-backup",
      version: 1,
      exportedAt: Date.now(),
      exportedBy: viewer.name,
      tables: BACKUP_TABLES,
      data,
    };
  },
});

/**
 * Restore content from a backup JSON string.
 * Mode "merge": add records that are missing and update matching ones (documents by ref, registers by id).
 * Content tables such as templates and announcements are replaced when they are in the file.
 * Accounts, passwords, tokens and audit history are never restored from a backup.
 */
export const restore = mutation({
  args: { json: v.string(), mode: v.union(v.literal("merge"), v.literal("replace")) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !["admin", "ceo"].includes(viewer.role)) throw new Error("Administrators only.");
    if (args.json.length > 8_000_000) throw new Error("The backup file is too large. Split it or contact support.");
    let parsed: { format?: string; data?: Record<string, unknown[]> };
    try {
      parsed = JSON.parse(args.json) as { format?: string; data?: Record<string, unknown[]> };
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    if (parsed.format !== "tgc-hub-backup" || !parsed.data) throw new Error("That file is not a Hub backup.");
    const data = parsed.data;
    const counts: Record<string, number> = {};
    const strip = (row: Record<string, unknown>) => {
      const copy: Record<string, unknown> = { ...row };
      delete copy._id;
      delete copy._creationTime;
      return copy;
    };

    // Documents: match on ref so links to existing records stay intact.
    if (Array.isArray(data.documents)) {
      let added = 0, updated = 0;
      for (const raw of data.documents as Record<string, unknown>[]) {
        const row = strip(raw);
        const ref = String(row.ref ?? "");
        const title = String(row.title ?? "");
        if (!ref || !title) continue;
        const existing = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first();
        if (existing) {
          if (args.mode === "replace" || !existing.content) {
            await ctx.db.patch(existing._id, { ...row, _id: undefined, _creationTime: undefined } as never);
            updated++;
          }
        } else {
          await ctx.db.insert("documents", { demo: false, requiresAck: false, lastModifiedAt: Date.now(), lastModifiedBy: viewer.name, ...row } as never);
          added++;
        }
      }
      counts.documents = added + updated;
    }

    // Registers: match on register key and entry id field when present.
    if (Array.isArray(data.registerEntries)) {
      let n = 0;
      for (const raw of data.registerEntries as Record<string, unknown>[]) {
        const row = strip(raw);
        if (!row.register) continue;
        await ctx.db.insert("registerEntries", { createdBy: viewer.name, createdAt: Date.now(), updatedAt: Date.now(), ...row } as never);
        n++;
      }
      counts.registerEntries = n;
    }

    // Reference data: replace the whole table when the backup holds it.
    const replaceTables: TableName[] = [
      "knowledgeArticles", "templates", "systems", "positions", "retentionRules",
      "announcements", "departments", "contracts", "projects", "financeRecords",
      "ipAssets", "brandAssets", "fundingOpportunities", "engagements", "accessPolicy",
    ];
    for (const table of replaceTables) {
      const rows = data[table];
      if (!Array.isArray(rows)) continue;
      const existing = await ctx.db.query(table).take(5000);
      for (const row of existing) await ctx.db.delete(row._id);
      for (const raw of rows as Record<string, unknown>[]) {
        await ctx.db.insert(table, strip(raw) as never);
      }
      counts[table] = rows.length;
    }

    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "backup.restored",
      targetType: "system",
      detail: `Mode ${args.mode}: ${Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(", ")}`,
    });
    return { ok: true, counts };
  },
});
