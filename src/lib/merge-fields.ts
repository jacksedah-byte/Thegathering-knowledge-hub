/**
 * The blanks in a document: [bracketed placeholders] and "Label: [ ]" lines.
 * Used by the Send for signature dialog (to show a form and a live preview) and
 * by the server (to freeze the filled text everyone signs).
 */

export type MergeField = {
  key: string;
  label: string;
  kind: "token" | "blank";
  /** A few words either side, so the sender can see where the value goes. */
  context: string;
  /** How many places in the document this value fills. */
  count: number;
  /** Choices written into the placeholder, e.g. [employee / volunteer / other]. */
  options: string[];
  /** True when the blank sits in a table, such as a signature block. */
  inTable: boolean;
};

const TOKEN = /\[([^[\]\n]{2,140})\](?!\()/g;
const BLANK = /(\*\*)?([A-Za-z][^:|\n*[\]]{1,80}?):(\*\*)?[ \t]*\[ \]/g;
const SIGNATURE_LABEL = /signature/i;
export const SIGNED_ELECTRONICALLY = "signed electronically (see the signature page)";

function snippet(text: string, at: number, length: number) {
  const from = Math.max(0, at - 50);
  const to = Math.min(text.length, at + length + 50);
  return `${from > 0 ? "…" : ""}${text.slice(from, to).replace(/[*#|>]/g, "").replace(/\s+/g, " ").trim()}${to < text.length ? "…" : ""}`;
}

/** [date] and [Date] are the same blank; an all-capitals code such as [NUMBER] is kept apart from [number]. */
function lineOf(text: string, at: number) {
  const from = text.lastIndexOf("\n", at) + 1;
  const to = text.indexOf("\n", at);
  return text.slice(from, to === -1 ? text.length : to);
}

function tokenKey(inner: string) {
  const text = inner.trim().replace(/\s+/g, " ");
  return /^[A-Z0-9 ]+$/.test(text) ? `t:^${text.toLowerCase()}` : `t:${text.toLowerCase()}`;
}

/** Every blank in the document, in reading order. */
export function findFields(content: string): MergeField[] {
  const found: { at: number; field: MergeField }[] = [];
  const byKey = new Map<string, MergeField>();

  const seen = new Map<string, number>();
  for (const m of content.matchAll(BLANK)) {
    const label = m[2].trim();
    if (SIGNATURE_LABEL.test(label)) continue;
    const base = label.toLowerCase();
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const field: MergeField = { key: `b:${base}#${n}`, label: n === 0 ? label : `${label} (${n + 1})`, kind: "blank", context: snippet(content, m.index ?? 0, m[0].length), count: 1, options: [], inTable: lineOf(content, m.index ?? 0).trimStart().startsWith("|") };
    found.push({ at: m.index ?? 0, field });
  }

  for (const m of content.matchAll(TOKEN)) {
    const inner = m[1].trim();
    if (!inner || /^x$/i.test(inner)) continue;
    const key = tokenKey(inner);
    const existing = byKey.get(key);
    if (existing) {
      existing.count++;
      continue;
    }
    const parts = inner.split(" / ").map((p) => p.trim()).filter(Boolean);
    const field: MergeField = { key, label: inner.charAt(0).toUpperCase() + inner.slice(1), kind: "token", context: snippet(content, m.index ?? 0, m[0].length), count: 1, options: parts.length >= 3 ? parts : [], inTable: false };
    byKey.set(key, field);
    found.push({ at: m.index ?? 0, field });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.field);
}

function clean(value: string) {
  return value.replace(/[\r\n]+/g, " ").replace(/\|/g, "/").replace(/[[\]]/g, "").trim().slice(0, 400);
}

/** The document with the given values written into its blanks. Blanks with no value are left as they are. */
export function fillFields(content: string, values: Record<string, string>): string {
  const seen = new Map<string, number>();
  let out = content.replace(BLANK, (whole, open: string | undefined, rawLabel: string, close: string | undefined) => {
    const label = rawLabel.trim();
    const head = `${open ?? ""}${rawLabel}:${close ?? ""}`;
    if (SIGNATURE_LABEL.test(label)) return `${head} ${SIGNED_ELECTRONICALLY}`;
    const base = label.toLowerCase();
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const value = clean(values[`b:${base}#${n}`] ?? "");
    return value ? `${head} ${value}` : whole;
  });
  out = out.replace(TOKEN, (whole, inner: string) => {
    const value = clean(values[tokenKey(inner)] ?? "");
    return value || whole;
  });
  return out;
}

/** Today's date in Nairobi, written the way our documents write dates: 16 November 2026. */
export function todayLong(now: number = Date.now()) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(now));
}

const DATE_LABEL = /^(date|today'?s date|effective date|date of signing|date signed|date of this (agreement|letter))$/;
const SIGNER_NAME = /^(full legal name|full name|recipient'?s? name|name of (the )?(recipient|volunteer|collaborator)|volunteer name|collaborator name)$/;

/** Values the Hub can work out by itself: today's date, the year, and the first signer's name and email. */
export function autoValues(
  fields: MergeField[],
  known: { now?: number; signerName?: string; signerEmail?: string; senderName?: string },
): Record<string, string> {
  const today = todayLong(known.now);
  const year = today.slice(-4);
  const out: Record<string, string> = {};
  for (const f of fields) {
    const base = f.key.slice(2).replace(/^\^/, "").replace(/#\d+$/, "");
    const first = f.kind === "token" || f.key.endsWith("#0");
    let value = "";
    if (DATE_LABEL.test(base)) value = today;
    else if (base === "year") value = year;
    else if (SIGNER_NAME.test(base) && first) value = known.signerName?.trim() ?? "";
    else if (base === "first name") value = known.signerName?.trim().split(/\s+/)[0] ?? "";
    else if ((base === "email" || (base === "email address" && f.kind === "blank")) && first) value = known.signerEmail?.trim() ?? "";
    else if (base === "name" && f.kind === "blank" && f.inTable && first) value = known.senderName?.trim() ?? "";
    if (value) out[f.key] = value;
  }
  return out;
}

/** How many blanks are still open after filling. */
export function openFields(content: string, values: Record<string, string>) {
  const filled = fillFields(content, values);
  return findFields(filled).length;
}
