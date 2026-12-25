/**
 * Joining: the documents a new member must read and sign, sent to their company address as soon as
 * the Hub knows it, with a deadline. Until everything is signed, the first thing they see in the Hub
 * is the welcome deck (/welcome). If the deadline passes with anything unsigned, their access pauses
 * to their own documents and signing pages until it is signed, or until an administrator gives more
 * time. Signed copies are the record; nothing here changes them.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, logAudit } from "./access";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import { isOrgEmail, isOwnerEmail, normEmail, OWNER_EMAILS } from "./orgDomain";
import { createStarterPack } from "./starters";
import { needsSignature } from "../lib/stages";
import { packForCapacity, ROLE_PACK_BY_KEY, ROLE_PACKS, type RolePack } from "../lib/role-packs";

const DAY = 86_400_000;
const DEFAULT_DAYS = 7;
const DAYS_KEY = "joining.signingDays";
/** Leadership is never locked out by a deadline (someone must be able to fix things). */
const NEVER_HELD = ["admin", "ceo"];
const GONE = new Set(["archived", "superseded"]);

export async function joiningDays(ctx: QueryCtx | MutationCtx) {
  const row = await ctx.db.query("hubSettings").withIndex("by_key", (q) => q.eq("key", DAYS_KEY)).first();
  const n = Number(row?.value);
  return Number.isFinite(n) && n >= 1 && n <= 60 ? Math.round(n) : DEFAULT_DAYS;
}

function packFor(roleKey: string | undefined, title: string | undefined): RolePack {
  return (roleKey && ROLE_PACK_BY_KEY[roleKey]) || packForCapacity(title) || ROLE_PACK_BY_KEY["team-member"] || ROLE_PACKS[0];
}

/** What a role signs, and what it reads before starting. */
function refsOf(pack: RolePack) {
  const sign: string[] = [];
  const read: string[] = [];
  for (const step of pack.steps) {
    if (step.key === "sign") for (const r of step.refs) if (!sign.includes(r)) sign.push(r);
  }
  for (const step of pack.steps) {
    if (step.key !== "onboard" && step.key !== "role") continue;
    for (const r of step.refs) if (!sign.includes(r) && !read.includes(r)) read.push(r);
  }
  return { sign, read };
}

async function docByRef(ctx: QueryCtx | MutationCtx, ref: string) {
  const doc = await ctx.db.query("documents").withIndex("by_ref", (q) => q.eq("ref", ref)).first();
  return doc && !GONE.has(doc.status) ? doc : null;
}

async function rowsFor(ctx: QueryCtx | MutationCtx, email: string) {
  const rows = await ctx.db.query("signatureSigners").withIndex("by_email", (q) => q.eq("email", email)).collect();
  const out: { row: Doc<"signatureSigners">; req: Doc<"signatureRequests"> }[] = [];
  for (const row of rows) {
    const req = await ctx.db.get(row.requestId);
    if (req) out.push({ row, req });
  }
  return out;
}

async function latestPack(ctx: QueryCtx | MutationCtx, email: string) {
  const packs = await ctx.db.query("starterPacks").withIndex("by_email", (q) => q.eq("email", email)).collect();
  return packs.sort((a, b) => b.sentAt - a.sentAt)[0] ?? null;
}

/** The documents in a pack that still need this person's signature. */
async function stillToSign(ctx: QueryCtx | MutationCtx, pack: Doc<"starterPacks">) {
  const rows = await rowsFor(ctx, pack.email);
  const signed = new Set(rows.filter((r) => r.row.status === "signed").map((r) => r.req.documentRef));
  return pack.documents.filter((d) => d.action === "sign" && !signed.has(d.ref));
}

