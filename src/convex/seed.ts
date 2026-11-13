import { internalMutation, mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { defined } from "./utils";
import { seedDocuments } from "./seedDocs";
import { seedOperations } from "./seedOperations";
import { seedPolicies } from "./seedPolicies";
import { seedPolicyAdditions } from "./seedPolicyAdditions";
import { seedRecords } from "./seedRecords";
import { seedArchive } from "./seedArchive";
import { ADDITIONS, EXPANDED_CONTENT, KNOWLEDGE_CONTENT, PACK_DOCUMENTS, SYSTEMS_REGISTER, additionRecord, packRecord, templateBody } from "./library";
import {
  seedBrandAssets,
  seedFinanceRecords,
  seedFunding,
  seedIpAssets,
} from "./seedRegisters";
import {
  seedAnnouncements,
  seedContracts,
  seedEngagements,
  seedKnowledge,
  seedPositions,
  seedProjects,
  seedRetention,
  seedTemplates,
} from "./seedOrg";

const DAY = 86_400_000;

/** Insert the structured registers if their reference numbers are absent. */
async function insertStructuredRegisters(ctx: MutationCtx, now: number) {
  let added = 0;

  for (let i = 0; i < seedFunding.length; i++) {
    const row = seedFunding[i];
    const existing = await ctx.db
      .query("fundingOpportunities")
      .withIndex("by_ref", (q) => q.eq("ref", row.ref))
      .first();
    if (existing) continue;
    await ctx.db.insert(
      "fundingOpportunities",
      defined({ ...row, createdAt: now - i * DAY, updatedAt: now }),
    );
    added++;
  }

  for (let i = 0; i < seedIpAssets.length; i++) {
    const row = seedIpAssets[i];
    const existing = await ctx.db
      .query("ipAssets")
      .withIndex("by_ref", (q) => q.eq("ref", row.ref))
      .first();
    if (existing) continue;
    await ctx.db.insert(
      "ipAssets",
      defined({ ...row, createdAt: now - i * DAY, updatedAt: now }),
    );
    added++;
  }

  for (let i = 0; i < seedBrandAssets.length; i++) {
    const row = seedBrandAssets[i];
    const existing = await ctx.db
      .query("brandAssets")
      .withIndex("by_ref", (q) => q.eq("ref", row.ref))
      .first();
    if (existing) continue;
    await ctx.db.insert(
      "brandAssets",
      defined({ ...row, createdAt: now - i * DAY, updatedAt: now }),
    );
    added++;
  }

  for (let i = 0; i < seedFinanceRecords.length; i++) {
    const row = seedFinanceRecords[i];
    const existing = await ctx.db
      .query("financeRecords")
      .withIndex("by_ref", (q) => q.eq("ref", row.ref))
      .first();
    if (existing) continue;
    await ctx.db.insert(
      "financeRecords",
      defined({ ...row, createdAt: now - i * DAY, updatedAt: now }),
    );
    added++;
  }

  return added;
}

export const addRegisterSamples = internalMutation({
  args: {},
  handler: async (ctx) => {
    const added = await insertStructuredRegisters(ctx, Date.now());
    return { added };
  },
});

/**
 * Populate the initial institutional environment. Safe to call repeatedly:
 * seeding only runs when the document register is empty.
 */
export const initialise = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("documents").first();
    if (existing) return { seeded: false };

    const now = Date.now();
    const projectIds: Record<string, Id<"projects">> = {};

    for (let i = 0; i < seedProjects.length; i++) {
      const p = seedProjects[i];
      const id = await ctx.db.insert(
        "projects",
        defined({ ...p, updatedAt: now - i * 3 * DAY }),
      );
      projectIds[p.slug] = id;
    }

    for (let i = 0; i < seedContracts.length; i++) {
      const c = seedContracts[i];
      await ctx.db.insert(
        "contracts",
        defined({ ...c, updatedAt: now - i * 2 * DAY }),
      );
    }

    await insertStructuredRegisters(ctx, now);

    const documents = [
      ...seedDocuments,
      ...seedOperations,
      ...seedPolicies,
      ...seedPolicyAdditions,
      ...seedRecords,
      ...seedArchive,
    ].map((d) => ({ ...d, content: EXPANDED_CONTENT[d.ref] ?? d.content }));

    for (let i = 0; i < documents.length; i++) {
      const d = documents[i];
      const projectId = d.projectSlug ? projectIds[d.projectSlug] : undefined;
      const lastModifiedAt = now - i * 9 * 3_600_000;

      const docId = await ctx.db.insert(
        "documents",
        defined({
          title: d.title,
          ref: d.ref,
          category: d.category,
          subcategory: d.subcategory,
          description: d.description,
          content: d.content,
          owner: d.owner,
          department: d.department,
          projectId,
          projectName: projectId
            ? seedProjects.find((p) => p.slug === d.projectSlug)?.name
            : undefined,
          status: d.status,
          classification: d.classification,
          retentionCategory: d.retentionCategory,
          retentionYears: d.retentionYears,
          reviewDate: d.reviewDate,
          version: d.version,
          fileFormat: d.fileFormat,
          tags: d.tags,
          relatedRefs: d.relatedRefs,
          requiresAck: d.requiresAck,
          lastModifiedBy: d.owner,
          lastModifiedAt,
          archivedAt: d.status === "archived" ? lastModifiedAt : undefined,
          legalHold: d.legalHold,
          accessRoles: d.accessRoles,
          demo: d.demo ?? false,
        }),
      );

      await ctx.db.insert(
        "documentVersions",
        defined({
          documentId: docId,
          version: d.version,
          notes:
            d.status === "published" || d.approvedBy
              ? "Imported from the organisation's existing source material."
              : "Initial working draft created in the Knowledge Hub.",
          content: d.content,
          changedBy:
            d.status === "published" ? "Knowledge Hub Administration" : d.owner,
          createdAt: lastModifiedAt,
          status: d.status,
        }),
      );

      await ctx.db.insert(
        "auditLogs",
        defined({
          actor: "Knowledge Hub Administration",
          action: "document.imported",
          targetType: "document",
          targetId: d.ref,
          detail: d.title,
          createdAt: lastModifiedAt,
        }),
      );
    }

    for (let i = 0; i < PACK_DOCUMENTS.length; i++) {
      const record = packRecord(PACK_DOCUMENTS[i]);
      const docId = await ctx.db.insert(
        "documents",
        defined({ ...record, lastModifiedBy: "Knowledge Hub Administration", lastModifiedAt: now - i * 60_000, demo: false }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: docId,
        version: record.version,
        notes: "Imported from the information pack, with the original files attached.",
        content: record.content,
        changedBy: "Knowledge Hub Administration",
        createdAt: now - i * 60_000,
        status: record.status,
      });
    }

    for (let i = 0; i < ADDITIONS.length; i++) {
      const record = additionRecord(ADDITIONS[i]);
      const docId = await ctx.db.insert(
        "documents",
        defined({ ...record, lastModifiedBy: "Knowledge Hub Administration", lastModifiedAt: now - i * 1000, demo: false }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: docId,
        version: record.version,
        notes: "Added from the Knowledge Hub library with its branded files.",
        content: record.content,
        changedBy: "Knowledge Hub Administration",
        createdAt: now - i * 1000,
        status: record.status,
      });
    }

    for (const t of seedTemplates) {
      await ctx.db.insert(
        "templates",
        defined({
          ...t,
          body: templateBody(t.title, t.description, t.requiresReview) ?? `# ${t.title}

> Official template. ${t.requiresReview === "None" ? "Complete all placeholders before use." : `Requires ${t.requiresReview.toLowerCase()} before external use.`}

## Purpose

${t.description}

## Instructions

1. Duplicate this record rather than editing the template itself.
2. Replace every square-bracket placeholder with confirmed information.
3. Confirm the document reference, version, classification and owner.
4. Route the completed draft for review before publishing or sharing externally.

## Document reference

[Insert reference] · Version [0.1] · [Insert classification]

## Content

[Insert content using Montserrat headings and Open Sans body text.]

## Approval

Prepared by: [Name]  
Reviewed by: [Name]  
Approved by: [Name]  
Date: [Date]

---

The Gathering & Co. · Institutional document · Generated from the Knowledge Hub template library.`,
          updatedAt: now,
        }),
      );
    }

    for (let i = 0; i < seedKnowledge.length; i++) {
      const k = seedKnowledge[i];
      await ctx.db.insert(
        "knowledgeArticles",
        defined({ ...k, body: KNOWLEDGE_CONTENT[k.slug]?.body ?? k.body, updatedAt: now - i * DAY }),
      );
    }

    for (const s of SYSTEMS_REGISTER) {
      await ctx.db.insert("systems", defined(s));
    }

    for (let i = 0; i < seedPositions.length; i++) {
      await ctx.db.insert(
        "positions",
        defined({ ...seedPositions[i], order: i }),
      );
    }

    for (let i = 0; i < seedRetention.length; i++) {
      await ctx.db.insert(
        "retentionRules",
        defined({ ...seedRetention[i], order: i }),
      );
    }

    for (const e of seedEngagements) {
      await ctx.db.insert("engagements", defined(e));
    }

    for (let i = 0; i < seedAnnouncements.length; i++) {
      await ctx.db.insert(
        "announcements",
        defined({
          ...seedAnnouncements[i],
          publishedAt: now - i * 2 * DAY,
        }),
      );
    }

    await ctx.db.insert(
      "auditLogs",
      defined({
        actor: "Knowledge Hub Administration",
        action: "system.initialised",
        targetType: "system",
        detail: `Initial corpus seeded: ${documents.length} documents, ${seedTemplates.length} templates, ${seedKnowledge.length} knowledge articles.`,
        createdAt: now,
      }),
    );

    return { seeded: true, documents: documents.length };
  },
});

