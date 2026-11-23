/**
 * What a document is for. The library groups documents by these purposes, and a
 * purpose's documents can be sent to one person together as a pack.
 */

export type Stage = {
  key: string;
  label: string;
  short: string;
  description: string;
  /** Safe to send to someone who has not signed the NDA yet. */
  beforeNda: boolean;
};

export const STAGES: Stage[] = [
  { key: "pre-engagement", label: "Pre-engagement", short: "Before they join", description: "Introduces who we are and what joining involves. Sent before anything is signed.", beforeNda: true },
  { key: "agreements", label: "Agreements to sign", short: "Sign and return", description: "The NDA and the other forms a person signs and returns before they start.", beforeNda: true },
  { key: "onboarding", label: "Onboarding", short: "After the NDA", description: "How we work, our policies and our internal tools. Shared only after the NDA is signed.", beforeNda: false },
  { key: "delivery", label: "During the engagement", short: "Doing the work", description: "Briefings, run sheets, checklists and guides used while planning and on event days.", beforeNda: false },
  { key: "post-engagement", label: "Post-engagement", short: "Wrapping up", description: "Close-out, reporting, recognition, handover and lessons learned.", beforeNda: false },
  { key: "partners", label: "Partners, sponsors and clients", short: "Outside organisations", description: "Decks, proposals, agreements and briefs for organisations we work with.", beforeNda: true },
  { key: "funding", label: "Funding and grants", short: "Funders", description: "Decks, proposals and checklists for funders and grant applications.", beforeNda: true },
  { key: "internal", label: "Internal reference", short: "Team only", description: "Governance, finance and operating records for the team. Not sent outside.", beforeNda: false },
];

export const STAGE_BY_KEY: Record<string, Stage> = Object.fromEntries(STAGES.map((s) => [s.key, s]));

/** Purposes set by reference. Anything not listed here is worked out from its collection. */
const BY_REF: Record<string, string[]> = {
  // Information pack
  "TGC-PACK-001": ["pre-engagement"],
  "TGC-PACK-002": ["pre-engagement", "partners"],
  "TGC-PACK-003": ["pre-engagement", "partners"],
  "TGC-PACK-004": ["pre-engagement"],
  "TGC-PACK-005": ["agreements"],
  "TGC-PACK-006": ["pre-engagement"],
  "TGC-PACK-007": ["agreements"],
  "TGC-PACK-008": ["agreements"],
  "TGC-PACK-009": ["internal"],
  "TGC-PACK-010": ["onboarding"],
  "TGC-PACK-011": ["onboarding"],
  "TGC-PACK-012": ["onboarding"],
  "TGC-PACK-013": ["onboarding"],
  "TGC-PACK-014": ["onboarding"],
  "TGC-PACK-015": ["agreements"],
  "TGC-PACK-016": ["agreements"],
  "TGC-PACK-017": ["onboarding"],
  "TGC-PACK-018": ["post-engagement"],
  "TGC-PACK-019": ["onboarding"],
  "TGC-PACK-020": ["delivery"],
  "TGC-PACK-021": ["onboarding"],
  "TGC-PACK-022": ["onboarding"],
  "TGC-PACK-023": ["delivery"],
  "TGC-PACK-024": ["onboarding"],
  "TGC-PACK-025": ["onboarding"],
  // People
  "TGC-PPL-005": ["post-engagement"],
  "TGC-PPL-006": ["pre-engagement"],
  "TGC-PPL-007": ["onboarding", "post-engagement"],
  "TGC-PPL-008": ["agreements"],
  "TGC-PPL-009": ["onboarding"],
  "TGC-PPL-010": ["delivery"],
  "TGC-PPL-011": ["onboarding"],
  "TGC-PPL-001": ["pre-engagement"],
  "TGC-PPL-012": ["agreements"],
  "TGC-PPL-013": ["agreements"],
  "TGC-PPL-014": ["agreements"],
  "TGC-PPL-015": ["post-engagement"],
  "TGC-PPL-016": ["post-engagement"],
  "TGC-PPL-020": ["pre-engagement"],
  "TGC-PPL-021": ["pre-engagement"],
  "TGC-PPL-022": ["pre-engagement"],
  "TGC-PPL-023": ["pre-engagement"],
  "TGC-PPL-024": ["pre-engagement"],
  "TGC-PPL-025": ["pre-engagement"],
  "TGC-PPL-026": ["pre-engagement"],
  "TGC-PPL-027": ["pre-engagement"],
  "TGC-PPL-028": ["pre-engagement"],
  "TGC-PPL-029": ["pre-engagement"],
  "TGC-PPL-030": ["agreements"],
  "TGC-PPL-031": ["agreements"],
  "TGC-PPL-032": ["pre-engagement"],
  "TGC-PPL-033": ["pre-engagement"],
  "TGC-PPL-034": ["pre-engagement"],
  "TGC-PPL-035": ["pre-engagement", "internal"],
  "TGC-PPL-036": ["agreements"],
  "TGC-QMS-001": ["agreements"],
  "TGC-QMS-002": ["pre-engagement", "internal"],
  "TGC-QMS-004": ["agreements"],
  "TGC-QMS-010": ["internal", "partners"],
  "TGC-QMS-011": ["internal"],
  "TGC-QMS-012": ["internal"],
  "TGC-GOV-017": ["onboarding", "internal"],
  "TGC-GOV-018": ["onboarding", "internal"],
  "TGC-GOV-019": ["pre-engagement", "internal"],
  "TGC-PPL-002": ["delivery"],
  "TGC-POL-001": ["pre-engagement"],
  "TGC-POL-031": ["onboarding", "post-engagement"],
  // Contracts
  "TGC-CON-005": ["agreements"],
  "TGC-CON-006": ["agreements"],
  "TGC-CON-007": ["partners"],
  "TGC-CON-008": ["partners"],
  "TGC-CON-009": ["partners"],
  "TGC-CON-010": ["partners"],
  "TGC-CON-011": ["agreements", "partners"],
  "TGC-CON-012": ["partners"],
  // Events
  "TGC-EVT-007": ["delivery"],
  "TGC-EVT-009": ["partners"],
  "TGC-EVT-010": ["delivery"],
  "TGC-EVT-011": ["delivery"],
  "TGC-EVT-012": ["delivery"],
  "TGC-EVT-013": ["agreements"],
  "TGC-EVT-014": ["agreements"],
  "TGC-EVT-015": ["delivery"],
  "TGC-FIN-005": ["post-engagement"],
  "TGC-OPS-009": ["post-engagement"],
  "TGC-OPS-010": ["post-engagement"],
  "TGC-TPL-009": ["post-engagement"],
  "TGC-TPL-010": ["post-engagement"],
  "TGC-MEL-001": ["post-engagement", "internal"],
  // Partners and funders
  "TGC-PAR-004": ["internal"],
  "TGC-PAR-005": ["partners", "pre-engagement"],
  "TGC-PAR-006": ["partners"],
  "TGC-PAR-007": ["partners"],
  "TGC-COM-003": ["partners"],
  "TGC-COM-006": ["partners"],
  "TGC-FUN-001": ["internal"],
  "TGC-FUN-002": ["funding", "internal"],
  "TGC-FUN-003": ["funding"],
  "TGC-FUN-004": ["funding"],
  "TGC-PAR-001": ["partners", "funding"],
};

