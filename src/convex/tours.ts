import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation } from "./_generated/server";

/** Records that the signed-in person finished or skipped a guided tour. */
export const markDone = mutation({
  args: { tourId: v.string() },
  handler: async (ctx, { tourId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    const user = await ctx.db.get(userId);
    if (!user) return;
    const id = tourId.slice(0, 60);
    const done = user.toursDone ?? [];
    if (!done.includes(id)) await ctx.db.patch(userId, { toursDone: [...done, id].slice(-50) });
  },
});

/** Lets the person see every tour again as new. */
export const reset = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    await ctx.db.patch(userId, { toursDone: [] });
  },
});
