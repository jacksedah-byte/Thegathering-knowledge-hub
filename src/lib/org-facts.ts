/**
 * Keeps documents in step with the website (thegatheringandco.online).
 *
 * The Hub regularly reads the website's public organisation facts — contact details,
 * team and roles, services, platforms and headline figures — and applies them whenever a
 * document is shown, shared, exported or sent for signature:
 *
 *  1. Merge tokens: write {{org.email}}, {{org.holder:Finance Lead}}, {{org.leadership}} and so
 *     on in any document and the current value is shown.
 *  2. Library wording: the names, addresses and figures the library was written with are
 *     replaced with the website's current ones (for example, when a role changes hands, the
 *     new holder's name replaces the previous one wherever that role is named).
 *  3. Live sections: documents about the organisation's structure and profile end with a
 *     section drawn from the website, such as the current team by group.
 *
 * Signed copies are never changed: their wording is fixed when they are sent.
 */

export type OrgFacts = {
  organisation: {
    name: string;
    legalName: string;
    tagline: string;
    hashtag: string;
    website: string;
    email: string;
    partnershipsEmail: string;
    phone: string | null;
    whatsapp: string | null;
    booking: string | null;
    address: string | null;
    location: string | null;
    hours: string | null;
    socials: { label: string; url: string }[];
  };
  team: { name: string; role: string; group: string }[];
  services: { title: string; summary: string }[];
  platforms: { title: string; summary: string; state?: string }[];
  experiences: { title: string; date?: string }[];
  figures: { value: string; label: string }[];
  /** Everyone the website has listed before, with the role they held then. Kept by the Hub, not sent by the website. */
  history?: { name: string; role: string }[];
};

/** What the library documents were written with. When the website differs, the website wins. */
const BASELINE = {
  email: "hello@thegatheringandco.online",
  partnershipsEmail: "partnerships@thegatheringandco.online",
  booking: "https://cal.com/thegathering-co",
  team: [
    { name: "Jack Sedah Jr.", role: "Founder & Chief Executive Officer" },
    { name: "Marvin Dennis Omondi Oyoo", role: "Director of Operations & Event Production" },
    { name: "Loraine (LoLo) Sagini", role: "Head of Partnerships & Sponsorships" },
  ],
  figures: [
    { value: "600+", keyword: "attendees" },
    { value: "70+", keyword: "volunteers" },
    { value: "25+", keyword: "countries" },
    { value: "10+", keyword: "organisations" },
  ],
};

/** Documents that end with a section drawn live from the website. */
const LIVE_SECTIONS: Record<string, ("team" | "contacts" | "services" | "platforms" | "figures")[]> = {
  "TGC-GOV-018": ["team"], // Organisational and Departmental Structure
  "TGC-GOV-011": ["team"], // Roles, Responsibilities and Delegation of Authority Matrix
  "TGC-COM-006": ["figures", "team", "services", "platforms", "contacts"], // Media and Press Kit
  "TGC-PAR-005": ["figures", "services", "platforms", "contacts"], // Organisation Pitch Deck
  "TGC-COM-003": ["services"], // Service Catalogue and Pricing Framework
  "TGC-PPL-009": ["team", "contacts"], // Volunteer Induction Guide
};

import { refreshTeamBlocks } from "./team-blocks";

const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

function holder(facts: OrgFacts, role: string) {
  const r = norm(role);
  return facts.team.find((p) => norm(p.role) === r) ?? facts.team.find((p) => norm(p.role).includes(r) || r.includes(norm(p.role)));
}

function esc(s: string) {
  return s.replace(/\*+/g, "").replace(/[|\n]/g, " ").trim();
}

function teamTable(facts: OrgFacts, groups?: string[]) {
  const people = facts.team.filter((p) => !groups || groups.includes(p.group));
  if (!people.length) return "_No one is listed on the website yet._";
  return ["| Group | Name | Role |", "|---|---|---|", ...people.map((p) => `| ${esc(p.group)} | ${esc(p.name)} | ${esc(p.role) || "—"} |`)].join("\n");
}

function contacts(facts: OrgFacts) {
  const o = facts.organisation;
  const rows: [string, string | null][] = [
    ["General enquiries", o.email],
    ["Partnerships and sponsorship", o.partnershipsEmail],
    ["Phone", o.phone],
    ["WhatsApp", o.whatsapp],
    ["Book a call", o.booking],
    ["Address", o.address],
    ["Location", o.location],
    ["Office hours", o.hours],
    ["Website", o.website],
    ...o.socials.map((s) => [s.label, s.url] as [string, string]),
  ];
  return ["| Contact | Details |", "|---|---|", ...rows.filter(([, v]) => v).map(([k, v]) => `| ${esc(k)} | ${esc(v!)} |`)].join("\n");
}

const list = (items: { title: string; summary?: string }[]) => (items.length ? items.map((i) => `- **${esc(i.title)}**${i.summary ? ` — ${esc(i.summary)}` : ""}`).join("\n") : "_None listed on the website yet._");
const figures = (facts: OrgFacts) => (facts.figures.length ? facts.figures.map((f) => `- **${esc(f.value)}** ${esc(f.label)}`).join("\n") : "_No figures published on the website._");

