/** Builds an iCalendar (.ics) file so a sent pack also appears on the reader's calendar. */

export type IcsInvite = {
  uid: string;
  title: string;
  description: string;
  /** Day of the event, as YYYY-MM-DD. It is an all-day event. */
  date: string;
  url?: string;
  organizerName: string;
  organizerEmail: string;
  attendees?: { name: string; email: string }[];
  /** Minutes before the day to show a reminder. */
  reminderMinutes?: number;
};

/** Plain ASCII so every calendar app reads the file. */
function clean(text: string) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\x0A\x20-\x7E]/g, "");
}

function esc(text: string) {
  return clean(text).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function stamp(ms: number) {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

/** YYYYMMDD for an all-day date, and the next day for DTEND. */
function dayRange(date: string) {
  const start = date.replace(/-/g, "");
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return { start, next: next.toISOString().slice(0, 10).replace(/-/g, "") };
}

export function buildIcs(invite: IcsInvite, now = Date.now()): string {
  const { start, next } = dayRange(invite.date);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Gathering & Co.//Knowledge Hub//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${clean(invite.uid)}@thegatheringandco.online`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc(invite.title)}`,
    `DESCRIPTION:${esc(invite.description)}`,
    `LOCATION:The Gathering & Co. Knowledge Hub`,
    `ORGANIZER;CN=${esc(invite.organizerName)}:mailto:${clean(invite.organizerEmail)}`,
  ];
  for (const a of invite.attendees ?? []) {
    lines.push(`ATTENDEE;CN=${esc(a.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION:mailto:${clean(a.email)}`);
  }
  if (invite.url) lines.push(`URL:${clean(invite.url)}`);
  if (invite.reminderMinutes) {
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(invite.title)}`, `TRIGGER:-PT${invite.reminderMinutes}M`, "END:VALARM");
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

/** One entry in a subscribed calendar feed. */
export type IcsEntry = {
  uid: string;
  title: string;
  description: string;
  start: number;
  end?: number | null;
  allDay: boolean;
  url?: string;
};

function nextDate(ms: number) {
  return new Date(ms + 86_400_000).toISOString().slice(0, 10).replace(/-/g, "");
}

/** Many entries in one calendar file, for a calendar app that subscribes to the Hub. */
export function buildCalendar(entries: IcsEntry[], now = Date.now()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Gathering & Co.//Knowledge Hub//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:The Gathering & Co. Knowledge Hub",
  ];
  for (const e of entries) {
    lines.push("BEGIN:VEVENT", `UID:${clean(e.uid)}@thegatheringandco.online`, `DTSTAMP:${stamp(now)}`);
    if (e.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${new Date(e.start).toISOString().slice(0, 10).replace(/-/g, "")}`, `DTEND;VALUE=DATE:${nextDate(e.start)}`);
    } else {
      lines.push(`DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.end && e.end > e.start ? e.end : e.start + 3_600_000)}`);
    }
    lines.push(`SUMMARY:${esc(e.title)}`);
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    if (e.url) lines.push(`URL:${clean(e.url)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

/** Base64 for a UTF-8 string, without relying on the runtime having btoa. */
export function toBase64(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
  }
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += chars[a >> 2] + chars[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? chars[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? chars[c & 63] : "=";
  }
  return out;
}