/** Is this account on hold for a missed signing deadline? Used by getViewer on every request. */
export async function signingHoldFor(ctx: QueryCtx | MutationCtx, user: Doc<"users">, role: string) {
  const email = normEmail(user.email);
  if (!email || NEVER_HELD.includes(role) || isOwnerEmail(email)) return { hold: false as const, dueAt: undefined };
  const pack = await latestPack(ctx, email);
  if (!pack || pack.completedAt || !pack.dueAt) return { hold: false as const, dueAt: pack?.completedAt ? undefined : pack?.dueAt };
  return { hold: pack.dueAt < Date.now(), dueAt: pack.dueAt };
}

/** The account a pack is sent from when nobody pressed Send: whoever invited them, else an owner. */
async function packSender(ctx: MutationCtx, inviterId?: Id<"users">) {
  const inviter = inviterId ? await ctx.db.get(inviterId) : null;
  if (inviter && !inviter.accessRevoked) return { name: inviter.name ?? "The Gathering & Co.", title: inviter.title ?? "", userId: inviter._id };
  for (const email of OWNER_EMAILS) {
    const owner = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
    if (owner) return { name: owner.name ?? "The Gathering & Co.", title: owner.title ?? "", userId: owner._id };
  }
  const admin = (await ctx.db.query("users").take(500)).find((u) => u.role === "admin" && !u.accessRevoked);
  return admin ? { name: admin.name ?? "The Gathering & Co.", title: admin.title ?? "", userId: admin._id } : null;
}

/**
 * Sends the role's documents to a company address the first time the Hub sees it (an invitation, or
 * a member's first sign-in since this started). Skips owners, anyone who already has a pack, and
 * documents they have already signed or already have a signing link for.
 */
export const autoPack = internalMutation({
  args: { email: v.string(), name: v.optional(v.string()), title: v.optional(v.string()), inviterId: v.optional(v.id("users")) },
  handler: async (ctx, a) => {
    const email = normEmail(a.email);
    if (!isOrgEmail(email) || isOwnerEmail(email)) return { sent: false, reason: "not a member address" };
    if (await latestPack(ctx, email)) return { sent: false, reason: "already has a pack" };
    const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
    if (user?.accessRevoked) return { sent: false, reason: "access ended" };
    const name = (a.name || user?.name || email.split("@")[0]).trim();
    const pack = packFor(undefined, a.title || user?.title);
    const rows = await rowsFor(ctx, email);
    const handled = new Set(rows.filter((r) => r.row.status !== "declined").map((r) => r.req.documentRef));
    const { sign, read } = refsOf(pack);
    const ids: Id<"documents">[] = [];
    let signCount = 0;
    for (const ref of sign) {
      if (handled.has(ref)) continue;
      const doc = await docByRef(ctx, ref);
      if (doc && needsSignature(doc) && (doc.content ?? "").trim()) { ids.push(doc._id); signCount++; }
    }
    for (const ref of read) {
      const doc = await docByRef(ctx, ref);
      if (doc) ids.push(doc._id);
    }
    if (signCount === 0) return { sent: false, reason: "nothing left to sign" };
    const sender = await packSender(ctx, a.inviterId);
    if (!sender) return { sent: false, reason: "no administrator" };
    const days = await joiningDays(ctx);
    const dueAt = Date.now() + days * DAY;
    const result = await createStarterPack(ctx, { name, email, pack, documentIds: ids, days: Math.max(days, 30), sender, dueAt, auto: true, skipAccessCheck: true });
    await ctx.db.insert("notifications", {
      title: `Starter pack sent to ${name}`,
      body: `${email} received the ${pack.label} pack automatically: ${result.toSign} to sign by ${fmt(dueAt)}, ${result.toRead} to read.`,
      kind: "info", link: "/signatures", audienceRole: "admin", readBy: [], createdAt: Date.now(),
    });
    return { sent: true, ...result };
  },
});

