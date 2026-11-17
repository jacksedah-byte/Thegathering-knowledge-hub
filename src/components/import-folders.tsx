import { useMemo, useState } from "react";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

type Node = { name: string; path: string; count: number; children: Map<string, Node> };

/** Imported records shown in the folder tree they came from. Choosing a folder shows it and everything inside. */
export function ImportedFolders({ paths, active, onPick }: { paths: (string | null)[]; active: string; onPick: (path: string) => void }) {
  const root = useMemo(() => {
    const top: Node = { name: "", path: "", count: 0, children: new Map() };
    for (const p of paths) {
      if (!p) continue;
      let node = top;
      let acc = "";
      for (const part of p.split("/").filter(Boolean)) {
        acc = acc ? `${acc}/${part}` : part;
        if (!node.children.has(part)) node.children.set(part, { name: part, path: acc, count: 0, children: new Map() });
        node = node.children.get(part)!;
        node.count++;
      }
    }
    return top;
  }, [paths]);
  if (root.children.size === 0) return null;
  return (
    <nav aria-label="Imported folders" className="mt-3 border border-border bg-card">
      <p className="border-b border-border px-4 py-2.5 eyebrow text-navy/70">Imported folders{active ? ` · ${active}` : ""}</p>
      <ul className="max-h-80 overflow-y-auto py-1">
        {Array.from(root.children.values()).sort((a, b) => a.name.localeCompare(b.name)).map((n) => <Branch key={n.path} node={n} depth={0} active={active} onPick={onPick} />)}
      </ul>
    </nav>
  );
}

function Branch({ node, depth, active, onPick }: { node: Node; depth: number; active: string; onPick: (path: string) => void }) {
  const [open, setOpen] = useState(depth === 0 || active.startsWith(node.path));
  const kids = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
  const on = active === node.path;
  return (
    <li>
      <div className={cn("flex items-center gap-1 pr-3 text-[0.7rem]", on ? "bg-navy text-paper" : "text-navy hover:bg-paper")} style={{ paddingLeft: 8 + depth * 16 }}>
        <button type="button" aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`} disabled={!kids.length} onClick={() => setOpen((o) => !o)} className="grid size-6 cursor-pointer place-items-center disabled:opacity-0">
          <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
        <button type="button" onClick={() => onPick(on ? "" : node.path)} aria-pressed={on} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1.5 text-left">
          {open && kids.length ? <FolderOpen className="size-3.5 shrink-0" /> : <Folder className="size-3.5 shrink-0" />}
          <span className="truncate font-medium">{node.name}</span>
          <span className={cn("ml-auto px-1.5 text-[0.6rem]", on ? "bg-[#33CC7A] text-navy" : "bg-sand")}>{node.count}</span>
        </button>
      </div>
      {open && kids.length > 0 && <ul>{kids.map((k) => <Branch key={k.path} node={k} depth={depth + 1} active={active} onPick={onPick} />)}</ul>}
    </li>
  );
}
