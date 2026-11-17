import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";

const err = (e: unknown) => toast.error(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "That didn't work.");

/** The fixed list of departments members and sharing pick from. */
export function DepartmentsAdmin() {
  const data = useQuery(api.departments.list);
  const add = useMutation(api.departments.add);
  const rename = useMutation(api.departments.rename);
  const remove = useMutation(api.departments.remove);
  const move = useMutation(api.departments.move);
  const merge = useMutation(api.departments.merge);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: Id<"departments">; name: string } | null>(null);
  const [mergeInto, setMergeInto] = useState<Record<string, string>>({});

  if (!data) return <p className="text-[0.72rem] text-muted-foreground">Loading departments…</p>;
  if (!data.canManage) return <p className="text-[0.72rem] text-muted-foreground">Only a Super Administrator or the CEO can manage departments.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="border border-border bg-card p-5">
        <p className="eyebrow text-navy/60">Departments</p>
        <p className="mt-1 text-[0.7rem] leading-5 text-muted-foreground">Members, invitations and sharing choose from this list, so "Ops" and "Operations" can't both appear. Renaming a department updates everyone and every record shared with it.</p>
        <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); try { await add({ name }); setName(""); toast.success("Department added."); } catch (x) { err(x); } }}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New department, e.g. Operations" className="h-9 rounded-none" aria-label="New department name" />
          <Button type="submit" disabled={name.trim().length < 2} className="h-9 cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">Add</Button>
        </form>
        {data.departments.length === 0 ? (
          <p className="mt-4 text-[0.7rem] text-muted-foreground">No departments yet. Add the first one above.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border border border-border">
            {data.departments.map((d, i) => (
              <li key={d._id} className="flex items-center gap-2 px-3 py-2">
                {editing?.id === d._id ? (
                  <form className="flex flex-1 gap-2" onSubmit={async (e) => { e.preventDefault(); try { await rename({ id: d._id, name: editing?.name ?? d.name }); setEditing(null); toast.success("Renamed everywhere."); } catch (x) { err(x); } }}>
                    <Input autoFocus value={editing?.name ?? ""} onChange={(e) => setEditing({ id: d._id, name: e.target.value })} className="h-8 rounded-none" aria-label="Department name" />
                    <Button type="submit" size="sm" className="h-8 cursor-pointer rounded-none bg-navy text-paper">Save</Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8 cursor-pointer rounded-none" onClick={() => setEditing(null)}>Cancel</Button>
                  </form>
                ) : (
                  <>
                    <span className="flex-1 text-[0.76rem] font-medium text-navy">{d.name}<span className="ml-2 text-[0.62rem] font-normal text-muted-foreground">{d.members} {d.members === 1 ? "member" : "members"}</span></span>
                    <button type="button" aria-label={`Move ${d.name} up`} disabled={i === 0} onClick={() => move({ id: d._id, direction: -1 }).catch(err)} className="grid size-7 cursor-pointer place-items-center text-navy/70 hover:text-navy disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                    <button type="button" aria-label={`Move ${d.name} down`} disabled={i === data.departments.length - 1} onClick={() => move({ id: d._id, direction: 1 }).catch(err)} className="grid size-7 cursor-pointer place-items-center text-navy/70 hover:text-navy disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                    <button type="button" aria-label={`Rename ${d.name}`} onClick={() => setEditing({ id: d._id, name: d.name })} className="grid size-7 cursor-pointer place-items-center text-navy/70 hover:text-navy"><Pencil className="size-3.5" /></button>
                    <button type="button" aria-label={`Remove ${d.name}`} onClick={async () => { if (window.confirm(`Remove ${d.name}?`)) { try { await remove({ id: d._id }); toast.success("Removed."); } catch (x) { err(x); } } }} className="grid size-7 cursor-pointer place-items-center text-red-700/70 hover:text-red-700"><Trash2 className="size-3.5" /></button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border border-border bg-paper p-5">
        <p className="eyebrow text-navy/60">Names typed on profiles</p>
        {data.unmanaged.length === 0 ? (
          <p className="mt-2 text-[0.7rem] text-muted-foreground">Every member's department is in the list.</p>
        ) : (
          <>
            <p className="mt-1 text-[0.7rem] leading-5 text-muted-foreground">These were typed by hand and aren't in the list. Add one as a department, or fold it into an existing one.</p>
            <ul className="mt-3 space-y-2">
              {data.unmanaged.map((name) => (
                <li key={name} className="flex flex-wrap items-center gap-2 border border-border bg-card px-3 py-2">
                  <span className="text-[0.74rem] font-medium text-navy">{name}</span>
                  <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none border-navy text-[0.62rem] text-navy" onClick={() => add({ name }).then(() => toast.success("Added.")).catch(err)}>Add to list</Button>
                  {data.departments.length > 0 && (
                    <span className="ml-auto flex items-center gap-1">
                      <select value={mergeInto[name] ?? ""} onChange={(e) => setMergeInto({ ...mergeInto, [name]: e.target.value })} className="h-7 border border-border bg-card px-1 text-[0.62rem]" aria-label={`Fold ${name} into`}>
                        <option value="">Fold into…</option>
                        {data.departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                      </select>
                      {mergeInto[name] && <Button size="sm" className="h-7 cursor-pointer rounded-none bg-navy text-[0.62rem] text-paper" onClick={() => merge({ from: name, into: mergeInto[name] as Id<"departments"> }).then(() => toast.success(`${name} folded in.`)).catch(err)}>Go</Button>}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

/** A department dropdown for forms; falls back to typing when no list exists yet. */
export function DepartmentSelect({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const data = useQuery(api.departments.list);
  const names = data?.departments.map((d) => d.name) ?? [];
  if (!data || names.length === 0) {
    return <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="rounded-none" placeholder="Departments are set up in Administration → Departments" />;
  }
  const known = !value || names.some((n) => n.toLowerCase() === value.toLowerCase());
  return (
    <select id={id} value={known ? names.find((n) => n.toLowerCase() === value.toLowerCase()) ?? "" : value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-none border border-border bg-card px-2.5 text-sm">
      <option value="">No department</option>
      {names.map((n) => <option key={n} value={n}>{n}</option>)}
      {!known && <option value={value}>{value} (not in the list)</option>}
    </select>
  );
}
