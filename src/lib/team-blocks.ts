/**
 * Brings every list of people in a document up to date with the team on the website.
 *
 * The library was written when three people led the company. Wherever a document lists people
 * (a table of holders, a bulleted leadership list, a "who to contact" line, a slide of faces),
 * that list is rebuilt from the website's current team: new people are added, people who have
 * left are removed, and changed names and roles are corrected. Anything written about a person
 * who is still there (a bio, a responsibility) is kept.
 */

export type TeamMember = { name: string; role: string; group: string };

const clean = (s: string) => s.replace(/\*+/g, "").replace(/\s+/g, " ").trim();
const norm = (s: string) => clean(s).toLowerCase().replace(/&/g, "and").replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

/** Two spellings of one person's name: same first and last word, or one contains the other. */
function sameName(a: string, b: string) {
  const x = norm(a).split(" ").filter(Boolean), y = norm(b).split(" ").filter(Boolean);
  if (!x.length || !y.length) return false;
  const xs = x.join(" "), ys = y.join(" ");
  if (xs === ys || xs.includes(ys) || ys.includes(xs)) return true;
  const set = new Set(y);
  const shared = x.filter((w) => w.length > 2 && set.has(w)).length;
  return shared >= 2 || (x[0] === y[0] && x[x.length - 1] === y[y.length - 1]);
}

const initials = (name: string) => {
  const words = clean(name).replace(/\([^)]*\)/g, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(jr|sr)\.?$/i.test(w));
  return words.length > 1 ? `${words[0]![0]}${words[words.length - 1]![0]}`.toUpperCase() : (words[0]?.[0] ?? "").toUpperCase();
};

type Scope = "leadership" | "advisory" | "team";

function scopeFor(heading: string): Scope {
  const h = heading.toLowerCase();
  if (/advis/.test(h)) return "advisory";
  if (/lead|leader|director|executive|people who lead|confirmed|holder/.test(h)) return "leadership";
  if (/team|people|who to contact|staff|contact/.test(h)) return /contact/.test(h) ? "leadership" : "team";
  return "leadership";
}

function peopleFor(team: TeamMember[], scope: Scope) {
  const g = (p: TeamMember) => p.group.toLowerCase();
  const list = scope === "leadership" ? team.filter((p) => /lead/.test(g(p)))
    : scope === "advisory" ? team.filter((p) => /advis/.test(g(p)))
    : team.filter((p) => !/advis/.test(g(p)));
  return (list.length ? list : team).map((p) => ({ ...p, name: clean(p.name), role: clean(p.role) }));
}

