/**
 * The documents each role receives, in the order they are sent. Choosing a role
 * in the library shows only these documents, ready to send to one person.
 */

export type RoleStep = { key: string; label: string; hint: string; description: string; refs: string[] };
export type RolePack = { key: string; label: string; group: string; summary: string; steps: RoleStep[] };

const P = (n: string) => `TGC-PACK-0${n}`;

const INTRODUCE = [P("01"), P("03"), P("04")];
const SIGN = [P("05"), "TGC-PPL-012", "TGC-PPL-014", P("08"), P("16")];
const ONBOARD = [P("11"), P("12"), P("13"), P("14"), P("17"), P("19"), P("22"), "TGC-GOV-018", "TGC-GOV-011"];
const TOOLS = [P("10"), P("21"), P("24"), P("25")];
const LEAVING = ["TGC-PPL-015", "TGC-PPL-016"];
/** Terms every member of the management team signs with their appointment. */
const MANAGEMENT_TERMS = "TGC-PPL-031";
/** Quality documents every member of top management works with. */
const QUALITY = ["TGC-QMS-005", "TGC-QMS-006", "TGC-QMS-007", "TGC-QMS-008", "TGC-QMS-009", "TGC-QMS-013", "TGC-QMS-016", "TGC-QMS-018", "TGC-QMS-020"];

function pack(key: string, label: string, group: string, summary: string, parts: { introduce?: string[]; sign?: string[]; onboard?: string[]; role: string[]; leaving?: string[] }): RolePack {
  return {
    key,
    label,
    group,
    summary,
    steps: [
      { key: "introduce", label: "1 · Introduce", hint: "Before anything is signed", description: "Who we are and what joining involves. Safe to send first.", refs: parts.introduce ?? INTRODUCE },
      { key: "sign", label: "2 · Appoint and sign", hint: "Sign and return", description: "The NDA, the letter of appointment with the role description, and the forms to return. Collect signatures with Send for signature on each document.", refs: parts.sign ?? SIGN },
      { key: "onboard", label: "3 · Onboard", hint: "After the NDA is signed", description: "How we work, our policies and our internal tools. Send only once the NDA has come back signed.", refs: parts.onboard ?? [...ONBOARD, ...TOOLS] },
      { key: "role", label: "4 · For the role", hint: "Working documents", description: "The policies, templates and guides this role uses day to day.", refs: parts.role },
      { key: "leaving", label: "5 · When they leave", hint: "End of appointment", description: "The end-of-appointment letter with the handover checklist, and the letter of service.", refs: parts.leaving ?? LEAVING },
    ],
  };
}

