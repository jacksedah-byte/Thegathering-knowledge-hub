/**
 * The blanks in a document and how they are filled.
 *
 * A blank can be written several ways, and all of them are found:
 *   - "Label: [ ]" or "Label: [Placeholder]" at the start of a line or a table cell
 *   - a cell such as "[Name]" in a signature table with a header row (| Name | Signature | Date |)
 *   - a label on a line of its own under a bold party heading ("**Volunteer**", then "Full name")
 *   - any other [bracketed placeholder] in the text; the same placeholder fills every place it appears
 *
 * Each blank knows, where it can be worked out, whose detail it is (the sender
 * or one of the signers) and what it asks for (a name, an email, a date…), so
 * the Send for signature dialog can fill it in and keep it in step as the
 * sender types. Used by the dialog (form and live preview) and by the server
 * (to freeze the filled text everyone signs).
 */

export type FieldRole = "name" | "firstName" | "nameTitle" | "email" | "title" | "date" | "signingDate" | "year" | "ndaDate" | "reference";
export type FieldParty = { who: "sender" } | { who: "signer"; index: number };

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
  /** Whose column or block the blank sits in, e.g. "The Gathering & Co." or "Recipient". */
  group?: string;
  /** Plain label with no "(2)" suffix; the group tells the two apart. */
  base: string;
  /** Whose detail this is, when it can be told. */
  party?: FieldParty;
  /** What the blank asks for, when it is something the Hub can fill in by itself. */
  role?: FieldRole;
};

/** Word and other converters write [ ] as \[ \]; the blanks are the same either way. */
export function unescapeBlanks(content: string) {
  return content.replace(/\\([[\]])/g, "$1");
}

export const SIGNED_ELECTRONICALLY = "signed electronically (see the signature page)";

/** Written in place of a signer's date of signing; replaced with the real date when they sign. */
const SIGNING_MARK = /\{\{signed:(\d{1,2})\}\}/g;
export function signingMark(index: number) {
  return `{{signed:${index + 1}}}`;
}

/** Shows each signer's real date of signing, or a note while they have not signed yet. */
export function resolveSigningDates(content: string, signers: { name?: string; signedAt?: number | null }[]) {
  return content.replace(SIGNING_MARK, (_, n: string) => {
    const s = signers[Number(n) - 1];
    if (s?.signedAt) return todayLong(s.signedAt);
    return s?.name ? `(date of signing, added when ${s.name.trim()} signs)` : "(date of signing, added on signature)";
  });
}

/* ------------------------------------------------------------------ */
/* Reading the document                                                */
/* ------------------------------------------------------------------ */

type Slot = {
  start: number;
  end: number;
  key: string;
  /** The text written for a value, or for a signature line. */
  write: (value: string) => string;
  signature?: boolean;
};

type Found = { at: number; field: MergeField };

function stripMarks(text: string) {
  return text.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();
}

function snippet(text: string, at: number, length: number) {
  const from = Math.max(0, at - 50);
  const to = Math.min(text.length, at + length + 50);
  return `${from > 0 ? "…" : ""}${text.slice(from, to).replace(/[*#|>]/g, "").replace(/\s+/g, " ").trim()}${to < text.length ? "…" : ""}`;
}

/** [date] and [Date] are the same blank; an all-capitals code such as [NUMBER] is kept apart from [number]. */
function tokenKey(inner: string) {
  const text = inner.trim().replace(/\s+/g, " ");
  return /^[A-Z0-9 ]+$/.test(text) ? `t:^${text.toLowerCase()}` : `t:${text.toLowerCase()}`;
}

