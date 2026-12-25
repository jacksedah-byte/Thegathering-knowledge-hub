/**
 * Sign-off for company documents: which documents need the approver's signature, and how a
 * sign-off fills the document's own placeholders ([effective date], [YEAR] in its reference, …).
 */
import { needsSignature } from "./stages";

/** Company documents the approver signs off: everything with text except personal agreements and templates. */
export function needsSignOff(doc: { ref: string; category: string; content?: string | null; status: string }) {
  if (needsSignature(doc)) return false; // agreements are signed by the person, with Send for signature
  if (doc.category === "templates") return false; // forms and templates are filled in each time
  if (["archived", "superseded"].includes(doc.status)) return false;
  return Boolean(doc.content?.trim());
}

export type SignOffFacts = { name: string; title: string; signedAt: number; effectiveAt: number };

export function longDate(at: number) {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });
}

/** Fills the document's sign-off placeholders from the sign-off: effective date, approver, year. */
export function applySignOff(content: string, s: SignOffFacts | null | undefined) {
  if (!s || !content) return content;
  const effective = longDate(s.effectiveAt);
  const year = new Date(s.effectiveAt).toLocaleDateString("en-GB", { year: "numeric", timeZone: "Africa/Nairobi" });
  const fillLine = (line: string) => {
    // Tables are often registers whose headers read [Approved by] or [Effective]: leave them as they are.
    if (/^\s*\|/.test(line)) return line;
    let out = line
      .replace(/\[\s*(effective date|date of effect|date effective|effective from|commencement date|date approved|approval date|date of approval)\s*\]/gi, effective)
      .replace(/\[\s*(approved by|approver|approving officer|signed off by)\s*\]/gi, `${s.name}${s.title ? `, ${s.title}` : ""}`);
    // A reference such as TGCO/POL/COC/[YEAR] takes the year the document takes effect.
    if (/\b(?:Reference|Ref\.?)\b/i.test(out)) out = out.replace(/\[\s*YEAR\s*\]/gi, year);
    // A line that names the effective date with an empty blank after it.
    out = out.replace(/^(\s*\**\s*(?:Effective date|Date of effect|Effective from)\s*:?\s*\**\s*:?\s*)(?:_{3,}|\[\s*\]|\[date\])\s*$/i, `$1${effective}`);
    return out;
  };
  const out = content.split("\n").map(fillLine).join("\n");
  return out;
}