export const ROLE_PACKS: RolePack[] = [
  pack("steering", "Steering Committee member", "Governance", "A member appointed to give strategic direction and oversight.", {
    introduce: [P("02"), P("03")],
    sign: [P("05"), "TGC-PPL-013", "TGC-PPL-028", "TGC-GOV-019", "TGC-QMS-002"],
    onboard: ["TGC-GOV-017", "TGC-GOV-018", "TGC-GOV-011", "TGC-GOV-010", P("12"), P("22")],
    role: ["TGC-GOV-012", "TGC-GOV-013", "TGC-GOV-015", "TGC-GOV-016", "TGC-GOV-014", "TGC-MEL-001", "TGC-QMS-005", "TGC-QMS-006", "TGC-QMS-007", "TGC-QMS-008", "TGC-QMS-016", "TGC-QMS-017"],
    leaving: ["TGC-PPL-016"],
  }),
  pack("top-management", "Top management or special group member", "Governance", "A head of department, or a member of a task team, working group or panel.", {
    introduce: [P("02"), P("03"), P("04")],
    sign: [P("05"), "TGC-QMS-001", "TGC-PPL-014", P("08")],
    role: [...QUALITY, "TGC-QMS-003", "TGC-QMS-015", "TGC-QMS-017"],
  }),
  pack("operations", "Director of Operations & Event Production", "Leadership", "Leads the delivery of every event.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-020"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-EVT-015", "TGC-OPS-020", "TGC-POL-030", "TGC-POL-033", "TGC-GOV-015", "TGC-QMS-010", "TGC-QMS-011", "TGC-QMS-012", ...QUALITY],
  }),
  pack("partnerships", "Head of Partnerships & Sponsorships", "Leadership", "Builds the relationships that fund our gatherings.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-021"],
    role: ["TGC-POL-026", "TGC-PAR-004", "TGC-PAR-005", "TGC-PAR-006", "TGC-PAR-007", "TGC-CON-008", "TGC-CON-009", "TGC-COM-003", "TGC-FUN-001", "TGC-FUN-002", "TGC-FUN-003", "TGC-FUN-004", ...QUALITY],
  }),
  pack("finance", "Finance Lead", "Leadership", "Keeps money and financial records in order.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-022"],
    role: ["TGC-FIN-003", "TGC-FIN-004", "TGC-FIN-005", "TGC-FIN-006", "TGC-FIN-007", "TGC-FIN-008", "TGC-POL-031", "TGC-POL-035", "TGC-POL-036", "TGC-QMS-010", "TGC-QMS-011", ...QUALITY],
  }),
  pack("communications", "Communications Lead", "Leadership", "Keeps the brand and story consistent.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-023"],
    role: ["TGC-COM-001", "TGC-COM-002", "TGC-COM-004", "TGC-COM-005", "TGC-COM-006", "TGC-POL-027", "TGC-POL-028", "TGC-POL-025", ...QUALITY],
  }),
  pack("volunteers", "Volunteer Coordinator", "Leadership", "Recruits, prepares and looks after our volunteers.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-024"],
    role: [P("15"), "TGC-PPL-005", "TGC-PPL-006", "TGC-PPL-007", "TGC-PPL-009", "TGC-PPL-010", "TGC-PPL-011", "TGC-PPL-027", "TGC-POL-031", "TGC-EVT-013", ...QUALITY],
  }),
  pack("systems", "Systems and Records Administrator", "Leadership", "Keeps our internal systems, access and records in order.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-026"],
    role: ["TGC-OPS-019", "TGC-OPS-022", "TGC-POL-028", "TGC-PPL-003", "TGC-PPL-010", "TGC-QMS-003", "TGC-QMS-014", "TGC-QMS-015", "TGC-QMS-019", ...QUALITY],
  }),
  pack("project-lead", "Project Lead", "Team", "Leads one event or engagement from go-ahead to closeout.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-025"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-009", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-EVT-015", "TGC-FIN-005", "TGC-TPL-009", "TGC-TPL-010", "TGC-QMS-011", "TGC-QMS-012", "TGC-QMS-018"],
  }),
  pack("event-manager", "Event Manager", "Team", "Plans and manages events within the operations team.", {
    sign: [...SIGN, "TGC-PPL-001"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-OPS-020"],
  }),
  pack("business-development", "Business Development Lead", "Leadership", "Builds the pipeline of clients, partners and collaborators.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-032"],
    role: ["TGC-COM-003", "TGC-PAR-004", "TGC-PAR-005", "TGC-PAR-006", "TGC-PAR-007", "TGC-CON-007", "TGC-CON-012", "TGC-EVT-009", "TGC-FUN-002", "TGC-POL-026", "TGC-POL-036", ...QUALITY],
  }),
  pack("social-media", "Social Media & Marketing Lead", "Leadership", "Grows our audience and tells our story on every channel.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-033"],
    role: ["TGC-COM-001", "TGC-COM-002", "TGC-COM-004", "TGC-COM-005", "TGC-COM-006", "TGC-POL-027", "TGC-POL-028", "TGC-POL-037", "TGC-EVT-008", "TGC-PPL-005", ...QUALITY],
  }),
  pack("personnel", "Personnel Management Lead", "Leadership", "Runs the volunteer and people structure, from recruitment to recognition.", {
    sign: [...SIGN, MANAGEMENT_TERMS, "TGC-PPL-034"],
    role: [P("15"), "TGC-PPL-005", "TGC-PPL-006", "TGC-PPL-007", "TGC-PPL-009", "TGC-PPL-010", "TGC-PPL-011", "TGC-PPL-024", "TGC-PPL-027", "TGC-PPL-036", "TGC-PPL-015", "TGC-PPL-016", "TGC-POL-031", "TGC-EVT-007", "TGC-EVT-013", ...QUALITY],
  }),
  pack("advisory", "Advisory Board member", "Governance", "Gives independent, expert advice to the Founder & CEO and the Steering Committee.", {
    introduce: [P("02"), P("03"), "TGC-PPL-029", "TGC-GOV-014"],
    sign: [P("05"), "TGC-PPL-030", "TGC-PPL-014"],
    onboard: ["TGC-GOV-017", "TGC-GOV-018", "TGC-GOV-011", "TGC-GOV-010", P("12"), P("22")],
    role: ["TGC-GOV-014", "TGC-GOV-012", "TGC-GOV-013", "TGC-GOV-015", "TGC-MEL-001"],
    leaving: ["TGC-PPL-016"],
  }),
  pack("consultant", "Consultant or contractor", "Team", "Engaged for a defined piece of work under an engagement letter.", {
    introduce: [P("01"), P("03")],
    sign: [P("05"), "TGC-CON-006", "TGC-PPL-014"],
    onboard: [P("12"), P("22"), "TGC-GOV-011"],
    role: [P("20"), "TGC-CON-012", "TGC-POL-025"],
    leaving: ["TGC-PPL-016"],
  }),
  pack("team-member", "Core team member or collaborator", "Team", "Anyone joining a department without a role description of their own yet.", {
    sign: [...SIGN, "TGC-PPL-036"],
    role: [P("20"), "TGC-POL-025", "TGC-POL-031"],
  }),
  pack("volunteer", "Event volunteer", "Volunteers", "Gives time on event days.", {
    introduce: [P("01"), P("04"), "TGC-PPL-006"],
    sign: [P("05"), P("15"), "TGC-PPL-027", P("16")],
    onboard: ["TGC-PPL-009", "TGC-PPL-011", P("12"), P("13"), P("17")],
    role: [P("20"), "TGC-PPL-002", "TGC-POL-031"],
  }),
  pack("intern", "Intern or fellow", "Volunteers", "On a structured learning placement.", {
    sign: [P("05"), "TGC-PPL-008", P("08"), P("16")],
    onboard: [...ONBOARD, ...TOOLS, "TGC-PPL-009"],
    role: [P("20"), "TGC-PPL-010", "TGC-POL-031"],
  }),
];