/** The value of one {{org.…}} token, or null when it is not known. */
export function orgToken(facts: OrgFacts, key: string): string | null {
  const o = facts.organisation;
  const holderMatch = /^holder:(.+)$/.exec(key);
  if (holderMatch) return holder(facts, holderMatch[1])?.name ?? null;
  switch (key) {
    case "name": return o.name;
    case "legalName": return o.legalName;
    case "tagline": return o.tagline;
    case "hashtag": return o.hashtag;
    case "website": return o.website;
    case "email": return o.email;
    case "partnershipsEmail": return o.partnershipsEmail;
    case "phone": return o.phone;
    case "whatsapp": return o.whatsapp;
    case "booking": return o.booking;
    case "address": return o.address;
    case "location": return o.location;
    case "hours": return o.hours;
    case "ceo": return holder(facts, "Founder & Chief Executive Officer")?.name ?? null;
    case "team": return teamTable(facts);
    case "leadership": return teamTable(facts, ["Leadership"]);
    case "advisory": return teamTable(facts, ["Advisory board"]);
    case "contacts": return contacts(facts);
    case "services": return list(facts.services);
    case "platforms": return list(facts.platforms);
    case "figures": return figures(facts);
    default: return null;
  }
}

/** Every token, with what it shows now, for the Administration page. */
export const ORG_TOKENS: { token: string; shows: string }[] = [
  { token: "{{org.name}}", shows: "Organisation name" },
  { token: "{{org.tagline}}", shows: "Tagline" },
  { token: "{{org.email}}", shows: "General email" },
  { token: "{{org.partnershipsEmail}}", shows: "Partnerships email" },
  { token: "{{org.phone}}", shows: "Phone" },
  { token: "{{org.whatsapp}}", shows: "WhatsApp number" },
  { token: "{{org.booking}}", shows: "Booking link" },
  { token: "{{org.address}}", shows: "Street address" },
  { token: "{{org.location}}", shows: "Location" },
  { token: "{{org.hours}}", shows: "Office hours" },
  { token: "{{org.website}}", shows: "Website" },
  { token: "{{org.ceo}}", shows: "Founder & CEO's name" },
  { token: "{{org.holder:Finance Lead}}", shows: "Whoever holds a role on the website (any role title)" },
  { token: "{{org.leadership}}", shows: "Table of the leadership team" },
  { token: "{{org.team}}", shows: "Table of everyone on the website, by group" },
  { token: "{{org.advisory}}", shows: "Table of the Advisory Board" },
  { token: "{{org.contacts}}", shows: "Table of contact details" },
  { token: "{{org.services}}", shows: "List of services" },
  { token: "{{org.platforms}}", shows: "List of platforms" },
  { token: "{{org.figures}}", shows: "Headline figures" },
];

/** The document as it should read today, with the website's current facts applied. */
export function applyOrgFacts(content: string, ref: string | undefined, facts: OrgFacts | null | undefined): string {
  if (!facts || !content) return content;
  const o = facts.organisation;
  let out = content;

  // 1. Lists of people (leadership tables, bullet lists, "who to contact" lines, slides of faces)
  // are rebuilt from the website's current team, so new people appear and people who left go.
  out = refreshTeamBlocks(out, facts.team, [...BASELINE.team.map((b) => b.name), ...(facts.history ?? []).map((h) => h.name)], [...BASELINE.team.map((b) => b.role), ...(facts.history ?? []).map((h) => h.role)]);

  // 2. Library wording: names of role holders, contact addresses and figures.
  for (const b of BASELINE.team) {
    const now = holder(facts, b.role);
    if (now && now.name !== b.name) out = out.split(b.name).join(now.name);
  }
  // Anyone the website listed before who is no longer on it: where their role now has a new holder,
  // the new holder's name replaces theirs. Someone still listed (even in another role) keeps their name.
  const onSite = new Set(facts.team.map((p) => norm(p.name)));
  const baseline = new Set(BASELINE.team.map((b) => norm(b.name)));
  for (const past of facts.history ?? []) {
    if (!past.name || !past.role || past.name.length < 4 || onSite.has(norm(past.name)) || baseline.has(norm(past.name))) continue;
    const now = holder(facts, past.role);
    if (now && norm(now.name) !== norm(past.name)) out = out.split(past.name).join(now.name);
  }
  if (o.email && o.email !== BASELINE.email) out = out.split(BASELINE.email).join(o.email);
  if (o.partnershipsEmail && o.partnershipsEmail !== BASELINE.partnershipsEmail) out = out.split(BASELINE.partnershipsEmail).join(o.partnershipsEmail);
  if (o.booking && o.booking !== BASELINE.booking) out = out.split(BASELINE.booking).join(o.booking);
  for (const f of BASELINE.figures) {
    const now = facts.figures.find((x) => x.label.toLowerCase().includes(f.keyword));
    if (!now || now.value === f.value) continue;
    const re = new RegExp(`${f.value.replace(/[+]/g, "\\+")}(?=[^.\\n|]{0,40}${f.keyword})`, "g");
    out = out.replace(re, now.value);
  }

  // 3. Tokens.
  out = out.replace(/\{\{\s*org\.([a-zA-Z]+(?::[^}]{1,80})?)\s*\}\}/g, (whole, key: string) => orgToken(facts, key.trim()) ?? whole);

  // 4. Live sections.
  const parts = ref ? LIVE_SECTIONS[ref] : undefined;
  if (parts?.length) {
    const blocks: string[] = [];
    if (parts.includes("figures")) blocks.push(`### Track record\n\n${figures(facts)}`);
    if (parts.includes("team")) blocks.push(`### Who holds which role\n\n${teamTable(facts)}`);
    if (parts.includes("services")) blocks.push(`### Services\n\n${list(facts.services)}`);
    if (parts.includes("platforms")) blocks.push(`### Platforms\n\n${list(facts.platforms)}`);
    if (parts.includes("contacts")) blocks.push(`### Contact details\n\n${contacts(facts)}`);
    out = `${out.trimEnd()}\n\n## As on our website today\n\nThis section updates automatically from thegatheringandco.online, so it always matches what the public sees.\n\n${blocks.join("\n\n")}\n`;
  }
  return out;
}
