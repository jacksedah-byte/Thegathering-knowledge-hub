/** Automated checks for the pure Hub rules: risk scoring, register access, taxonomy and document purposes. */
import test from "node:test";
import assert from "node:assert/strict";
import { canEditRegister, canReadRegister, riskRating, riskScore } from "../src/lib/registers.ts";
import { categoryLabel, folderOf, formatBytes, roleLabel, statusMeta } from "../src/lib/taxonomy.ts";
import { needsSignature, stagesFor, STAGE_BY_KEY } from "../src/lib/stages.ts";
import { buildJobDescription, draftForTitle, jobDocumentTitle, roleForTitle } from "../src/lib/job-descriptions.ts";

test("risk score is likelihood times impact", () => {
  assert.equal(riskScore({ likelihood: 4, impact: 5 }), 20);
  assert.equal(riskScore({ likelihood: "2", impact: "3" }), 6);
  assert.equal(riskScore({}), 0);
});

test("risk rating follows the agreed bands", () => {
  assert.equal(riskRating(20), "Critical");
  assert.equal(riskRating(15), "Critical");
  assert.equal(riskRating(12), "High");
  assert.equal(riskRating(5), "Medium");
  assert.equal(riskRating(2), "Low");
  assert.equal(riskRating(0), "");
});

test("registers are limited by role, with admin always allowed", () => {
  assert.equal(canReadRegister("admin", "risks"), true);
  assert.equal(canReadRegister("admin", "not-a-register"), false);
  assert.equal(canReadRegister("volunteer", "risks"), false);
  assert.equal(canEditRegister("comms", "risks"), false);
  assert.equal(canEditRegister("ceo", "risks"), true);
});

test("document purposes use set stages first, then defaults", () => {
  assert.deepEqual(stagesFor({ ref: "X", category: "governance", stages: ["onboarding", "bogus"] }), ["onboarding"]);
  const fallback = stagesFor({ ref: "TGC-UNKNOWN-999", category: "policies" });
  assert.ok(fallback.length > 0);
  for (const s of fallback) assert.ok(STAGE_BY_KEY[s]);
});

test("signature-needed documents are recognised by reference", () => {
  assert.equal(needsSignature({ ref: "TGC-PACK-005", category: "onboarding" }), true);
  assert.equal(needsSignature({ ref: "TGC-POL-001", category: "policies" }), false);
});

test("typing a role title updates the job description content", () => {
  const match = roleForTitle("Graphics lead");
  assert.equal(match.role.key, "graphics-lead");
  assert.equal(match.exact, true);
  const draft = { ...draftForTitle("Graphics lead"), person: "Jane Doe", date: "2026-12-17" };
  assert.equal(draft.title, "Graphics Lead");
  assert.equal(draft.department, "Communications & Marketing");
  const md = buildJobDescription(draft);
  assert.match(md, /# Graphics Lead/);
  assert.match(md, /visual design/i);
  assert.doesNotMatch(md, /Advocate of the High Court of Kenya/);
  assert.equal(jobDocumentTitle(draft), "Role Invitation — Graphics Lead — Jane Doe");
});

test("new or unknown roles take the closest role family", () => {
  assert.equal(roleForTitle("Finance Lead").role.key, "finance");
  assert.equal(roleForTitle("Senior Graphic Designer").role.key, "graphic-designer");
  assert.equal(roleForTitle("Senior Graphic Designer").exact, false);
  const draft = { ...draftForTitle("Head of Widgets"), person: "", date: "2026-12-17" };
  assert.equal(roleForTitle("Head of Widgets").exact, false);
  assert.equal(draft.title, "Head of Widgets");
  const md = buildJobDescription(draft);
  assert.match(md, /# Head of Widgets/);
  assert.match(md, /The role at a glance/);
  assert.match(md, /Deliver the tasks agreed with your lead/);
});

test("labels and formatting stay readable", () => {
  assert.ok(categoryLabel("policies").toLowerCase().startsWith("policies"));
  assert.ok(roleLabel("admin").length > 0);
  assert.ok(statusMeta("published").label.length > 0);
  assert.equal(formatBytes(1024), "1 KB");
  assert.ok(folderOf({ category: "policies", status: "published" }).length > 0);
});