/** Called after every signature: closes the pack when nothing is left, and lifts a hold. */
export async function afterJoiningSignature(ctx: MutationCtx, email: string) {
  const pack = await latestPack(ctx, normEmail(email));
  if (!pack || pack.completedAt) return;
  const left = await stillToSign(ctx, pack);
  if (left.length > 0) return;
  const now = Date.now();
  await ctx.db.patch(pack._id, { completedAt: now, onHoldAt: undefined });
  await ctx.db.insert("notifications", {
    title: `${pack.name} has signed everything`,
    body: pack.onHoldAt ? `Every document in their pack is signed, so their Hub access is back.` : `Every document in their starter pack is signed.`,
    kind: "info", link: "/signatures", audienceRole: "admin", readBy: [], createdAt: now,
  });
  await logAudit(ctx, { actor: pack.name, action: "joining.complete", targetType: "person", targetId: pack.email, detail: pack.onHoldAt ? "Signed everything; access restored" : "Signed everything" });
}

const fmt = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });

/* ---------------- what the member sees ---------------- */

/** For the guard and the banner: is there a pack still open for me, and am I on hold? */
export const status = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const pack = await latestPack(ctx, normEmail(viewer.email));
    if (!pack || pack.completedAt) return { open: false, onHold: false, dueAt: null, left: 0, total: 0 };
    const left = await stillToSign(ctx, pack);
    const total = pack.documents.filter((d) => d.action === "sign").length;
    if (left.length === 0) return { open: false, onHold: false, dueAt: null, left: 0, total };
    return { open: true, onHold: Boolean(viewer.signingHold), dueAt: pack.dueAt ?? null, left: left.length, total };
  },
});

/** Why each kind of document matters, in plain words, for the welcome deck. */
const WHY: Record<string, string> = {
  "TGC-PACK-005": "Protects the people, partners and plans you will hear about. We can only share confidential work with you once it is signed.",
  "TGC-POL-001": "Sets out how we work together and what we can expect of each other. Everyone at the company works by it.",
};
const WHY_SIGN = "Part of your appointment. Until it is signed we cannot confirm your place or give you full access.";
const WHY_READ = "How we work day to day. When you sign your appointment you agree to work by it.";

/** The welcome deck: what to read and sign, why it matters, and by when. */
export const deck = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const email = normEmail(viewer.email);
    const pack = await latestPack(ctx, email);
    const rows = await rowsFor(ctx, email);
    const role = pack ? ROLE_PACK_BY_KEY[pack.roleKey] ?? packFor(undefined, viewer.title) : packFor(undefined, viewer.title);
    const planned = pack?.documents ?? [...refsOf(role).sign.map((ref) => ({ ref, title: "", action: "sign" as const })), ...refsOf(role).read.map((ref) => ({ ref, title: "", action: "read" as const }))];
    const site = siteUrl();
    const sign = [];
    const read = [];
    for (const item of planned) {
      const doc = await docByRef(ctx, item.ref);
      if (!doc) continue;
      if (item.action === "sign") {
        const mine = rows.filter((r) => r.req.documentRef === item.ref).sort((a, b) => b.req.createdAt - a.req.createdAt);
        const done = mine.find((r) => r.row.status === "signed");
        const open = mine.find((r) => r.row.status === "pending" && r.req.status === "pending");
        sign.push({
          ref: doc.ref, title: doc.title, about: doc.description, why: WHY[doc.ref] ?? WHY_SIGN,
          status: done ? "signed" : open ? "to-sign" : "not-sent",
          signedAt: done?.row.signedAt ?? null,
          url: open ? `/sign/${open.row.token}` : null,
        });
      } else {
        const links = await ctx.db.query("shareLinks").withIndex("by_document", (q) => q.eq("documentId", doc._id)).collect();
        const link = links.filter((l) => normEmail(l.recipientEmail) === email && !l.revoked && (!l.expiresAt || l.expiresAt > Date.now())).sort((a, b) => b.createdAt - a.createdAt)[0];
        read.push({ ref: doc.ref, title: doc.title, about: doc.description, why: WHY[doc.ref] ?? WHY_READ, url: link ? `${site}/s/${link.token}` : `/documents/${doc._id}` });
      }
    }
    const left = sign.filter((s) => s.status !== "signed").length;
    return {
      name: (viewer.name || "").split(" ")[0] || viewer.name,
      role: role.label,
      dueAt: pack && !pack.completedAt ? pack.dueAt ?? null : null,
      onHold: Boolean(viewer.signingHold),
      days: await joiningDays(ctx),
      sign,
      read,
      left,
      complete: left === 0,
    };
  },
});

