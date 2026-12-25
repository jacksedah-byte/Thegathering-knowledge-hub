import { Email } from "@convex-dev/auth/providers/Email";
import { RandomReader, generateRandomString } from "@oslojs/crypto/random";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { holidayLogo } from "../../lib/holiday";

/**
 * Email one-time-code sign-in. Codes are sent through Resend from the
 * organisation's verified domain.
 *
 * Convex environment variables:
 * - RESEND_API_KEY (required): a Resend key with sending access.
 * - AUTH_EMAIL_FROM (optional): the sender, by default
 *   "The Gathering & Co. <noreply@thegatheringandco.online>".
 * - SITE_URL (optional): the Hub's address, shown in the email.
 */
export const emailOtp = Email({
  id: "email-otp",
  maxAge: 60 * 15, // 15 minutes
  async generateVerificationToken() {
    const random: RandomReader = {
      read(bytes: Uint8Array) {
        crypto.getRandomValues(bytes);
      },
    };
    return generateRandomString(random, "0123456789", 6);
  },
  sendVerificationRequest: sendCode as unknown as (params: {
    identifier: string;
    token: string;
  }) => Promise<void>,
});

/** Convex Auth passes the action context as a second argument, which its Email helper's type leaves out. */
async function sendCode(
  { identifier: email, token }: { identifier: string; token: string },
  ctx?: ActionCtx,
) {
  if (!ctx) throw new Error("Sign-in is unavailable. Please try again later.");
  // Invitation only: a code goes to members and invited people, and to nobody else.
  // An uninvited address gets no email and no hint, so the page cannot be used to
  // find out who has an account.
  const allowed = await ctx.runQuery(internal.invitations.codeAllowed, {
    email,
  });
  if (!allowed) {
    await ctx.runMutation(internal.invitations.recordBlocked, { email });
    return;
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new Error(
      "RESEND_API_KEY is not set on this Convex deployment, so sign-in codes cannot be sent.",
    );
  }
  const from =
    process.env.AUTH_EMAIL_FROM ||
    "The Gathering & Co. <noreply@thegatheringandco.online>";
  const site = (process.env.SITE_URL || "").replace(/\/+$/, "");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `${token} is your Knowledge Hub sign-in code`,
      html: otpHtml(token, site, email),
      text: otpText(token, site, email),
    }),
  });
  if (!response.ok) {
    // Report the status and Resend's message only; never the request.
    let detail = "";
    try {
      const body = (await response.json()) as { message?: unknown };
      if (typeof body.message === "string") detail = `: ${body.message}`;
    } catch {
      // ignore unreadable bodies
    }
    throw new Error(
      `Could not send the sign-in code (HTTP ${response.status})${detail}`,
    );
  }
}

function codeLink(site: string, email: string) {
  return `${site}/auth?step=code&email=${encodeURIComponent(email)}`;
}

function otpText(token: string, site: string, email: string) {
  return [
    "The Gathering & Co. Knowledge Hub",
    "",
    `Your sign-in code is ${token}`,
    "",
    site
      ? `Enter it here, on the code page: ${codeLink(site, email)}`
      : "Enter it on the sign-in page.",
    "It expires in 15 minutes and can be used once.",
    "If you did not ask to sign in, you can ignore this email.",
    "",
    "Good things happen when people come together.",
  ].join("\n");
}

function otpHtml(token: string, site: string, email: string) {
  const logo = site ? `${site}${holidayLogo("/brand/logo-horizontal-white-green.png")}` : "";
  const digits = token
    .split("")
    .map(
      (d) =>
        `<td style="width:44px;height:54px;border:1px solid #D9D2C7;background:#FFFFFF;font:700 26px Montserrat,Arial,sans-serif;color:#1F3954;text-align:center">${d}</td><td style="width:8px"></td>`,
    )
    .join("");
  return `<!doctype html>
<html><body style="margin:0;background:#FAF6F0;font-family:Montserrat,Arial,sans-serif;color:#1B1411">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F0;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #EFE7DC">
<tr><td style="background:#1F3954;border-bottom:3px solid #33CC7A;padding:22px 28px">
${logo ? `<img src="${logo}" alt="The Gathering &amp; Co." height="40" style="display:block;height:40px;border:0">` : `<span style="font:700 18px Montserrat,Arial,sans-serif;color:#FFFFFF">The Gathering &amp; Co.</span>`}
</td></tr>
<tr><td style="padding:32px 28px 8px">
<p style="margin:0;font:800 11px Montserrat,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1A8F52">Knowledge Hub</p>
<h1 style="margin:8px 0 0;font:700 22px Montserrat,Arial,sans-serif;color:#1F3954">Your sign-in code</h1>
<p style="margin:12px 0 22px;font:400 14px/22px Montserrat,Arial,sans-serif;color:#1B1411">Enter this code on the sign-in page to open the Knowledge Hub.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>${digits}</tr></table>
<p style="margin:22px 0 0;font:400 12px/20px Montserrat,Arial,sans-serif;color:#5B5550">The code expires in 15 minutes and can be used once. If you did not ask to sign in, you can ignore this email.</p>
</td></tr>
<tr><td style="padding:24px 28px 28px">${site ? `<a href="${codeLink(site, email)}" style="display:inline-block;padding:12px 20px;background:#1F3954;font:700 13px Montserrat,Arial,sans-serif;color:#FFFFFF;text-decoration:none">Enter my code</a><p style="margin:12px 0 0;font:400 12px/19px Montserrat,Arial,sans-serif;color:#5B5550">Opens the code page for ${email.replace(/[&<>"']/g, "")}.</p>` : ""}</td></tr>
<tr><td style="background:#1F3954;border-top:3px solid #33CC7A;padding:14px 28px;font:400 11px Montserrat,Arial,sans-serif;color:#FAF6F0">Good things happen when <span style="color:#33CC7A">people come together.</span></td></tr>
</table>
</td></tr></table>
</body></html>`;
}