const SIGNATURE_LABEL = /signature/i;
const ORGANISATION = /gathering|^(for )?the company$|^company$|on behalf of the company/i;
const TOKEN = /\[([^[\]\n]{2,140})\](?!\()/g;
/** "Label: [ ]" or "Label: [Placeholder]" where the label starts a line or a table cell. */
const LABELLED = /(^|\|)([ \t]*)(\*\*)?([A-Za-z][^:|\n*[\]]{0,80}?):(\*\*)?[ \t]*\[([^[\]\n]{0,60})\]/gm;
/** A label on a line of its own, in blocks such as "**Volunteer**" / "Signature" / "Full name" / "Date". */
const LINE_LABEL = /^(\*\*)?(signature|full name|full legal name|name|name and title|name, title|title|position|date|email|email address)(\*\*)?:?[ \t]*$/i;

const NAME = /^(full legal name|full name|name|recipient'?s? name|signer'?s? name|appointee'?s? name|name of (the )?(recipient|volunteer|collaborator|appointee|signer|member|speaker|contractor|supplier|provider)|(volunteer|collaborator|member|speaker|appointee|contractor|supplier) name|printed name)$/;
const NAME_TITLE = /^(name and title|name, title|name and position|name, position|name and role)$/;
const TITLE = /^(title|job title|role title|position|designation|role|capacity|role \/ team|team|position \/ designation|title \/ organisation|role \/ position|role or position|position or role)$/;
const EMAIL = /^(email|e-mail|email address|e-mail address)$/;
const DOC_DATE = /^(date|today'?s date|effective date|date of this (agreement|letter|form))$/;
const SIGNING_DATE = /^(date signed|date of signing|signature date|signed on|day signed)$/;
/** Dates that follow from the day the person signed their non-disclosure agreement. */
const NDA_DATE = /^(start date|commencement date|date of commencement|engagement start date|engagement date|date of engagement|date of appointment|appointment date|onboarding date|nda date|nda signed|date nda signed|date of (the )?(nda|non-disclosure agreement|confidentiality agreement)( signed)?|date the (nda|non-disclosure agreement|confidentiality agreement) was signed)$/;
/** A person's own reference code on their documents. */
const REFERENCE = /^(reference|ref|ref\.? no\.?|reference (number|no\.?|code)|member (id|number|no\.?|code)|staff (id|number|no\.?|code)|personnel (number|code)|engagement (code|reference|number)|appointment (reference|number|code)|letter reference|your reference)$/;

function roleOf(base: string): FieldRole | undefined {
  if (NAME.test(base)) return "name";
  if (base === "first name") return "firstName";
  if (NAME_TITLE.test(base)) return "nameTitle";
  if (EMAIL.test(base)) return "email";
  if (TITLE.test(base)) return "title";
  if (SIGNING_DATE.test(base)) return "signingDate";
  if (NDA_DATE.test(base)) return "ndaDate";
  if (REFERENCE.test(base)) return "reference";
  if (DOC_DATE.test(base)) return "date";
  if (base === "year") return "year";
  return undefined;
}

type Table = { from: number; to: number; header: string[]; signature: boolean; partyHeader: boolean; lines: { at: number; text: string }[] };

function splitCells(line: string) {
  return line.split("|").slice(1, -1);
}

function readTables(text: string): Table[] {
  const tables: Table[] = [];
  let at = 0;
  let current: Table | null = null;
  for (const line of text.split("\n")) {
    if (line.trimStart().startsWith("|")) {
      if (!current) {
        current = { from: at, to: at, header: [], signature: false, partyHeader: false, lines: [] };
        tables.push(current);
      }
      current.lines.push({ at, text: line });
      current.to = at + line.length;
    } else current = null;
    at += line.length + 1;
  }
  for (const t of tables) {
    const first = t.lines[0]?.text ?? "";
    const isRule = (s: string) => /^\s*\|?\s*:?-{2,}/.test(s);
    t.header = isRule(first) ? [] : splitCells(first).map(stripMarks);
    t.signature = t.lines.some((l) => /signature/i.test(l.text));
    // A header row of party names ("Appointee | For The Gathering & Co.") rather than field names.
    t.partyHeader = t.header.length >= 2 && !t.header.some((h) => /^\[.*\]$/.test(h) || /^(name|role|signature|date|title|item|details?|field)$/i.test(h));
  }
  return tables;
}

function tableAt(tables: Table[], at: number) {
  return tables.find((t) => at >= t.from && at <= t.to);
}

/** Which column of a table line the position falls in. */
function columnAt(text: string, at: number) {
  const lineStart = text.lastIndexOf("\n", at - 1) + 1;
  return text.slice(lineStart, at).split("|").length - 2;
}

function partyName(header: string) {
  const name = header.replace(/^(signed by|for and on behalf of|on behalf of|for)\s+/i, "").trim();
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : header;
}

type Scan = { fields: MergeField[]; slots: Slot[] };

function scan(raw: string): Scan {
  const text = unescapeBlanks(raw);
  const tables = readTables(text);
  const slots: Slot[] = [];
  const found: Found[] = [];
  const taken: [number, number][] = [];
  const overlaps = (a: number, b: number) => taken.some(([x, y]) => a < y && b > x);
  const counts = new Map<string, number>();
  const nextIndex = (key: string) => {
    const n = counts.get(key) ?? 0;
    counts.set(key, n + 1);
    return n;
  };
  const add = (at: number, field: MergeField) => found.push({ at, field });

  // 1. Cells in signature tables with a header row of field names: | Name | Role | Signature | Date |
  for (const t of tables) {
    if (!t.signature || t.partyHeader || t.header.length < 2) continue;
    let row = -1;
    for (const line of t.lines.slice(1)) {
      if (/^\s*\|?\s*:?-{2,}/.test(line.text)) continue;
      row++;
      const cells = splitCells(line.text);
      const rowLabel = cells[0] && !/^\s*\[.*\]\s*$/.test(cells[0]) ? stripMarks(cells[0]) : undefined;
      let offset = line.at + line.text.indexOf("|") + 1;
      cells.forEach((cell, c) => {
        const m = /^\s*\[([^[\]\n]{1,80})\]\s*$/.exec(cell);
        const label = t.header[c];
        if (m && label) {
          const start = offset + cell.indexOf("[");
          const end = start + m[1].length + 2;
          taken.push([start, end]);
          if (SIGNATURE_LABEL.test(label)) {
            slots.push({ start, end, key: "", signature: true, write: () => "Signed electronically" });
          } else {
            const base = label.toLowerCase();
            const key = `c:${base}#${row}`;
            slots.push({ start, end, key, write: (v) => v });
            const group = rowLabel ?? (row > 0 ? `Row ${row + 1}` : undefined);
            add(start, { key, label, base: label, kind: "blank", group, context: snippet(text, start, end - start), count: 1, options: [], inTable: true, party: { who: "signer", index: row }, role: roleOf(base) });
          }
        }
        offset += cell.length + 1;
      });
    }
  }

  // 2. "Label: [ ]" and "Label: [Placeholder]" at the start of a line or cell.
  for (const m of text.matchAll(LABELLED)) {
    const lead = (m[1] ?? "").length + (m[2] ?? "").length;
    const start = (m.index ?? 0) + lead;
    const end = (m.index ?? 0) + m[0].length;
    if (overlaps(start, end)) continue;
    const label = m[4].trim();
    const inner = m[6];
    // A number in brackets ("Notice: [14] days") is a value to confirm, not a labelled blank.
    if (inner.trim() && !/^[A-Za-z][A-Za-z '/&.-]*$/.test(inner.trim())) continue;
    taken.push([start, end]);
    const head = `${m[3] ?? ""}${m[4]}:${m[5] ?? ""}`;
    const bracketAt = m[0].lastIndexOf("[");
    const keepGap = m[0].slice(lead + head.length, bracketAt);
    if (SIGNATURE_LABEL.test(label)) {
      slots.push({ start, end, key: "", signature: true, write: () => `${head} ${SIGNED_ELECTRONICALLY}` });
      continue;
    }
    const base = label.toLowerCase();
    // "Email: [email]@thegatheringandco.online" keeps its domain: only the part before @ is a blank.
    const partial = text.charAt(end) === "@";
    const table = tableAt(tables, start);
    const group = table?.partyHeader ? table.header[columnAt(text, start)] : undefined;
    const n = nextIndex(`b:${base}`);
    const key = `b:${base}#${n}`;
    slots.push({ start, end, key, write: (v) => `${head}${keepGap || " "}${v}` });
    add(start, { key, label: n === 0 || group ? label : `${label} (${n + 1})`, base: label, group: group ? partyName(group) : undefined, kind: "blank", context: snippet(text, start, end - start), count: 1, options: [], inTable: Boolean(table), role: partial ? undefined : roleOf(base) });
  }

  // 3. Labels on lines of their own, in signature blocks under a bold party heading.
  if (/^(\*\*)?signature(\*\*)?:?[ \t]*$/im.test(text)) {
    const lines = text.split("\n");
    let at = 0;
    let heading: string | undefined;
    let sinceHeading = 99;
    for (const line of lines) {
      const trimmed = line.trim();
      const bold = /^\*\*([^*]{2,80})\*\*:?$/.exec(trimmed);
      const m = LINE_LABEL.exec(trimmed);
      if (bold && !m) {
        heading = bold[1].trim();
        sinceHeading = 0;
      } else if (trimmed) sinceHeading++;
      if (m && heading && sinceHeading <= 8) {
        const start = at + line.indexOf(trimmed);
        const end = start + trimmed.length;
        if (!overlaps(start, end)) {
          taken.push([start, end]);
          const label = m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase();
          const head = `${m[1] ?? ""}${m[2]}${m[3] ?? ""}:`;
          if (SIGNATURE_LABEL.test(label)) {
            slots.push({ start, end, key: "", signature: true, write: () => `${head} ${SIGNED_ELECTRONICALLY}` });
          } else {
            const base = label.toLowerCase();
            const n = nextIndex(`l:${base}`);
            const key = `l:${base}#${n}`;
            slots.push({ start, end, key, write: (v) => `${head} ${v}` });
            add(start, { key, label, base: label, group: partyName(heading), kind: "blank", context: snippet(text, start, end - start), count: 1, options: [], inTable: false, role: roleOf(base) });
          }
        }
      }
      at += line.length + 1;
    }
  }

  // 4. Every other [placeholder]; the same placeholder is one value wherever it appears.
  const byKey = new Map<string, MergeField>();
  for (const m of text.matchAll(TOKEN)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (overlaps(start, end)) continue;
    const inner = m[1].trim();
    if (!inner || /^x$/i.test(inner)) continue;
    if (/^signature$/i.test(inner)) {
      // A [signature] in running text (a parent's consent line, say) is left for whoever signs on paper.
      if (!tableAt(tables, start)) continue;
      slots.push({ start, end, key: "", signature: true, write: () => "signed electronically" });
      continue;
    }
    const key = tokenKey(inner);
    slots.push({ start, end, key, write: (v) => v });
    const existing = byKey.get(key);
    if (existing) {
      existing.count++;
      continue;
    }
    const parts = inner.split(" / ").map((p) => p.trim()).filter(Boolean);
    const choices = parts.length >= 3 || (parts.length === 2 && parts.every((p) => p.length <= 40 && !/\s{2,}/.test(p)) && /^(yes|no|male|female|true|false|monthly|weekly|daily|paid|unpaid|new|renewal)\b/i.test(parts[0]));
    const label = inner.charAt(0).toUpperCase() + inner.slice(1);
    const base = inner.toLowerCase().replace(/\s+/g, " ");
    // Context tells whose name a bare [Name] is: "Dear [Name]" is the reader, "Yours sincerely, [Name]" the sender.
    const before = text.slice(Math.max(0, start - 60), start);
    let party: FieldParty | undefined;
    let role = roleOf(base);
    if (/dear\s*\**\s*$/i.test(before)) {
      party = { who: "signer", index: 0 };
      if (role === "name" && /first/i.test(base)) role = "firstName";
    } else if (/(sincerely|regards|faithfully),?\s*\**\s*$/i.test(before)) party = { who: "sender" };
    else if (role === "email" && text.charAt(end) === "@") role = undefined;
    else if ((role === "name" || role === "title") && base !== "name" && base !== "title") party = { who: "signer", index: 0 };
    else if (role === "firstName" || role === "email") party = { who: "signer", index: 0 };
    else if (role === "name" || role === "title" || role === "nameTitle") role = undefined; // a bare [Name] or [Title] in running text could be anyone's
    const field: MergeField = { key, label, base: label, kind: "token", context: snippet(text, start, end - start), count: 1, options: choices ? parts : [], inTable: Boolean(tableAt(tables, start)), party, role };
    byKey.set(key, field);
    add(start, field);
  }

  // Whose detail each grouped blank is: The Gathering & Co.'s column is the sender's,
  // the other parties are the signers, in the order they first appear.
  const parties: string[] = [];
  const ordered = found.sort((a, b) => a.at - b.at).map((f) => f.field);
  for (const f of ordered) {
    if (f.party || !f.group) continue;
    if (ORGANISATION.test(f.group)) f.party = { who: "sender" };
    else {
      let i = parties.indexOf(f.group);
      if (i < 0) { parties.push(f.group); i = parties.length - 1; }
      f.party = { who: "signer", index: i };
    }
  }
  // Ungrouped blanks: the first name, email and title blanks are the first signer's.
  for (const f of ordered) {
    if (f.party || f.kind !== "blank") continue;
    if ((f.role === "name" || f.role === "email" || f.role === "title" || f.role === "nameTitle" || f.role === "firstName" || f.role === "ndaDate" || f.role === "reference") && /#0$/.test(f.key)) f.party = { who: "signer", index: 0 };
  }
  // A date in a signer's column or block is the date they sign; a date "Signature: [ ]" is followed by is too.
  for (const f of ordered) {
    if (f.role !== "date" && f.role !== "signingDate") continue;
    if (f.party?.who === "signer") f.role = "signingDate";
    else if (f.party?.who === "sender") f.role = "date";
    else if (f.kind === "blank") {
      const slot = slots.find((s) => s.key === f.key);
      const window = slot ? text.slice(Math.max(0, slot.start - 160), slot.start) : "";
      if (/signature/i.test(window.split("\n").slice(-3).join("\n"))) {
        f.role = "signingDate";
        f.party = { who: "signer", index: 0 };
      }
    } else if (f.role === "signingDate") f.party = { who: "signer", index: 0 };
  }
  return { fields: ordered, slots: slots.sort((a, b) => a.start - b.start) };
}

/** Every blank in the document, in reading order. */
export function findFields(raw: string): MergeField[] {
  return scan(raw).fields;
}

function clean(value: string) {
  return value.replace(/[\r\n]+/g, " ").replace(/\|/g, "/").replace(/[[\]]/g, "").trim().slice(0, 400);
}

/** The document with the given values written into its blanks. Blanks with no value are left as they are. */
export function fillFields(raw: string, values: Record<string, string>): string {
  const text = unescapeBlanks(raw);
  const { slots } = scan(raw);
  let out = "";
  let at = 0;
  for (const s of slots) {
    if (s.start < at) continue;
    out += text.slice(at, s.start);
    const value = s.signature ? "x" : clean(values[s.key] ?? "");
    out += value ? s.write(value) : text.slice(s.start, s.end);
    at = s.end;
  }
  return out + text.slice(at);
}

/** Today's date in Nairobi, written the way our documents write dates: 16 November 2026. */
export function todayLong(now: number = Date.now()) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(now));
}

export type KnownPerson = {
  name?: string;
  email?: string;
  title?: string;
  /** When this person signed their non-disclosure and confidentiality agreement, if they have. */
  ndaSignedAt?: number | null;
  /** This person's reference code on their documents (see lib/person-code). */
  code?: string;
};

/** The person a blank belongs to, if any. */
function personFor(f: MergeField, signers: KnownPerson[], sender: KnownPerson) {
  if (!f.party) return undefined;
  return f.party.who === "sender" ? sender : signers[f.party.index];
}

/**
 * Values the Hub works out by itself: today's date (the day the document is sent),
 * each signer's date of signing (added when they sign), the year, and the names,
 * emails and titles of the signers and of the person sending.
 */
export function autoValues(
  fields: MergeField[],
  known: { now?: number; signers?: KnownPerson[]; sender?: KnownPerson },
): Record<string, string> {
  const today = todayLong(known.now);
  const signers = known.signers ?? [];
  const sender = known.sender ?? {};
  const out: Record<string, string> = {};
  for (const f of fields) {
    const person = personFor(f, signers, sender);
    const name = person?.name?.trim() ?? "";
    const title = person?.title?.trim() ?? "";
    let value = "";
    switch (f.role) {
      case "date": value = today; break;
      case "year": value = today.slice(-4); break;
      case "signingDate":
        value = f.party?.who === "signer" && signers[f.party.index] ? signingMark(f.party.index) : today;
        break;
      case "name": value = name; break;
      case "firstName": value = name.split(/\s+/)[0] ?? ""; break;
      case "nameTitle": value = [name, title].filter(Boolean).join(", "); break;
      case "email": value = person?.email?.trim() ?? ""; break;
      case "title": value = title; break;
      // Only filled when it is known: a start date is never guessed as today.
      case "ndaDate": value = person?.ndaSignedAt ? todayLong(person.ndaSignedAt) : ""; break;
      case "reference": value = person?.code ?? ""; break;
    }
    if (value) out[f.key] = value;
  }
  return out;
}

/**
 * Values that belong to a person, not to typed text: a signer's own name, email
 * and role, and the sender's details on the organisation's side. These are
 * always taken from the people added to the request, so no copy of an older
 * document can leave someone else's name in a signer's block.
 */
export function identityValues(
  fields: MergeField[],
  known: { sender?: KnownPerson; signers?: KnownPerson[] },
): Record<string, string> {
  const sender = known.sender ?? {};
  const signers = known.signers ?? [];
  const out: Record<string, string> = {};
  for (const f of fields) {
    if (!f.party || !f.role) continue;
    if (!["name", "firstName", "nameTitle", "email", "title"].includes(f.role)) continue;
    const person = f.party.who === "sender" ? sender : signers[f.party.index];
    if (!person) continue;
    const name = person.name?.trim() ?? "";
    const title = person.title?.trim() ?? "";
    const value =
      f.role === "firstName"
        ? name.split(/\s+/)[0] ?? ""
        : f.role === "email"
          ? person.email?.trim() ?? ""
          : f.role === "title"
            ? title
            : f.role === "nameTitle"
              ? [name, title].filter(Boolean).join(", ")
              : name;
    if (value) out[f.key] = value;
  }
  return out;
}

/** The blanks that follow a given signer's details, so edits to that signer refill them. */
export function fieldsForSigner(fields: MergeField[], index: number) {
  return fields.filter((f) => f.party?.who === "signer" && f.party.index === index && f.role).map((f) => f.key);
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
