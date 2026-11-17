import { ROLE_PACKS } from "@/lib/role-packs";
import type { MergeField } from "@/lib/merge-fields";

export type FieldInput = { type: "text" | "date" | "email" | "tel" | "textarea" | "select"; options: string[]; placeholder?: string };

/** The people-facing roles a document can appoint someone to. */
export const ROLE_OPTIONS = ROLE_PACKS.map((p) => p.label);
/** Titles used by the people who sign for The Gathering & Co. */
export const ORGANISATION_TITLES = ["Founder & Chief Executive Officer", "Director of Operations & Event Production", "Head of Partnerships & Sponsorships"];
export const AUTHORITY_OPTIONS = ["Authorised signatory of The Gathering & Co.", "Authorised by Steering Committee resolution", "Authorised by written delegation"];
export const ID_TYPES = ["National ID", "Passport", "Alien ID", "Other"];
export const CURRENCIES = ["KES", "USD", "EUR", "GBP"];

const ORG = /gathering/i;

/** What kind of control suits a blank, worked out from what it asks for. */
export function inputFor(field: MergeField): FieldInput {
  const label = field.base.toLowerCase().replace(/\s+/g, " ").trim();
  const org = Boolean(field.group && ORG.test(field.group));
  if (field.options.length) return { type: "select", options: field.options };
  if (/\bdate\b|^(signed on|day signed|start|end|expiry)$/.test(label) && !/birth/.test(label)) return { type: "date", options: [] };
  if (/date of birth|birth/.test(label)) return { type: "date", options: [] };
  if (/e-?mail/.test(label)) return { type: "email", options: [], placeholder: "name@example.com" };
  if (/phone|telephone|mobile|whatsapp|contact number/.test(label)) return { type: "tel", options: [], placeholder: "+254 ..." };
  if (/address|postal|residential|physical/.test(label)) return { type: "textarea", options: [] };
  if (/authority to sign|authori[sz]ation/.test(label)) return { type: "select", options: AUTHORITY_OPTIONS };
  if (/^(position|designation|position \/ designation|title|job title|role|role \/ position|role or position|position or role)$/.test(label)) {
    return { type: "select", options: org ? ORGANISATION_TITLES : ROLE_OPTIONS };
  }
  if (/(id|identification) type|type of (id|identification)/.test(label)) return { type: "select", options: ID_TYPES };
  if (/currency/.test(label)) return { type: "select", options: CURRENCIES };
  if (/passport|id number|national id|id \//.test(label)) return { type: "text", options: [], placeholder: "As written on the document" };
  if (/full legal name|^name$|full name/.test(label)) return { type: "text", options: [], placeholder: "Full name" };
  return { type: "text", options: [] };
}