const BY_CATEGORY: Record<string, string[]> = {
  onboarding: ["onboarding"],
  policies: ["onboarding"],
  contracts: ["partners"],
  partnerships: ["partners"],
  events: ["delivery"],
  people: ["onboarding"],
  communications: ["internal"],
  governance: ["internal"],
  finance: ["internal"],
  operations: ["internal"],
  ip: ["internal"],
  templates: ["internal"],
};

/** The purposes a document belongs to: those an administrator set, or the defaults. */
export function stagesFor(doc: { ref: string; category: string; stages?: string[] }): string[] {
  if (doc.stages && doc.stages.length > 0) return doc.stages.filter((s) => STAGE_BY_KEY[s]);
  return BY_REF[doc.ref] ?? BY_CATEGORY[doc.category] ?? ["internal"];
}

export type FormatGroup = { key: string; label: string; plural: string };

export const FORMATS: FormatGroup[] = [
  { key: "PDF", label: "PDF", plural: "PDFs" },
  { key: "DOCX", label: "Word", plural: "Word documents" },
  { key: "PPTX", label: "PowerPoint", plural: "Presentations" },
  { key: "XLSX", label: "Excel", plural: "Spreadsheets" },
  { key: "OTHER", label: "Other", plural: "Other files" },
];

export function formatKey(format: string): string {
  const f = format.toUpperCase().replace(/^\./, "");
  if (f === "PDF") return "PDF";
  if (["DOCX", "DOC", "WORD"].includes(f)) return "DOCX";
  if (["PPTX", "PPT", "POWERPOINT", "DECK"].includes(f)) return "PPTX";
  if (["XLSX", "XLS", "CSV", "EXCEL", "SHEET"].includes(f)) return "XLSX";
  return "OTHER";
}

/** Documents a person signs and returns; these are sent with Send for signature, not as a link. */
const SIGNED = new Set([
  "TGC-PACK-005", "TGC-PACK-007", "TGC-PACK-008", "TGC-PACK-015", "TGC-PACK-016", "TGC-PACK-017",
  "TGC-CON-005", "TGC-CON-006", "TGC-CON-011", "TGC-EVT-013", "TGC-EVT-014",
  "TGC-PPL-008", "TGC-PPL-012", "TGC-PPL-013", "TGC-PPL-014", "TGC-QMS-001", "TGC-QMS-004",
  "TGC-PPL-030", "TGC-PPL-031", "TGC-PPL-036",
]);
export function needsSignature(doc: { ref: string; category: string; stages?: string[] }) {
  return SIGNED.has(doc.ref);
}
