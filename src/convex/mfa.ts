/** Two-step sign-in for administrators: a 6-digit code from an authenticator app, checked once per session. */
import { v } from "convex/values";
import { getAuthSessionId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { getViewer, logAudit } from "./access";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(bytes: Uint8Array) {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(s: string) {
  const clean = s.replace(/=+$/, "").toUpperCase();
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of clean) {
    value = (value << 5) | B32.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}
async function totp(secret: string, counter: number) {
  const key = await crypto.subtle.importKey("raw", base32Decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new ArrayBuffer(8);
  const view = new DataView(msg);
  view.setUint32(0, Math.floor(counter / 2 ** 32));
  view.setUint32(4, counter >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = h[h.length - 1] & 15;
  const code = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return code.toString().padStart(6, "0");
}
async function verifyCode(secret: string, code: string) {
  const c = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(c)) return false;
  const step = Math.floor(Date.now() / 30_000);
  for (const d of [-1, 0, 1]) if ((await totp(secret, step + d)) === c) return true;
  return false;
}
async function sessionVerified(ctx: QueryCtx | MutationCtx) {
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) return false;
  return Boolean(await ctx.db.query("mfaSessions").withIndex("by_session", (q) => q.eq("sessionId", sessionId)).first());
}

/** Use in sensitive administrator actions: blocks them until the session is verified when two-step is on. */
export async function assertTwoStep(ctx: MutationCtx, userId: string) {
  const row = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", userId as never)).first();
  if (row?.enabled && !(await sessionVerified(ctx))) throw new Error("Confirm your two-step code first.");
}

export const status = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const row = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    const eligible = ["admin", "ceo", "finance"].includes(viewer.role);
    return { eligible, enabled: Boolean(row?.enabled), verified: row?.enabled ? await sessionVerified(ctx) : true };
  },
});

export const beginSetup = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const existing = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (existing?.enabled) throw new Error("Two-step sign-in is already on.");
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    const secret = base32Encode(bytes);
    if (existing) await ctx.db.patch(existing._id, { secret, createdAt: Date.now() });
    else await ctx.db.insert("mfa", { userId: viewer.userId, secret, enabled: false, createdAt: Date.now() });
    const label = encodeURIComponent(`The Gathering & Co. Hub:${viewer.email || viewer.name}`);
    return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("The Gathering & Co. Hub")}&digits=6&period=30` };
  },
});

export const confirmSetup = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const row = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (!row) throw new Error("Start the set-up first.");
    if (!(await verifyCode(row.secret, code))) throw new Error("That code didn't match. Check the time on your phone and try the newest code.");
    await ctx.db.patch(row._id, { enabled: true });
    const sessionId = await getAuthSessionId(ctx);
    if (sessionId) await ctx.db.insert("mfaSessions", { sessionId, userId: viewer.userId, verifiedAt: Date.now() });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "security.two_step_enabled", targetType: "user", targetId: viewer.email });
    return { ok: true };
  },
});

export const verify = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const row = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (!row?.enabled) return { ok: true };
    if (!(await verifyCode(row.secret, code))) {
      await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "security.two_step_failed", targetType: "user", targetId: viewer.email });
      throw new Error("That code didn't match. Try the newest code in your app.");
    }
    const sessionId = await getAuthSessionId(ctx);
    if (sessionId) await ctx.db.insert("mfaSessions", { sessionId, userId: viewer.userId, verifiedAt: Date.now() });
    return { ok: true };
  },
});

export const disable = mutation({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const viewer = await getViewer(ctx);
    if (!viewer) throw new Error("Sign in first.");
    const row = await ctx.db.query("mfa").withIndex("by_user", (q) => q.eq("userId", viewer.userId)).first();
    if (!row?.enabled) return { ok: true };
    if (!(await verifyCode(row.secret, code))) throw new Error("That code didn't match.");
    await ctx.db.delete(row._id);
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "security.two_step_disabled", targetType: "user", targetId: viewer.email });
    return { ok: true };
  },
});
