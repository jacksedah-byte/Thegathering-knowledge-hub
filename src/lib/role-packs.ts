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
    sign: [P("05"), "TGC-PPL-013", "TGC-PPL-028", "TGC-GOV-019"],
    onboard: ["TGC-GOV-017", "TGC-GOV-018", "TGC-GOV-011", "TGC-GOV-010", P("12"), P("22")],
    role: ["TGC-GOV-012", "TGC-GOV-013", "TGC-GOV-015", "TGC-GOV-016", "TGC-GOV-014", "TGC-MEL-001"],
    leaving: ["TGC-PPL-016"],
  }),
  pack("operations", "Director of Operations & Event Production", "Leadership", "Leads the delivery of every event.", {
    sign: [...SIGN, "TGC-PPL-020"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-EVT-015", "TGC-OPS-020", "TGC-POL-030", "TGC-POL-033", "TGC-GOV-015"],
  }),
  pack("partnerships", "Head of Partnerships & Sponsorships", "Leadership", "Builds the relationships that fund our gatherings.", {
    sign: [...SIGN, "TGC-PPL-021"],
    role: ["TGC-POL-026", "TGC-PAR-004", "TGC-PAR-005", "TGC-PAR-006", "TGC-PAR-007", "TGC-CON-008", "TGC-CON-009", "TGC-COM-003", "TGC-FUN-001", "TGC-FUN-002", "TGC-FUN-003", "TGC-FUN-004"],
  }),
  pack("finance", "Finance Lead", "Leadership", "Keeps money and financial records in order.", {
    sign: [...SIGN, "TGC-PPL-022"],
    role: ["TGC-FIN-003", "TGC-FIN-004", "TGC-FIN-005", "TGC-FIN-006", "TGC-FIN-007", "TGC-FIN-008", "TGC-POL-031", "TGC-POL-035", "TGC-POL-036"],
  }),
  pack("communications", "Communications Lead", "Leadership", "Keeps the brand and story consistent.", {
    sign: [...SIGN, "TGC-PPL-023"],
    role: ["TGC-COM-001", "TGC-COM-002", "TGC-COM-004", "TGC-COM-005", "TGC-COM-006", "TGC-POL-027", "TGC-POL-028", "TGC-POL-025"],
  }),
  pack("volunteers", "Volunteer Coordinator", "Leadership", "Recruits, prepares and looks after our volunteers.", {
    sign: [...SIGN, "TGC-PPL-024"],
    role: [P("15"), "TGC-PPL-005", "TGC-PPL-006", "TGC-PPL-007", "TGC-PPL-009", "TGC-PPL-010", "TGC-PPL-011", "TGC-PPL-027", "TGC-POL-031", "TGC-EVT-013"],
  }),
  pack("systems", "Systems and Records Administrator", "Leadership", "Keeps our internal systems, access and records in order.", {
    sign: [...SIGN, "TGC-PPL-026"],
    role: ["TGC-OPS-019", "TGC-OPS-022", "TGC-POL-028", "TGC-PPL-003", "TGC-PPL-010"],
  }),
  pack("project-lead", "Project Lead", "Team", "Leads one event or engagement from go-ahead to closeout.", {
    sign: [...SIGN, "TGC-PPL-025"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-009", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-EVT-015", "TGC-FIN-005", "TGC-TPL-009", "TGC-TPL-010"],
  }),
  pack("event-manager", "Event Manager", "Team", "Plans and manages events within the operations team.", {
    sign: [...SIGN, "TGC-PPL-001"],
    role: [P("23"), P("20"), "TGC-EVT-007", "TGC-EVT-010", "TGC-EVT-011", "TGC-EVT-012", "TGC-OPS-020"],
  }),
  pack("team-member", "Team member or collaborator", "Team", "Anyone joining a department without a role description of their own yet.", {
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
