import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getViewer, logAudit } from "./access";
import { assertTwoStep } from "./mfa";
import { STARTING_ENTRIES } from "../lib/registers";
import { defined } from "./utils";
import {
  EXPANDED_CONTENT,
  KNOWLEDGE_CONTENT,
  LEGACY_DOCUMENTS,
  LEGACY_KNOWLEDGE,
  PREVIOUS_KNOWLEDGE,
  LIBRARY_EDITION,
  LIBRARY_CHANGE_NOTE,
  PACK_DOCUMENTS,
  ADDITIONS,
  additionRecord,
  SYSTEMS_REGISTER,
  fnv,
  packRecord,
  templateBody,
} from "./library";
import { REVISED_PREVIOUS } from "./library/revisions";

/**
 * Brings an existing Knowledge Hub up to the current library edition without
 * touching anyone's work:
 *  - expanded text replaces a document's text only if that text is still the
 *    original seeded wording (fingerprint match) and it has a single version;
 *    the change is saved as a new version with a note;
 *  - information pack documents are added if their reference is absent;
 *  - generic template bodies are replaced with the structured ones;
 *  - Knowledge Base articles are updated only if unedited;
 *  - the systems register is brought in line with the current systems.
 */

const GENERIC_TEMPLATE_MARK = "[Insert content using Montserrat headings and Open Sans body text.]";

/** JSON with sorted keys and without system fields, for comparing stored records with library values. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .filter((k) => !k.startsWith("_") && (value as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function bumpVersion(version: string) {
  const [major, minor] = version.split(".").map((n) => Number.parseInt(n, 10));
  if (!Number.isFinite(major)) return "1.1";
  return `${major}.${(Number.isFinite(minor) ? minor : 0) + 1}`;
}

async function plan(ctx: QueryCtx | MutationCtx) {
  const documents = await ctx.db.query("documents").collect();
  const byRef = new Map(documents.map((d) => [d.ref, d]));

  const upgrades: Doc<"documents">[] = [];
  for (const [ref, content] of Object.entries(EXPANDED_CONTENT)) {
    const doc = byRef.get(ref);
    if (!doc || doc.content === content) continue;
    const untouched = doc.content !== undefined && (LEGACY_DOCUMENTS[ref] === fnv(doc.content) || (REVISED_PREVIOUS[ref] ?? []).includes(fnv(doc.content)));
    if (!untouched) continue;
    const versions = await ctx.db
      .query("documentVersions")
      .withIndex("by_document", (q) => q.eq("documentId", doc._id))
      .take(2);
    if (versions.length <= 1 || (REVISED_PREVIOUS[ref] ?? []).includes(fnv(doc.content ?? ""))) upgrades.push(doc);
  }

  // Pack documents whose wording changed in the library and that nobody has edited by hand.
  const revisedPack: { doc: Doc<"documents">; content: string }[] = [];
  for (const p of PACK_DOCUMENTS) {
    const ref = packRecord(p).ref;
    const doc = byRef.get(ref);
    if (doc && doc.content !== p.content && (REVISED_PREVIOUS[ref] ?? []).includes(fnv(doc.content ?? ""))) revisedPack.push({ doc, content: p.content });
  }

  // Agreements and other added documents whose wording changed in the library and that nobody has edited by hand.
  for (const a of ADDITIONS) {
    const doc = byRef.get(a.ref);
    if (doc && doc.content !== a.content && (REVISED_PREVIOUS[a.ref] ?? []).includes(fnv(doc.content ?? ""))) revisedPack.push({ doc, content: a.content });
  }

  const missingPack = PACK_DOCUMENTS.filter((p) => !byRef.has(packRecord(p).ref));
  const missingAdditions = ADDITIONS.filter((a) => !byRef.has(a.ref));
  const emptyRegisters: string[] = [];
  for (const key of Object.keys(STARTING_ENTRIES)) {
    const one = await ctx.db.query("registerEntries").withIndex("by_register", (q) => q.eq("register", key)).first();
    if (!one) emptyRegisters.push(key);
  }
  const additionFiles = ADDITIONS.filter((a) => {
    const doc = byRef.get(a.ref);
    return doc && stable(doc.files ?? []) !== stable(a.files);
  });
  const packFiles = PACK_DOCUMENTS.filter((p) => {
    const doc = byRef.get(packRecord(p).ref);
    return doc && stable(doc.files ?? []) !== stable(p.files);
  });

  const templates = (await ctx.db.query("templates").collect()).filter(
    (t) => t.body.includes(GENERIC_TEMPLATE_MARK) && templateBody(t.title, t.description, t.requiresReview),
  );

  const articles = (await ctx.db.query("knowledgeArticles").collect()).filter((a) => {
    const next = KNOWLEDGE_CONTENT[a.slug];
    const hash = fnv(a.body);
    return next && a.body !== next.body && (LEGACY_KNOWLEDGE[a.slug] === hash || (PREVIOUS_KNOWLEDGE[a.slug] ?? []).includes(hash));
  });

  const systems = await ctx.db.query("systems").collect();
  const systemChanges = SYSTEMS_REGISTER.filter((s) => {
    const current = systems.find((x) => x.name === s.name);
    return !current || stable(current) !== stable(s);
  });
  const retiredSystems = systems.filter(
    (s) => ["Campaign and Event Management Systems", "The Gathering & Co. Website", "Document Management & Knowledge Hub"].includes(s.name),
  );

  return { upgrades, revisedPack, missingPack, packFiles, missingAdditions, additionFiles, emptyRegisters, templates, articles, systemChanges, retiredSystems, byRef };
}

/** What the library update would change. Administrators only. */
export const status = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") return null;
    const p = await plan(ctx);
    return {
      edition: LIBRARY_EDITION,
      documents: [...p.upgrades, ...p.revisedPack.map((r) => r.doc)].map((d) => ({ ref: d.ref, title: d.title })),
      pack: p.missingPack.map((d) => packRecord(d).ref),
      packFiles: p.packFiles.length,
      additions: p.missingAdditions.map((a) => a.ref),
      additionFiles: p.additionFiles.length,
      registers: p.emptyRegisters.length,
      templates: p.templates.length,
      articles: p.articles.length,
      systems: p.systemChanges.length + p.retiredSystems.length,
      total:
        p.upgrades.length + p.revisedPack.length + p.missingPack.length + p.packFiles.length + p.missingAdditions.length + p.additionFiles.length + p.emptyRegisters.length + p.templates.length +
        p.articles.length + p.systemChanges.length + p.retiredSystems.length,
    };
  },
});

