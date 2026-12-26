/**
 * Fills the organisation's signature block in a document ("For The Gathering & Co." followed by
 * Signature / Full name / Title / Date lines). If the document has no such block, one is added at the end.
 */
export type OrgSignature = { imageUrl?: string | null; name: string; title: string; date: string };

const ORG_HEADING = /^\s*\**\s*(?:for\s+(?:and\s+on\s+behalf\s+of\s+)?)?the gathering\s*(?:&|and)\s*co\.?\s*\**\s*:?\s*$/i;
const LINE = (label: string) => new RegExp(`^\\s*\\**\\s*${label}\\s*\\**\\s*[:\\-–]?\\s*(?:_{2,}|\\.{3,}|\\[[^\\]]*\\])?\\s*$`, "i");
const SIG = LINE("signature|signed|sign");
const NAME = LINE("full name|name|signatory(?: name)?");
const TITLE = LINE("title|position|designation|role");
const DATE = LINE("date|dated");

function sigLines(s: OrgSignature) {
  const mark = s.imageUrl ? `![Signature of ${s.name}](${s.imageUrl})` : `*${s.name}* (signed electronically)`;
  return { sig: `Signature: ${mark}`, name: `Full name: **${s.name}**`, title: `Title: **${s.title || "For The Gathering & Co."}**`, date: `Date: **${s.date}**` };
}

export function fillOrgSignature(text: string, s: OrgSignature): { text: string; found: boolean } {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => ORG_HEADING.test(l));
  const out = sigLines(s);
  if (start >= 0) {
    const done = { sig: false, name: false, title: false, date: false };
    for (let i = start + 1; i < lines.length && i <= start + 16; i++) {
      const l = lines[i];
      if (!l.trim()) continue;
      // The next party's block starts with another bold heading line.
      if (/^\s*\*\*[^*]+\*\*\s*:?\s*$/.test(l) && !SIG.test(l) && !NAME.test(l) && !TITLE.test(l) && !DATE.test(l)) break;
      if (!done.sig && (SIG.test(l) || /^\s*signature\s*:/i.test(l))) { lines[i] = out.sig; done.sig = true; continue; }
      if (!done.name && (NAME.test(l) || /^\s*full name\s*:/i.test(l))) { lines[i] = out.name; done.name = true; continue; }
      if (!done.title && (TITLE.test(l) || /^\s*title\s*:/i.test(l))) { lines[i] = out.title; done.title = true; continue; }
      if (!done.date && (DATE.test(l) || /^\s*date\s*:/i.test(l))) { lines[i] = out.date; done.date = true; continue; }
    }
    const missing = (["sig", "name", "title", "date"] as const).filter((k) => !done[k]).map((k) => out[k]);
    if (missing.length) lines.splice(start + 1, 0, "", ...missing.flatMap((m) => [m, ""]));
    return { text: lines.join("\n"), found: true };
  }
  return { text: `${text.trimEnd()}\n\n**For The Gathering & Co.**\n\n${out.sig}\n\n${out.name}\n\n${out.title}\n\n${out.date}\n`, found: false };
}