/**
 * One-off maintenance: imported source documents must not claim a synthetic
 * approval or publication timestamp. Approval decisions made inside the
 * platform are recorded separately in the approvals table.
 */
/** One-off: reset project archive checklists so no completion is implied. */
export const resetArchiveChecklists = internalMutation({
  args: {},
  handler: async (ctx) => {
    const projects = await ctx.db.query("projects").collect();
    let updated = 0;
    for (const project of projects) {
      const checklist = project.archiveChecklist.map((item) => ({
        ...item,
        complete: false,
      }));
      const isMentalHealth =
        project.name === "Generation Mental Health Conference";
      await ctx.db.patch(project._id, {
        archiveChecklist: checklist,
        ...(isMentalHealth
          ? { lifecycle: "Concept", year: "Edition to be confirmed" }
          : {}),
      });
      updated++;
    }
    return { updated };
  },
});

/** One-off: add the archived demonstration records to an existing corpus. */
export const addArchiveSamples = internalMutation({
  args: {},
  handler: async (ctx) => {
    let added = 0;
    const now = Date.now();
    for (const d of seedArchive) {
      const existing = await ctx.db
        .query("documents")
        .withIndex("by_ref", (q) => q.eq("ref", d.ref))
        .first();
      if (existing) {
        if (existing.retentionYears !== d.retentionYears) {
          await ctx.db.patch(existing._id, {
            retentionYears: d.retentionYears,
          });
        }
        continue;
      }
      const project = d.projectSlug
        ? await ctx.db
            .query("projects")
            .withIndex("by_slug", (q) => q.eq("slug", d.projectSlug!))
            .first()
        : null;
      const docId = await ctx.db.insert(
        "documents",
        defined({
          title: d.title,
          ref: d.ref,
          category: d.category,
          subcategory: d.subcategory,
          description: d.description,
          content: d.content,
          owner: d.owner,
          department: d.department,
          projectId: project?._id,
          projectName: project?.name,
          status: d.status,
          classification: d.classification,
          retentionCategory: d.retentionCategory,
          retentionYears: d.retentionYears,
          reviewDate: d.reviewDate,
          version: d.version,
          fileFormat: d.fileFormat,
          tags: d.tags,
          relatedRefs: d.relatedRefs,
          requiresAck: d.requiresAck,
          lastModifiedBy: d.owner,
          lastModifiedAt: now,
          archivedAt: now,
          demo: true,
        }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: docId,
        version: d.version,
        notes: "Archived demonstration record imported into the Knowledge Hub.",
        content: d.content,
        changedBy: "Knowledge Hub Administration",
        createdAt: now,
        status: "archived",
      });
      added++;
    }
    return { added };
  },
});

