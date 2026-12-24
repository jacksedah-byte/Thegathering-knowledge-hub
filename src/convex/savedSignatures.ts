import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, logAudit } from "./access";

/**
 * Each member's saved signature: uploaded once (a photo of their signature on paper),
 * cleaned in the browser to ink on a transparent background, and applied whenever they
 * sign a document in the Hub.
 */

const MAX_BYTES = 280_000;

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const row = await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    return row ? { image: row.image, width: row.width, height: row.height, updatedAt: row.updatedAt, email: row.email } : null;
  },
});

export const save = mutation({
  args: { image: v.string(), width: v.number(), height: v.number() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    if (!a.image.startsWith("data:image/png;base64,")) throw new Error("The signature must be a PNG image.");
    if (a.image.length > MAX_BYTES) throw new Error("That signature image is too large. Try a closer, cropped photo.");
    if (a.width < 40 || a.height < 12 || a.width > 2000 || a.height > 1000) throw new Error("That image doesn't look like a signature. Try another photo.");
    const email = (viewer.email || "").trim().toLowerCase();
    const existing = await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    const row = { userId: viewer.userId, email, image: a.image, width: Math.round(a.width), height: Math.round(a.height), updatedAt: Date.now() };
    if (existing) await ctx.db.patch(existing._id, row);
    else await ctx.db.insert("savedSignatures", row);
    await logAudit(ctx, { actor: viewer.name, action: "signature.saved", targetType: "user", targetId: email, detail: existing ? "Replaced saved signature" : "Saved signature" });
    return true;
  },
});

export const remove = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const existing = await ctx.db.query("savedSignatures").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (existing) {
      await ctx.db.delete(existing._id);
      await logAudit(ctx, { actor: viewer.name, action: "signature.removed", targetType: "user", targetId: existing.email, detail: "Removed saved signature" });
    }
    return true;
  },
});
