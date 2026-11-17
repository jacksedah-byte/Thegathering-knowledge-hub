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
  /** For blanks in a table: the heading of the column they sit in, e.g. "The Gathering & Co." or "Recipient". */
  group?: string;
  /** Plain label with no "(2)" suffix; the group tells the two apart. */
  base: string;
};

/** Word and other converters write [ ] as \[ \]; the blanks are the same either way. */
export function unescapeBlanks(content: string) {
  return content.replace(/\\([[\]])/g, "$1");
}

function stripMarks(text: string) {
  return text.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();
}

/** The heading of the table column holding position `at`, when it is in a table with a header row. */
function columnGroup(text: string, at: number): string | undefined {
  const lines = text.slice(0, at).split("\n");
  const current = lines[lines.length - 1];
  if (!current.trimStart().startsWith("|")) return undefined;
  const column = current.slice(0, current.length).split("|").length - 2;
  let i = lines.length - 2;
  while (i >= 0 && lines[i].trimStart().startsWith("|")) i--;
  const header = lines[i + 1];
  if (!header || i + 1 === lines.length - 1) return undefined;
  const cells = header.split("|").slice(1, -1).map(stripMarks);
  if (cells.length < 2 || column < 0 || column >= cells.length) return undefined;
  const name = cells[column];
  if (!name || /^(details?|party|item|field|particulars)$/i.test(name) || /^-+$/.test(name)) return undefined;
  return name;
}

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
export function findFields(raw: string): MergeField[] {
  const content = unescapeBlanks(raw);
  const found: { at: number; field: MergeField }[] = [];
  const byKey = new Map<string, MergeField>();

  const seen = new Map<string, number>();
  for (const m of content.matchAll(BLANK)) {
    const label = m[2].trim();
    if (SIGNATURE_LABEL.test(label)) continue;
    const base = label.toLowerCase();
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const group = columnGroup(content, m.index ?? 0);
    const field: MergeField = { key: `b:${base}#${n}`, label: n === 0 || group ? label : `${label} (${n + 1})`, base, group, kind: "blank", context: snippet(content, m.index ?? 0, m[0].length), count: 1, options: [], inTable: lineOf(content, m.index ?? 0).trimStart().startsWith("|") };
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
    const choices = parts.length >= 3 || (parts.length === 2 && parts.every((p) => p.length <= 40 && !/\s{2,}/.test(p)) && /^(yes|no|male|female|true|false|monthly|weekly|daily|paid|unpaid|new|renewal)\b/i.test(parts[0]));
    const label = inner.charAt(0).toUpperCase() + inner.slice(1);
    const field: MergeField = { key, label, base: label, kind: "token", context: snippet(content, m.index ?? 0, m[0].length), count: 1, options: choices ? parts : [], inTable: false };
    byKey.set(key, field);
    found.push({ at: m.index ?? 0, field });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.field);
}

function clean(value: string) {
  return value.replace(/[\r\n]+/g, " ").replace(/\|/g, "/").replace(/[[\]]/g, "").trim().slice(0, 400);
}

/** The document with the given values written into its blanks. Blanks with no value are left as they are. */
export function fillFields(raw: string, values: Record<string, string>): string {
  const content = unescapeBlanks(raw);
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
const ORGANISATION = /gathering/i;

/** Values the Hub can work out by itself: today's date, the year, the signer's name and email, and the sender's name. */
export function autoValues(
  fields: MergeField[],
  known: { now?: number; signerName?: string; signerEmail?: string; senderName?: string },
): Record<string, string> {
  const today = todayLong(known.now);
  const year = today.slice(-4);
  const out: Record<string, string> = {};
  const hasGroups = fields.some((f) => f.group);
  for (const f of fields) {
    const base = f.key.slice(2).replace(/^\^/, "").replace(/#\d+$/, "");
    const org = Boolean(f.group && ORGANISATION.test(f.group));
    // With column headings we know whose column it is; without them the first blank of a kind is the signer's.
    const first = f.kind === "token" || (hasGroups ? !org : f.key.endsWith("#0"));
    let value = "";
    if (DATE_LABEL.test(base)) value = today;
    else if (base === "year") value = year;
    else if (SIGNER_NAME.test(base) && first) value = known.signerName?.trim() ?? "";
    else if (base === "first name") value = known.signerName?.trim().split(/\s+/)[0] ?? "";
    else if ((base === "email" || (base === "email address" && f.kind === "blank")) && first) value = known.signerEmail?.trim() ?? "";
    else if (base === "name" && f.kind === "blank" && (org || (!hasGroups && f.inTable && first))) value = known.senderName?.trim() ?? "";
    if (value) out[f.key] = value;
  }
  return out;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 2026-11-17 to 17 November 2026. */
export function isoToLong(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : "";
}

/** 17 November 2026 to 2026-11-17, for a date picker. Anything else gives "". */
export function longToIso(text: string) {
  const m = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(text.trim());
  if (!m) return "";
  const month = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
  return month < 0 ? "" : `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

/** How many blanks are still open after filling. */
export function openFields(content: string, values: Record<string, string>) {
  const filled = fillFields(content, values);
  return findFields(filled).length;
}