/** Apply the library update. Administrators only; safe to run more than once. */
export const apply = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") throw new Error("Administrator access is required.");
    await assertTwoStep(ctx, viewer.userId);
    const p = await plan(ctx);
    const now = Date.now();

    for (const doc of p.upgrades) {
      const content = EXPANDED_CONTENT[doc.ref];
      const version = bumpVersion(doc.version);
      await ctx.db.patch(doc._id, { content, version, lastModifiedAt: now, lastModifiedBy: viewer.name });
      await ctx.db.insert("documentVersions", {
        documentId: doc._id,
        version,
        notes: `Expanded edition from the Knowledge Hub library (${LIBRARY_EDITION}). Status unchanged; drafts still need management approval.`,
        content,
        changedBy: viewer.name,
        createdAt: now,
        status: doc.status,
      });
    }

    for (const { doc, content } of p.revisedPack) {
      const version = bumpVersion(doc.version);
      await ctx.db.patch(doc._id, { content, version, lastModifiedAt: now, lastModifiedBy: viewer.name });
      await ctx.db.insert("documentVersions", {
        documentId: doc._id,
        version,
        notes: `Wording updated from the Knowledge Hub library (${LIBRARY_EDITION}): ${LIBRARY_CHANGE_NOTE}`,
        content,
        changedBy: viewer.name,
        createdAt: now,
        status: doc.status,
      });
      if (doc.currentFile) await ctx.scheduler.runAfter(0, internal.docGenNode.regenerate, { documentId: doc._id });
    }

    for (const pack of p.missingPack) {
      const record = packRecord(pack);
      const id = await ctx.db.insert(
        "documents",
        defined({ ...record, lastModifiedBy: "Knowledge Hub Administration", lastModifiedAt: now, demo: false }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: id,
        version: record.version,
        notes: "Imported from the information pack, with the original files attached.",
        content: record.content,
        changedBy: "Knowledge Hub Administration",
        createdAt: now,
        status: record.status,
      });
    }

    for (const pack of p.packFiles) {
      const doc = p.byRef.get(packRecord(pack).ref);
      if (doc) await ctx.db.patch(doc._id, { files: pack.files, fileFormat: pack.fileFormat });
    }

    for (const [i, a] of p.missingAdditions.entries()) {
      const record = additionRecord(a);
      const id = await ctx.db.insert(
        "documents",
        defined({ ...record, lastModifiedBy: "Knowledge Hub Administration", lastModifiedAt: now - i * 1000, demo: false }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: id,
        version: record.version,
        notes: `Added from the Knowledge Hub library (${LIBRARY_EDITION}) with its branded files. Waiting for approval; only administrators can edit until editors are assigned.`,
        content: record.content,
        changedBy: "Knowledge Hub Administration",
        createdAt: now - i * 1000,
        status: record.status,
      });
    }

    for (const key of p.emptyRegisters) {
      for (const data of STARTING_ENTRIES[key]) {
        await ctx.db.insert("registerEntries", { register: key, data, documentRefs: key === "risks" ? ["TGC-GOV-015"] : ["TGC-FIN-006"], createdBy: "Knowledge Hub Administration", createdAt: now, updatedAt: now, updatedBy: "Knowledge Hub Administration" });
      }
    }

    for (const a of p.additionFiles) {
      const doc = p.byRef.get(a.ref);
      if (doc) await ctx.db.patch(doc._id, { files: a.files, fileFormat: a.fileFormat });
    }

    for (const t of p.templates) {
      const body = templateBody(t.title, t.description, t.requiresReview);
      if (body) await ctx.db.patch(t._id, { body, updatedAt: now });
    }

    for (const a of p.articles) {
      const next = KNOWLEDGE_CONTENT[a.slug];
      await ctx.db.patch(a._id, { body: next.body, ...(next.summary ? { summary: next.summary } : {}), updatedAt: now });
    }

    for (const s of p.retiredSystems) await ctx.db.delete(s._id);
    const systems = await ctx.db.query("systems").collect();
    for (const s of p.systemChanges) {
      const current = systems.find((x) => x.name === s.name);
      if (current) await ctx.db.patch(current._id, s);
      else await ctx.db.insert("systems", s);
    }

    const summary = `${p.upgrades.length} documents expanded, ${p.missingPack.length} pack documents added, ${p.missingAdditions.length} library documents added, ${p.templates.length} templates structured, ${p.articles.length} articles updated, ${p.systemChanges.length + p.retiredSystems.length} systems updated.`;
    await logAudit(ctx, {
      actor: viewer.name,
      actorId: viewer.userId,
      action: "library.updated",
      targetType: "system",
      detail: `Library edition ${LIBRARY_EDITION}: ${summary}`,
    });
    if (p.missingAdditions.length) {
      await ctx.db.insert("notifications", {
        title: `${p.missingAdditions.length} new documents are in the Knowledge Hub`,
        body: "Operating model, delegation of authority, new policies, agreements, forms, pitch decks, the finance workbook and the social media template kit. They are waiting for approval.",
        kind: "announcement",
        link: "/documents",
        readBy: [],
        createdAt: now,
      });
    }
    if (p.missingPack.length) {
      await ctx.db.insert("notifications", {
        title: "The information pack is in the Knowledge Hub",
        body: "All information pack documents, guides and decks are now in the Onboarding pack, with their original files.",
        kind: "announcement",
        link: "/onboarding",
        readBy: [],
        createdAt: now,
      });
    }
    return { summary };
  },
});
