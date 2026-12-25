import { holidayLogo } from "../lib/holiday";
/** Branded transactional email, sent through Resend from the organisation's domain. */

export function esc(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function siteUrl() {
  return (process.env.SITE_URL || "").replace(/\/+$/, "");
}

export function brandedEmail(p: {
  eyebrow?: string;
  heading: string;
  paragraphs: string[]; // plain text, escaped here
  button?: { label: string; url: string };
  /** A list of named links, shown under the paragraphs. */
  links?: { label: string; note?: string; url: string }[];
  /** Groups of links under their own headings, e.g. "To sign" and "To read". */
  sections?: { title: string; intro?: string; links: { label: string; note?: string; url: string }[] }[];
  footnote?: string;
}) {
  const site = siteUrl();
  const logo = site ? `${site}${holidayLogo("/brand/logo-horizontal-white-green.png")}` : "";
  const body = p.paragraphs
    .map((t) => `<p style="margin:12px 0 0;font:400 14px/22px Montserrat,Arial,sans-serif;color:#1B1411">${esc(t)}</p>`)
    .join("");
  const links = p.links?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border-top:1px solid #EFE7DC">${p.links
        .map((l) => `<tr><td style="padding:12px 0;border-bottom:1px solid #EFE7DC"><a href="${esc(l.url)}" style="font:700 14px/20px Montserrat,Arial,sans-serif;color:#1F3954;text-decoration:underline">${esc(l.label)}</a>${l.note ? `<br><span style="font:400 12px/18px Montserrat,Arial,sans-serif;color:#5B5550">${esc(l.note)}</span>` : ""}</td></tr>`)
        .join("")}</table>`
    : "";
  const sections = (p.sections ?? [])
    .filter((sec) => sec.links.length)
    .map(
      (sec) =>
        `<p style="margin:26px 0 0;font:800 11px Montserrat,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1A8F52">${esc(sec.title)}</p>${sec.intro ? `<p style="margin:6px 0 0;font:400 13px/20px Montserrat,Arial,sans-serif;color:#5B5550">${esc(sec.intro)}</p>` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:10px 0 0;border-top:1px solid #EFE7DC">${sec.links
          .map((l) => `<tr><td style="padding:12px 0;border-bottom:1px solid #EFE7DC"><a href="${esc(l.url)}" style="font:700 14px/20px Montserrat,Arial,sans-serif;color:#1F3954;text-decoration:underline">${esc(l.label)}</a>${l.note ? `<br><span style="font:400 12px/18px Montserrat,Arial,sans-serif;color:#5B5550">${esc(l.note)}</span>` : ""}</td></tr>`)
          .join("")}</table>`,
    )
    .join("");
  const button = p.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 4px"><tr><td style="background:#1F3954"><a href="${esc(p.button.url)}" style="display:inline-block;padding:14px 24px;font:700 13px Montserrat,Arial,sans-serif;color:#FFFFFF;text-decoration:none">${esc(p.button.label)}</a></td></tr></table>`
    : "";
  const foot = p.footnote
    ? `<p style="margin:18px 0 0;font:400 12px/19px Montserrat,Arial,sans-serif;color:#5B5550">${esc(p.footnote)}</p>`
    : "";
  return `<!doctype html>
<html><body style="margin:0;background:#FAF6F0;font-family:Montserrat,Arial,sans-serif;color:#1B1411">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F0;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #EFE7DC">
<tr><td style="background:#1F3954;border-bottom:3px solid #33CC7A;padding:22px 28px">
${logo ? `<img src="${logo}" alt="The Gathering &amp; Co." height="40" style="display:block;height:40px;border:0">` : `<span style="font:700 18px Montserrat,Arial,sans-serif;color:#FFFFFF">The Gathering &amp; Co.</span>`}
</td></tr>
<tr><td style="padding:32px 28px 28px">
<p style="margin:0;font:800 11px Montserrat,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1A8F52">${esc(p.eyebrow ?? "Knowledge Hub")}</p>
<h1 style="margin:8px 0 0;font:700 22px Montserrat,Arial,sans-serif;color:#1F3954">${esc(p.heading)}</h1>
${body}${links}${sections}${button}${foot}
</td></tr>
<tr><td style="background:#1F3954;border-top:3px solid #33CC7A;padding:14px 28px;font:400 11px Montserrat,Arial,sans-serif;color:#FAF6F0">Good things happen when <span style="color:#33CC7A">people come together.</span></td></tr>
</table></td></tr></table>
</body></html>`;
}

/** Returns null when sent, or a short error message. Never includes the key. */
export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; attachments?: { filename: string; path?: string; content?: string }[] }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "Email is not set up (RESEND_API_KEY missing).";
  const from = process.env.AUTH_EMAIL_FROM || "The Gathering & Co. <noreply@thegatheringandco.online>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text, ...(msg.attachments?.length ? { attachments: msg.attachments } : {}) }),
    });
    if (res.ok) return null;
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { message?: unknown };
      if (typeof body.message === "string") detail += `: ${body.message}`;
    } catch {
      // ignore
    }
    return detail;
  } catch (error) {
    return error instanceof Error ? error.message : "Could not reach the email service.";
  }
}
