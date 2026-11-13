"use node";
/** Builds the branded Word file of a record's current version (Node runtime: the docx library needs it). */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { buildBrandedDocx } from "../lib/docx-export";
import { siteUrl } from "./emails";

export const regenerate = internalAction({
  args: { documentId: v.id("documents") },
  handler: async (ctx, { documentId }) => {
    const d = await ctx.runQuery(internal.docGen.forGen, { documentId });
    if (!d) return;
    const status = d.status === "published" ? "Published" : d.status === "approved" ? "Approved" : d.status.replace(/_/g, " ");
    const blob = await buildBrandedDocx({ ...d, status }, d.content, { assetBase: siteUrl() });
    const storageId = await ctx.storage.store(
      new Blob([await blob.arrayBuffer()], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }),
    );
    await ctx.runMutation(internal.docGen.saveGenerated, { documentId, storageId, version: d.version, previous: d.previous });
  },
});

