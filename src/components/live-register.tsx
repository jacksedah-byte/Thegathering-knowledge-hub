/** A live register: a sortable, filterable table with add/edit forms, links to projects, GatherOS and documents. */
import { DownloadGate, useRecordDownload } from "@/components/download-access";
import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { STAGE_PROBABILITY, registerDef, riskRating, riskScore, type RegisterDef } from "@/lib/registers";
import { Download, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";

type Row = { _id: Id<"registerEntries">; data: Record<string, unknown>; projectId: Id<"projects"> | null; projectName: string | null; gatherosUrl: string | null; docs: { ref: string; id: Id<"documents"> | null; title: string | null }[]; updatedAt: number; updatedBy: string };

const money = (n: unknown) => (n === undefined || n === null || n === "" ? "" : Number(n).toLocaleString("en-KE"));
const RATING_CLASS: Record<string, string> = { Critical: "bg-destructive text-white", High: "bg-amber-500 text-white", Medium: "bg-sand text-navy", Low: "bg-green/25 text-navy" };

function cellValue(def: RegisterDef, key: string, data: Record<string, unknown>) {
  const f = def.fields.find((x) => x.key === key);
  const v = data[key];
  if (f?.type === "money") return money(v);
  if (f?.type === "date" && v) return new Date(`${v}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return v === undefined || v === null ? "" : String(v);
}

function computed(def: RegisterDef, data: Record<string, unknown>) {
  if (def.key === "risks") {
    const score = riskScore(data);
    return [{ label: "Score", node: <span className={`inline-block min-w-12 px-1.5 py-0.5 text-center text-[0.62rem] font-bold ${RATING_CLASS[riskRating(score)] ?? ""}`}>{score} {riskRating(score)}</span> }];
  }
  if (def.key === "sponsorships") {
    const total = (Number(data.cash) || 0) + (Number(data.inKind) || 0);
    const weighted = total * (STAGE_PROBABILITY[String(data.stage)] ?? 0);
    return [{ label: "Total", node: money(total) }, { label: "Weighted", node: money(Math.round(weighted)) }];
  }
  return [];
}

function toCsv(def: RegisterDef, rows: Row[]) {
  const cols = def.fields;
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = [[...cols.map((c) => c.label), "Project", "GatherOS", "Documents"].map(esc).join(",")];
  for (const r of rows) lines.push([...cols.map((c) => String(r.data[c.key] ?? "")), r.projectName ?? "", r.gatherosUrl ?? "", r.docs.map((d) => d.ref).join(" ")].map(esc).join(","));
  return lines.join("\n");
}

export function LiveRegister({ registerKey }: { registerKey: string }) {
  const def = registerDef(registerKey)!;
  const data = useQuery(api.liveRegisters.list, { register: registerKey });
  const remove = useMutation(api.liveRegisters.remove);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sortKey, setSortKey] = useState<string>(registerKey === "risks" ? "__score" : "");
  const recordFile = useRecordDownload();
  const statusField = def.statusKey ? def.fields.find((f) => f.key === def.statusKey) : undefined;
  const rows = (() => {
    let list = data?.rows ?? [];
    if (q.trim()) {
      const t = q.toLowerCase();
      list = list.filter((r) => JSON.stringify(r.data).toLowerCase().includes(t) || (r.projectName ?? "").toLowerCase().includes(t));
    }
    if (status) list = list.filter((r) => String(r.data[def.statusKey!]) === status);
    if (sortKey === "__score") list = [...list].sort((a, b) => riskScore(b.data) - riskScore(a.data));
    else if (sortKey) list = [...list].sort((a, b) => String(a.data[sortKey] ?? "").localeCompare(String(b.data[sortKey] ?? ""), undefined, { numeric: true }));
    return list;
  })();
  if (data === undefined) return <div className="h-40 animate-pulse bg-muted/40" />;
  if (data === null) return <p className="text-sm text-muted-foreground">Your role can't open this register.</p>;
  const cols = def.fields.filter((f) => f.inTable);
  const totals = def.fields.filter((f) => f.type === "money").map((f) => ({ f, sum: rows.reduce((n, r) => n + (Number(r.data[f.key]) || 0), 0) }));
  const ledgerNet = registerKey === "ledger" ? rows.reduce((n, r) => n + (r.data.type === "In" ? 1 : -1) * (Number(r.data.amount) || 0), 0) : null;

  return (
    <section>
      <div className="flex flex-col gap-3 border-l-2 border-green bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.72rem] leading-5 text-muted-foreground">
          {def.description} Governed by <Link to={`/ref/${def.sourceDoc}`} className="font-semibold text-navy underline">{def.sourceDoc}</Link>.
        </p>
        <div className="flex shrink-0 gap-2">
          <DownloadGate label="Request export"><Button size="sm" variant="outline" className="cursor-pointer rounded-none" onClick={async () => {
            if (!(await recordFile(`${def.label} register (CSV)`))) return;
            const blob = new Blob([toCsv(def, rows)], { type: "text/csv" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${def.label}.csv`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}><Download className="mr-1.5 size-3.5" /> CSV</Button></DownloadGate>
          {data.canEdit && <Button size="sm" className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={() => setEditing("new")}><Plus className="mr-1.5 size-3.5" /> Add entry</Button>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${def.short.toLowerCase()}`} className="rounded-none pl-8" aria-label={`Search ${def.label}`} />
        </div>
        {statusField?.options && (
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-none border border-border bg-card px-2 text-sm" aria-label="Filter by status">
            <option value="">All {statusField.label.toLowerCase()}</option>
            {statusField.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
        <span className="text-[0.68rem] text-muted-foreground">{rows.length} of {data.rows.length}</span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4 border border-dashed border-border bg-card px-6 py-10 text-center">
          <p className="font-display text-sm font-bold text-deep-navy">{data.rows.length ? "No entries match your search." : `No ${def.short.toLowerCase()} recorded yet.`}</p>
          {!data.rows.length && <p className="mt-1 text-[0.72rem] text-muted-foreground">{data.canEdit ? "Add the first entry, or run the Library update in Administration to load the starting entries." : "Entries will appear here once they're added."}</p>}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[760px] border-collapse text-left text-[0.72rem]">
            <thead>
              <tr className="bg-navy text-paper">
                {cols.map((c) => (
                  <th key={c.key} scope="col" className="px-3 py-2 font-display text-[0.64rem] font-semibold" style={c.width ? { minWidth: c.width } : undefined}>
                    <button className="cursor-pointer hover:underline" onClick={() => setSortKey(c.key)}>{c.label}</button>
                  </th>
                ))}
                {computed(def, {}).map((c) => <th key={c.label} scope="col" className="px-3 py-2 font-display text-[0.64rem] font-semibold"><button className="cursor-pointer hover:underline" onClick={() => setSortKey(def.key === "risks" ? "__score" : "")}>{c.label}</button></th>)}
                <th scope="col" className="px-3 py-2 font-display text-[0.64rem] font-semibold">Linked</th>
                <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r._id} className={`border-t border-border align-top ${i % 2 ? "bg-paper/60" : ""}`}>
                  {cols.map((c) => <td key={c.key} className={`px-3 py-2 ${c.type === "money" ? "text-right tabular-nums" : ""} ${c.key === cols[0].key ? "font-semibold text-navy" : "text-ink"}`}>{cellValue(def, c.key, r.data)}</td>)}
                  {computed(def, r.data).map((c) => <td key={c.label} className="px-3 py-2 text-right tabular-nums">{c.node}</td>)}
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-1">
                      {r.projectName && <span className="text-[0.64rem] text-navy">◆ {r.projectName}</span>}
                      {r.gatherosUrl && <a href={r.gatherosUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-navy underline">GatherOS <ExternalLink className="size-3" /></a>}
                      {r.docs.map((d) => d.id ? <Link key={d.ref} to={`/documents/${d.id}`} className="text-[0.64rem] text-navy underline">{d.ref}</Link> : <span key={d.ref} className="text-[0.64rem] text-muted-foreground">{d.ref}</span>)}
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    {data.canEdit && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2" aria-label="Edit entry" onClick={() => setEditing(r)}><Pencil className="size-3" /></Button>
                        <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2" aria-label="Delete entry" onClick={() => { if (window.confirm("Delete this entry? This can't be undone.")) void remove({ id: r._id }).then(() => toast.success("Entry deleted.")); }}><Trash2 className="size-3" /></Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {(totals.length > 0 || ledgerNet !== null) && (
              <tfoot>
                <tr className="border-t-2 border-navy bg-sand/60 font-semibold text-navy">
                  {cols.map((c, i) => {
                    const t = totals.find((x) => x.f.key === c.key);
                    return <td key={c.key} className={`px-3 py-2 ${t ? "text-right tabular-nums" : ""}`}>{i === 0 ? (ledgerNet !== null ? `Net: KES ${money(ledgerNet)}` : "Total") : t ? money(t.sum) : ""}</td>;
                  })}
                  {computed(def, {}).map((c) => <td key={c.label} />)}
                  <td /><td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      {editing && <EntryDialog def={def} row={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function EntryDialog({ def, row, onClose }: { def: RegisterDef; row: Row | null; onClose: () => void }) {
  const upsert = useMutation(api.liveRegisters.upsert);
  const projects = useQuery(api.projects.list, {});
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(def.fields.map((f) => [f.key, row?.data[f.key] === undefined ? "" : String(row.data[f.key])])));
  const [projectId, setProjectId] = useState<string>(row?.projectId ?? "");
  const [gatheros, setGatheros] = useState(row?.gatherosUrl ?? "");
  const [refs, setRefs] = useState((row?.docs ?? []).map((d) => d.ref).join(", "));
  const [busy, setBusy] = useState(false);
  const projectList = (projects ?? []) as unknown as { _id: Id<"projects">; name: string }[];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">{def.label}</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{row ? "Edit entry" : "Add entry"}</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">Fields marked * are required. Changes are logged.</DialogDescription>
        </div>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await upsert({
                register: def.key,
                id: row?._id,
                data: values,
                projectId: projectId ? (projectId as Id<"projects">) : null,
                gatherosUrl: gatheros,
                documentRefs: refs.split(/[\s,;]+/).filter(Boolean),
              });
              toast.success(row ? "Entry updated." : "Entry added.");
              onClose();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Could not save.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-6 py-5 sm:grid-cols-2">
            {def.fields.map((f) => (
              <div key={f.key} className={`space-y-1 ${f.type === "longtext" ? "sm:col-span-2" : ""}`}>
                <Label htmlFor={`f-${f.key}`} className="text-[0.68rem] font-semibold text-navy">{f.label}{f.required ? " *" : ""}</Label>
                {f.type === "select" ? (
                  <select id={`f-${f.key}`} required={f.required} value={values[f.key]} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm">
                    <option value="">Choose…</option>
                    {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : f.type === "longtext" ? (
                  <Textarea id={`f-${f.key}`} rows={3} required={f.required} value={values[f.key]} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="rounded-none" />
                ) : (
                  <Input
                    id={`f-${f.key}`}
                    required={f.required}
                    type={f.type === "date" ? "date" : f.type === "number" || f.type === "money" ? "number" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}
                    min={def.key === "risks" && f.type === "number" ? 1 : undefined}
                    max={def.key === "risks" && f.type === "number" ? 5 : undefined}
                    step={f.type === "money" ? "any" : undefined}
                    value={values[f.key]}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    className="rounded-none"
                  />
                )}
              </div>
            ))}
            <div className="mt-2 border-t border-border pt-3 sm:col-span-2">
              <p className="eyebrow text-navy/60">Links</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-project" className="text-[0.68rem] font-semibold text-navy">Project or event</Label>
              <select id="f-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm">
                <option value="">None</option>
                {projectList.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-gatheros" className="text-[0.68rem] font-semibold text-navy">GatherOS record link</Label>
              <Input id="f-gatheros" type="url" placeholder="https://…" value={gatheros} onChange={(e) => setGatheros(e.target.value)} className="rounded-none" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="f-refs" className="text-[0.68rem] font-semibold text-navy">Linked documents (references)</Label>
              <Input id="f-refs" placeholder="e.g. TGC-CON-008, TGC-PAR-004" value={refs} onChange={(e) => setRefs(e.target.value)} className="rounded-none" />
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">Save</Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