/* ---------------- for administrators ---------------- */

export const openPacks = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !NEVER_HELD.includes(viewer.role)) return null;
    const packs = (await ctx.db.query("starterPacks").order("desc").take(500)).filter((p) => !p.completedAt && p.dueAt);
    const latest = new Map<string, Doc<"starterPacks">>();
    for (const p of packs) if (!latest.has(p.email)) latest.set(p.email, p);
    const out = [];
    for (const p of latest.values()) {
      const left = await stillToSign(ctx, p);
      if (left.length === 0) continue;
      const leftRefs = new Set(left.map((d) => d.ref));
      const documents = [];
      for (const d of p.documents) {
        const doc = await docByRef(ctx, d.ref);
        if (doc) documents.push({ id: doc._id, ref: d.ref, title: d.title, action: d.action, signed: d.action === "sign" && !leftRefs.has(d.ref) });
      }
      out.push({ email: p.email, name: p.name, roleKey: p.roleKey, role: ROLE_PACK_BY_KEY[p.roleKey]?.label ?? p.roleKey, dueAt: p.dueAt!, onHold: p.dueAt! < Date.now(), left: left.map((d) => d.title), total: p.documents.filter((d) => d.action === "sign").length, auto: Boolean(p.auto), documents });
    }
    return { days: await joiningDays(ctx), people: out.sort((a, b) => a.dueAt - b.dueAt) };
  },
});

/** Give someone more time; lifts a hold straight away. */
export const extend = mutation({
  args: { email: v.string(), days: v.number() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || !NEVER_HELD.includes(viewer.role)) throw new Error("Only the CEO or an administrator can change signing deadlines.");
    const pack = await latestPack(ctx, normEmail(a.email));
    if (!pack || pack.completedAt) throw new Error("This person has nothing left to sign.");
    const days = Math.min(Math.max(Math.round(a.days), 1), 60);
    const dueAt = Math.max(Date.now(), pack.dueAt ?? 0) + days * DAY;
    await ctx.db.patch(pack._id, { dueAt, onHoldAt: undefined, reminders: [], extendedBy: viewer.name });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "joining.extended", targetType: "person", targetId: pack.email, detail: `+${days} days, now due ${fmt(dueAt)}` });
    return { dueAt };
  },
});

/** How many days new members have to sign (applies to packs sent from now on). */
export const setDays = mutation({
  args: { days: v.number() },
  handler: async (ctx, a) => {
    const viewer = await getViewer(ctx);
    if (!viewer || viewer.role !== "admin") throw new Error("Only an administrator can change this.");
    const days = Math.min(Math.max(Math.round(a.days), 1), 60);
    const row = await ctx.db.query("hubSettings").withIndex("by_key", (q) => q.eq("key", DAYS_KEY)).first();
    if (row) await ctx.db.patch(row._id, { value: days, updatedAt: Date.now(), updatedBy: viewer.name });
    else await ctx.db.insert("hubSettings", { key: DAYS_KEY, value: days, updatedAt: Date.now(), updatedBy: viewer.name });
    await logAudit(ctx, { actor: viewer.name, actorId: viewer.userId, action: "joining.days", targetType: "setting", targetId: DAYS_KEY, detail: `${days} days` });
  },
});

/* ---------------- reminders ---------------- */

