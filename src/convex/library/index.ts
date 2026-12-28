/**
 * The Knowledge Hub library: expanded editions of the seeded documents,
 * template structures, Knowledge Base articles, the systems register and the
 * information pack. Used when a new deployment is seeded and by the library
 * update in Administration for an existing one.
 */
import { GOVERNANCE_CONTENT } from "./governance";
import { POLICIES_A } from "./policiesA";
import { POLICIES_B } from "./policiesB";
import { OPERATIONS_CONTENT } from "./operations";
import { RECORDS_CONTENT } from "./records";
import { RULES_OF_ENGAGEMENT } from "./rules";
import { PACK_DOCUMENTS, type PackDocument, type PackFile } from "./pack";
import { ADDITIONS as BASE_ADDITIONS, type AdditionDocument } from "./additions";
import { ROLE_ADDITIONS } from "./roles";

const ADDITIONS: AdditionDocument[] = [...BASE_ADDITIONS, ...ROLE_ADDITIONS];

export { templateBody } from "./templates";
export { KNOWLEDGE_CONTENT } from "./knowledge";
export { SYSTEMS_REGISTER } from "./systems";
export { LEGACY_DOCUMENTS, LEGACY_KNOWLEDGE, PREVIOUS_KNOWLEDGE } from "./legacy";
export { fnv } from "./hash";
export { PACK_DOCUMENTS, ADDITIONS };
export type { PackDocument, PackFile, AdditionDocument };

/** Bump when the library content changes, so Administration can offer the update. */
export const LIBRARY_EDITION = "2026.12.1";

/** What changed in this edition, recorded on each document version the update writes. */
export const LIBRARY_CHANGE_NOTE = "the registered business name Kusanyiko Events (Business No. BN-EOSBKW8Z, registered 28 December 2026) and its postal address added; The Gathering & Co. stays the brand name.";

export const EXPANDED_CONTENT: Record<string, string> = {
  ...GOVERNANCE_CONTENT,
  ...POLICIES_A,
  ...POLICIES_B,
  ...OPERATIONS_CONTENT,
  ...RECORDS_CONTENT,
  "TGC-POL-001": RULES_OF_ENGAGEMENT,
};

/** Hub record fields for an information pack document. */
export function packRecord(p: PackDocument) {
  const ref = `TGC-PACK-0${p.num}`;
  return {
    title: p.title,
    ref,
    category: "onboarding",
    subcategory: p.folder,
    description: p.description,
    content: p.content,
    owner: p.owner,
    department: p.department,
    status: p.status,
    classification: "internal" as const,
    retentionCategory: "Governance records",
    retentionYears: 10,
    reviewDate: "2027-11-01",
    version: p.num === "05" ? "2.0" : "1.0",
    fileFormat: p.fileFormat,
    files: p.files,
    tags: ["information pack", "onboarding", p.folder.toLowerCase()],
    requiresAck: p.requiresAck,
  };
}

/** Hub record fields for a library addition. New additions wait for approval and only administrators edit them until editors are assigned. */
export function additionRecord(a: AdditionDocument) {
  const governance = ["policies", "governance"].includes(a.category);
  return {
    title: a.title,
    ref: a.ref,
    category: a.category,
    description: a.description,
    content: a.content,
    owner: a.owner,
    department: a.department,
    status: "under_review" as const,
    classification: a.classification,
    retentionCategory: governance ? "Governance records" : a.category === "finance" ? "Financial records" : a.category === "contracts" ? "Contracts and agreements" : "Operational records",
    retentionYears: a.category === "finance" || a.category === "contracts" ? 7 : 10,
    reviewDate: "2027-11-30",
    version: "1.0",
    fileFormat: a.fileFormat,
    files: a.files,
    tags: [`library ${a.edition}`, a.category, `folder ${a.folder}`],
    requiresAck: a.requiresAck,
    folder: a.folder,
    approvalAuthority: a.approvalAuthority,
    editRestricted: true,
    editors: [],
  };
}