export const ROLE_PACK_BY_KEY: Record<string, RolePack> = Object.fromEntries(ROLE_PACKS.map((p) => [p.key, p]));

/** Words people type in "Signing as" for each role, most specific first. */
const MATCHERS: [RegExp, string][] = [
  [/steering/, "steering"],
  [/advis/, "advisory"],
  [/business development|\bbd\b|sales/, "business-development"],
  [/social media|marketing/, "social-media"],
  [/personnel|human resources|\bhr\b|people (lead|manager)/, "personnel"],
  [/volunteer coordinator|coordinator of volunteers/, "volunteers"],
  [/partnership|sponsor/, "partnerships"],
  [/financ|treasur|account/, "finance"],
  [/communication|comms|brand/, "communications"],
  [/operations|production/, "operations"],
  [/system|records|\bit\b/, "systems"],
  [/project lead/, "project-lead"],
  [/event manager/, "event-manager"],
  [/intern|fellow/, "intern"],
  [/consult|contractor/, "consultant"],
  [/volunteer/, "volunteer"],
  [/head of|management|director|manager|special group|task team|working group/, "top-management"],
  [/team|collaborator|member|core/, "team-member"],
];

/** The role pack for what someone typed in "Signing as", e.g. "Volunteer" or "Finance Lead". */
export function packForCapacity(text: string | undefined): RolePack | undefined {
  const t = (text ?? "").toLowerCase().trim();
  if (!t) return undefined;
  const exact = ROLE_PACKS.find((p) => p.label.toLowerCase() === t || p.key === t);
  if (exact) return exact;
  const hit = MATCHERS.find(([re]) => re.test(t));
  return hit ? ROLE_PACK_BY_KEY[hit[1]] : undefined;
}