/** Daily: reminders 3 days and 1 day before, on the day, and a notice when access pauses. */
export const remind = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const packs = (await ctx.db.query("starterPacks").order("desc").take(800)).filter((p) => !p.completedAt && p.dueAt);
    const seen = new Set<string>();
    for (const p of packs) {
      if (seen.has(p.email)) continue;
      seen.add(p.email);
      const left = await stillToSign(ctx, p);
      if (left.length === 0) {
        await ctx.db.patch(p._id, { completedAt: now });
        continue;
      }
      const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", p.email)).first();
      if (user?.accessRevoked) continue;
      const rows = await rowsFor(ctx, p.email);
      const links = left.map((d) => {
        const open = rows.filter((r) => r.req.documentRef === d.ref && r.row.status === "pending" && r.req.status === "pending").sort((a, b) => b.req.createdAt - a.req.createdAt)[0];
        return { title: d.title, ref: d.ref, url: open ? `${siteUrl()}/sign/${open.row.token}` : `${siteUrl()}/my-documents` };
      });
      const daysLeft = Math.ceil((p.dueAt! - now) / DAY);
      if (p.dueAt! <= now) {
        if (p.onHoldAt) continue;
        await ctx.db.patch(p._id, { onHoldAt: now });
        await ctx.db.insert("notifications", {
          title: `${p.name}'s access is paused`,
          body: `${p.name} did not sign ${left.length} document${left.length === 1 ? "" : "s"} by ${fmt(p.dueAt!)}. They can still sign; access comes back when they do. You can give more time from Signatures.`,
          kind: "reminder", link: "/signatures", audienceRole: "admin", readBy: [], createdAt: now,
        });
        await ctx.scheduler.runAfter(0, internal.joining.remindEmail, { name: p.name, email: p.email, dueAt: p.dueAt!, kind: "hold", links });
        continue;
      }
      const sent = p.reminders ?? [];
      let kind: "soon" | "last" | null = null;
      if (daysLeft <= 1 && !sent.includes(1)) kind = "last";
      else if (daysLeft <= 3 && !sent.includes(3)) kind = "soon";
      if (!kind) continue;
      await ctx.db.patch(p._id, { reminders: kind === "last" ? [3, 1] : [3] });
      await ctx.scheduler.runAfter(0, internal.joining.remindEmail, { name: p.name, email: p.email, dueAt: p.dueAt!, kind, links });
    }
  },
});

export const remindEmail = internalAction({
  args: {
    name: v.string(),
    email: v.string(),
    dueAt: v.number(),
    kind: v.union(v.literal("soon"), v.literal("last"), v.literal("hold")),
    links: v.array(v.object({ title: v.string(), ref: v.string(), url: v.string() })),
  },
  handler: async (_ctx, a) => {
    const due = fmt(a.dueAt);
    const subject = a.kind === "hold"
      ? "Your Hub access is paused until your documents are signed"
      : a.kind === "last" ? `Last day to sign your documents: ${due}` : `Please sign your documents by ${due}`;
    const paragraphs = a.kind === "hold"
      ? [`Hello ${a.name},`, `The documents below were due by ${due} and are still unsigned, so your access to the Knowledge Hub is paused. We cannot continue with your appointment until they are signed.`, "Sign them now and your access comes back straight away. If you need more time or have a question, reply to hello@thegatheringandco.online."]
      : [`Hello ${a.name},`, `${a.links.length} of your documents still need your signature. Please sign them by ${due}. If anything is still unsigned then, your access to the Knowledge Hub is paused and we cannot continue with your appointment until it is signed.`];
    await sendEmail({
      to: a.email,
      subject,
      html: brandedEmail({ eyebrow: a.kind === "hold" ? "Access paused" : "Reminder", heading: a.kind === "hold" ? "Your documents are overdue" : `Sign by ${due}`, paragraphs, sections: [{ title: `To sign (${a.links.length})`, intro: "Open each one, read it and sign it online.", links: a.links.map((l) => ({ label: l.title, note: l.ref, url: l.url })) }], footnote: "These links are personal to you. Please don't forward them." }),
      text: [...paragraphs, "", ...a.links.map((l) => `${l.title}: ${l.url}`)].join("\n"),
    });
  },
});