/** Rebuilds people lists. `known` are names the documents may contain (past and present). */
export function refreshTeamBlocks(content: string, team: TeamMember[], known: string[], knownRoles: string[] = []): string {
  if (!team.length || !content) return content;
  // Lists are rebuilt only where they name people the library was written with (or who have left),
  // so other lists of people (an event's crew, meeting attendees) are left alone.
  const triggers = [...new Set(known.map(clean).filter((n) => n.length > 3))];
  const names = [...new Set([...triggers, ...team.map((p) => p.name)].map(clean).filter((n) => n.length > 3))];
  const hits = (text: string, list: string[]) => list.filter((n) => text.includes(n) || norm(text).includes(norm(n))).length;
  const mentions = (text: string) => hits(text, names);
  const stale = (text: string) => hits(text, triggers) >= 2;
  const findPerson = (text: string) => team.find((p) => norm(text).includes(norm(p.name)) || sameName(text, p.name));

  const lines = content.split("\n");
  const out: string[] = [];
  let heading = "";
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (/^#{1,6}\s/.test(line)) { heading = line; out.push(line); i++; continue; }

    // Tables.
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1]!)) {
      let j = i + 2;
      while (j < lines.length && /^\s*\|.*\|\s*$/.test(lines[j]!)) j++;
      const block = lines.slice(i, j);
      out.push(...rebuildTable(block, heading));
      i = j;
      continue;
    }

    // Bullet lists.
    if (/^\s*[-*]\s+/.test(line)) {
      let j = i;
      while (j < lines.length && /^\s*[-*]\s+/.test(lines[j]!)) j++;
      const block = lines.slice(i, j);
      out.push(...(stale(block.join("\n")) ? rebuildList(block, heading) : block));
      i = j;
      continue;
    }

    // A single line naming several people.
    if (line.trim() && stale(line)) { out.push(rebuildLine(line, heading)); i++; continue; }

    out.push(line);
    i++;
  }
  return out.join("\n");

  function rebuildTable(block: string[], head: string): string[] {
    const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const header = cells(block[0]!).map((h) => h.toLowerCase());
    const rows = block.slice(2).map(cells);
    if (!stale(block.join("\n"))) {
      // Role tables (department, head, held by): fill holders for roles the website names.
      return fillHolders(block, header, rows);
    }
    if (header.some((h) => /department|function/.test(h))) return fillHolders(block, header, rows);
    const nameCol = header.findIndex((h) => /name|holder|held by|who|person/.test(h));
    const roleCol = header.findIndex((h) => /role|position|title|lead/.test(h));
    const groupCol = header.findIndex((h) => /group|team/.test(h));
    if (nameCol < 0) return block;
    const people = peopleFor(team, scopeFor(head));
    const built = people.map((p) => {
      const existing = rows.find((r) => r[nameCol] && sameName(r[nameCol]!, p.name));
      const row = existing ? [...existing] : header.map(() => "—");
      row[nameCol] = p.name;
      if (roleCol >= 0) row[roleCol] = p.role || row[roleCol] || "—";
      if (groupCol >= 0) row[groupCol] = p.group || "—";
      return `| ${row.map((c) => c.replace(/\|/g, "/")).join(" | ")} |`;
    });
    return [block[0]!, block[1]!, ...built];
  }

  function fillHolders(block: string[], header: string[], rows: string[][]): string[] {
    const heldCol = header.findIndex((h) => /held by|holder|name|who/.test(h));
    const roleCol = header.findIndex((h) => /lead|role|position|head/.test(h));
    if (heldCol < 0 || roleCol < 0) return block;
    let changed = false;
    const next = rows.map((r) => {
      const role = r[roleCol] ?? "";
      const held = r[heldCol] ?? "";
      // Only fill an empty or "to be appointed" cell, or correct a person's name; never overwrite wording like "Event lead".
      const open = !held.trim() || /^\[.*\]$|^[-—–]$|to be (appointed|confirmed)|vacant|tbc|tba/i.test(held.trim());
      const isPerson = names.some((n) => sameName(held, n));
      const holder = open || isPerson ? team.find((p) => norm(p.role) === norm(role)) : undefined;
      const row = [...r];
      if (!holder) {
        // Same person, newer spelling of their name on the website.
        const same = isPerson ? team.find((p) => row[heldCol] && sameName(row[heldCol]!, p.name)) : undefined;
        if (same && clean(same.name) !== row[heldCol]) { row[heldCol] = clean(same.name); changed = true; }
        return row;
      }
      if (!sameName(row[heldCol] ?? "", holder.name)) { row[heldCol] = clean(holder.name); changed = true; }
      return row;
    });
    return changed ? [block[0]!, block[1]!, ...next.map((r) => `| ${r.join(" | ")} |`)] : block;
  }

  function rebuildList(block: string[], head: string): string[] {
    const people = peopleFor(team, scopeFor(head));
    const items = block.map((l) => l.replace(/^\s*[-*]\s+/, ""));
    const bullet = /^\s*([-*])/.exec(block[0]!)?.[1] ?? "-";
    // Slides: initials, then names, roles and bios as separate bullets.
    if (items.some((t) => /^[A-Z]{2,3}$/.test(t.trim()))) {
      const roles = new Set([...knownRoles, ...team.map((p) => p.role)].map(norm));
      const bios = items.filter((t) => t.length > 40 && !mentions(t) && !roles.has(norm(t)));
      const oldNames = items.filter((t) => mentions(t) === 1 && t.length < 60);
      const keptBios = oldNames.map((n, k) => ({ person: findPerson(n), bio: bios[k] })).filter((x) => x.person && x.bio);
      return [
        ...people.map((p) => `${bullet} ${initials(p.name)}`),
        ...people.map((p) => `${bullet} ${p.name}`),
        ...people.map((p) => `${bullet} ${p.role}`),
        ...people.map((p) => keptBios.find((b) => b.person && sameName(b.person.name, p.name))?.bio).filter(Boolean).map((b) => `${bullet} ${b}`),
      ];
    }
    // "**Name** — Role" style, or "Name — Role".
    const bold = items.some((t) => /^\*\*/.test(t));
    const sep = items.find((t) => / — | – | - /.test(t))?.match(/ — | – | - /)?.[0] ?? " — ";
    return people.map((p) => `${bullet} ${bold ? `**${p.name}**` : p.name}${p.role ? `${sep}${p.role}` : ""}`);
  }

  function rebuildLine(line: string, head: string): string {
    const people = peopleFor(team, scopeFor(head));
    // "Name, Role · Name, Role · email · website": rebuild the people, keep everything else.
    if (line.includes(" · ")) {
      const parts = line.split(" · ");
      const firstPerson = parts.findIndex((p) => mentions(p) > 0);
      const rest = parts.filter((p) => mentions(p) === 0);
      const style = parts[firstPerson] ?? "";
      const withRole = /,/.test(style);
      const built = people.map((p) => (withRole ? `${p.name}, ${p.role}` : p.name));
      const before = rest.filter((_, k) => k < firstPerson);
      const after = rest.filter((_, k) => k >= firstPerson);
      return [...before, ...built, ...after].join(" · ");
    }
    // "A (Role), B (Role) and C (Role)." inside a sentence.
    const list = people.map((p) => (/\(/.test(line) ? `${p.name} (${p.role})` : p.name));
    const joined = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] ?? "";
    // Replace from the first named person to the last one.
    const spans = names.map((n) => ({ n, at: line.indexOf(n) })).filter((x) => x.at >= 0);
    if (spans.length < 2) return line;
    const start = Math.min(...spans.map((s) => s.at));
    const lastSpan = spans.reduce((a, b) => (b.at > a.at ? b : a));
    let end = lastSpan.at + lastSpan.n.length;
    const paren = /^\s*\([^)]*\)/.exec(line.slice(end));
    if (paren) end += paren[0].length;
    return line.slice(0, start) + joined + line.slice(end);
  }
}
