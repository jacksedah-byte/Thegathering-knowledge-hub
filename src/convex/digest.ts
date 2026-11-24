/**
 * The morning email: one message per person with what is due today, what is overdue and what
 * is coming this week, from the Knowledge Hub and GatherOS together.
 */
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { brandedEmail, sendEmail, siteUrl } from "./emails";
import type { CalItem } from "../lib/calendar";

const DAY = 86_400_000;

export const send = internalAction({
  args: {},
  handler: async (ctx) => {
    const people = await ctx.runQuery(internal.calendar.digestRecipients, {});
    const now = Date.now();
    // The day in Nairobi.
    const startToday = Math.floor((now + 3 * 3600_000) / DAY) * DAY - 3 * 3600_000;
    const from = startToday, to = startToday + 7 * DAY;
    const site = siteUrl();
    for (const p of people) {
      const local = (await ctx.runQuery(internal.calendar.digestItems, { viewer: p.viewer, from, to })) as CalItem[];
      const remote = ((await ctx.runAction(internal.tgc.ask, { to: "os", type: "calendar", payload: { viewer: p.viewer, scope: { kind: "me" }, from, to } })) as CalItem[] | null) ?? [];
      const items = [...local, ...remote].filter((i) => !i.done && !i.busy);
      const overdue = items.filter((i) => i.overdue);
      const today = items.filter((i) => !i.overdue && i.start < startToday + DAY);
      const week = items.filter((i) => !i.overdue && i.start >= startToday + DAY).slice(0, 15);
      if (!overdue.length && !today.length) continue;
      const fmt = (i: CalItem) => ({ label: i.title, note: `${i.kind} · ${i.source === "os" ? "GatherOS" : "Knowledge Hub"}${i.allDay ? "" : ` · ${new Date(i.start).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })}`}${i.department ? ` · ${i.department}` : ""}`, url: /^https?:/.test(i.href) ? i.href : `${site}${i.href}` });
      const sections = [
        { title: `Overdue (${overdue.length})`, links: overdue.slice(0, 15).map(fmt) },
        { title: `Today (${today.length})`, links: today.slice(0, 20).map(fmt) },
        { title: "Coming this week", links: week.map(fmt) },
      ];
      const paragraphs = [`Good morning ${p.name.split(" ")[0]},`, "Here is what is waiting for you today across the Knowledge Hub and GatherOS."];
      await sendEmail({
        to: p.viewer.email,
        subject: `Your day: ${today.length} today${overdue.length ? `, ${overdue.length} overdue` : ""}`,
        html: brandedEmail({ eyebrow: "Your day", heading: "What's on today", paragraphs, sections, button: { label: "Open my calendar", url: `${site}/calendar` }, footnote: "You get this email on days when something is due. Turn it off in My workspace › Notifications." }),
        text: [...paragraphs, "", ...sections.flatMap((s) => [s.title, ...s.links.map((l) => `- ${l.label} (${l.note})`), ""])].join("\n"),
      });
    }
  },
});