export const addPolicyAdditions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let added = 0;
    for (let i = 0; i < seedPolicyAdditions.length; i++) {
      const d = seedPolicyAdditions[i];
      const existing = await ctx.db
        .query("documents")
        .withIndex("by_ref", (q) => q.eq("ref", d.ref))
        .first();
      if (existing) continue;
      const modified = now - i * 6 * 3_600_000;
      const docId = await ctx.db.insert(
        "documents",
        defined({
          title: d.title,
          ref: d.ref,
          category: d.category,
          subcategory: d.subcategory,
          description: d.description,
          content: d.content,
          owner: d.owner,
          department: d.department,
          status: d.status,
          classification: d.classification,
          retentionCategory: d.retentionCategory,
          retentionYears: d.retentionYears,
          reviewDate: d.reviewDate,
          version: d.version,
          fileFormat: d.fileFormat,
          tags: d.tags,
          relatedRefs: d.relatedRefs,
          requiresAck: d.requiresAck,
          lastModifiedBy: d.owner,
          lastModifiedAt: modified,
          demo: d.demo ?? false,
        }),
      );
      await ctx.db.insert("documentVersions", {
        documentId: docId,
        version: d.version,
        notes: "Proposed policy added to the policy repository for management review.",
        content: d.content,
        changedBy: d.owner,
        createdAt: modified,
        status: "draft",
      });
      await ctx.db.insert("auditLogs", {
        actor: "Knowledge Hub Administration",
        action: "document.imported",
        targetType: "document",
        targetId: d.ref,
        detail: `${d.title} (draft policy added)`,
        createdAt: modified,
      });
      added++;
    }
    return { added };
  },
});

export const clearImportedTimestamps = internalMutation({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db.query("documents").collect();
    let repaired = 0;
    for (const doc of docs) {
      const approval = await ctx.db
        .query("approvals")
        .withIndex("by_document", (q) => q.eq("documentId", doc._id))
        .first();
      if (approval) continue;
      if (
        doc.approvedAt === undefined &&
        doc.publishedAt === undefined &&
        doc.approvedBy === undefined
      ) {
        continue;
      }
      const {
        _id,
        _creationTime,
        approvedAt,
        approvedBy,
        publishedAt,
        ...rest
      } = doc;
      void _id;
      void _creationTime;
      void approvedAt;
      void approvedBy;
      void publishedAt;
      await ctx.db.replace(doc._id, rest);
      repaired++;
    }
    return { repaired };
  },
});
