/** The document library by file type and by purpose, for browsing and for sending packs. */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { canReadDocument, getViewer, logAudit } from "./access";
import { STAGE_BY_KEY, formatKey, needsSignature, stagesFor } from "../lib/stages";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const docs = await ctx.db.query("documents").take(2000);
    const rows = [];
    for (const d of docs) {
      if (d.status === "archived" || d.status === "superseded") continue;
      if (!canReadDocument(viewer.role, d, viewer.policy)) continue;
      const files = (d.files ?? []).map((f) => ({ label: f.label, url: f.url, format: formatKey(f.format) }));
      const formats = new Set(files.map((f) => f.format));
      // Every record with text can be downloaded as a branded Word file from its page.
      if (d.currentFile || (d.content ?? "").trim()) formats.add("DOCX");
      if (formats.size === 0) formats.add(formatKey(d.fileFormat));
      rows.push({
        id: d._id,
        ref: d.ref,
        title: d.title,
        description: d.description,
        category: d.category,
        status: d.status,
        classification: d.classification,
        version: d.version,
        formats: [...formats],
        files,
        stages: stagesFor(d),
        customStages: (d.stages?.length ?? 0) > 0,
        needsSignature: needsSignature(d),
        lastModifiedAt: d.lastModifiedAt,
      });
    }
    return {
      canSend: ["admin", "ceo", "ops", "partnerships", "lead"].includes(viewer.role),
      canOrganise: viewer.role === "admin" || viewer.role === "ceo",
      documents: rows.sort((a, b) => a.ref.localeCompare(b.ref)),
    };
  },
});

/** Set what a document is for. An empty list goes back to the default. Administrators only. */
export const setStages = mutation({
  args: { documentId: v.id("documents"), stages: v.array(v.string()) },
  handler: async (ctx, { documentId, stages }) => {
    const viewer = await getViewer(ctx);
    if (!viewer || (viewer.role !== "admin" && viewer.role !== "ceo")) throw new Error("Only administrators can change what a document is for.");
    const doc = await ctx.db.get(documentId);
    if (!doc) throw new Error("Document not found.");
    const clean = [...new Set(stages)].filter((s) => STAGE_BY_KEY[s]);
    await ctx.db.patch(documentId, { stages: clean.length ? clean : undefined });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "document.purpose_changed", targetType: "document", targetId: doc.ref, detail: clean.map((s) => STAGE_BY_KEY[s].label).join(", ") || "Default" });
    return { ok: true };
  },
});
