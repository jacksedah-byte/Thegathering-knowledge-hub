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

export { templateBody } from "./templates";
export { KNOWLEDGE_CONTENT } from "./knowledge";
export { SYSTEMS_REGISTER } from "./systems";
export { LEGACY_DOCUMENTS, LEGACY_KNOWLEDGE, PREVIOUS_KNOWLEDGE } from "./legacy";
export { fnv } from "./hash";
export { PACK_DOCUMENTS };
export type { PackDocument, PackFile };

/** Bump when the library content changes, so Administration can offer the update. */
export const LIBRARY_EDITION = "2026.11.2";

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
