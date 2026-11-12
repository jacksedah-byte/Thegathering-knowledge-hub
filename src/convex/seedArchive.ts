import type { SeedDocument } from "./seedDocs";

/**
 * Archived records included in the initial environment so the archive and
 * retention views can be exercised. Both are explicitly demonstration data.
 */
export const seedArchive: SeedDocument[] = [
  {
    title: "Fuckup Nights Nairobi — Previous Edition Concept Note (Archived Sample)",
    ref: "TGC-EVT-006",
    category: "events",
    subcategory: "Concept and planning",
    description:
      "Archived demonstration concept note retained to show how completed editions remain discoverable.",
    owner: "Programme Lead",
    department: "Programme",
    projectSlug: "fuckup-nights-nairobi",
    status: "archived",
    classification: "internal",
    retentionCategory: "Project records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "PDF",
    reviewDate: "2027-06-01",
    tags: ["Fuckup Nights", "archive", "previous edition", "demonstration"],
    relatedRefs: ["TGC-EVT-001"],
    requiresAck: false,
    demo: true,
    content: `# Fuckup Nights Nairobi — Previous Edition Concept Note

> **DEMONSTRATION DATA.** Archived sample. It does not represent a completed event, attendance figure or confirmed edition.

## Why this record exists

To demonstrate that an archived record remains searchable, retains its metadata and does not disappear when an edition closes.

## What the archive preserves

- The concept and intended programme shape.
- The documentation that was lodged before delivery.
- Version and approval history.
- The project association, so the record can be read alongside later editions.

## Note on completion

A completed edition should be archived only after the close-out report, financial reference, lessons learned and final assets are lodged. This sample has not completed that process and is marked accordingly.`,
  },
  {
    title: "Volunteer Briefing 2025 — Superseded (Archived Sample)",
    ref: "TGC-PPL-004",
    category: "people",
    subcategory: "Volunteer documentation",
    description:
      "Archived demonstration briefing retained to show superseded guidance remains available but is not current.",
    owner: "Event Manager",
    department: "Operations",
    status: "archived",
    classification: "internal",
    retentionCategory: "Personnel records",
    retentionYears: 7,
    version: "1.0",
    fileFormat: "PDF",
    reviewDate: "2026-12-01",
    tags: ["volunteer", "briefing", "superseded", "archive", "demonstration"],
    relatedRefs: ["TGC-PPL-002", "TGC-OPS-006"],
    requiresAck: false,
    demo: true,
    content: `# Volunteer Briefing 2025 — Superseded (Archived Sample)

> **DEMONSTRATION DATA.** Archived sample of a superseded briefing.

## Purpose of the sample

Shows that older guidance is retained for institutional memory rather than deleted when it is replaced.

## Current guidance

Current volunteer guidance is held in the Volunteer Management SOP and the current Volunteer Briefing. This archived version must not be used to brief anyone.

## Retention

Personnel records are retained for a minimum of seven years after an engagement ends under the proposed schedule, subject to management confirmation and any legal hold.`,
  },
];
