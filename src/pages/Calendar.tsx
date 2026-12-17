import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useAction, useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AUDIENCE_LABEL, DAY, type Audience, type CalItem } from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { AlertTriangle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, Loader2, Lock, Plus, Trash2, Users } from "lucide-react";

type View = "month" | "week" | "agenda" | "team";
type Scope = { kind: "me" } | { kind: "person"; email: string } | { kind: "department"; name: string } | { kind: "all" };

const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const startOfWeek = (t: number) => startOfDay(t) - ((new Date(t).getDay() + 6) % 7) * DAY;
const fmtDay = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const fmtTime = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const toLocalInput = (t: number) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

/** Colours by kind of item, so the calendar reads at a glance. */
function tone(item: CalItem) {
  if (item.busy) return "bg-muted text-muted-foreground border-border";
  if (item.overdue || item.priority === "high") return "bg-red-50 text-red-800 border-red-200";
  if (item.kind === "Entry" || item.editable) return "bg-[#33CC7A]/15 text-[#13643A] border-[#33CC7A]/40";
  if (item.source === "os") return "bg-[#1F3954]/10 text-[#1F3954] border-[#1F3954]/25";
  return "bg-amber-50 text-amber-900 border-amber-200";
}

export default function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>((params.get("view") as View) || "month");
  const [today] = useState(() => startOfDay(Date.now()));
  const [cursor, setCursor] = useState(today);
  const [scope, setScope] = useState<Scope>({ kind: "me" });
  const [sources, setSources] = useState({ hub: true, os: true });
  const [open, setOpen] = useState<CalItem | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const directory = useQuery(api.calendar.directory);
  const mine = useQuery(api.profile.me);
  const tier = directory?.me.tier ?? "member";

  // Open in the view this person chose on their profile, unless a link asked for another.
  useEffect(() => {
    const wanted = mine?.prefs.calendarView;
    if (!wanted || params.get("view")) return;
    if (["month", "week", "agenda"].includes(wanted)) setView(wanted as View);
  }, [mine?.prefs.calendarView, params]);

  const range = useMemo(() => {
    if (view === "month") {
      const first = new Date(cursor); first.setDate(1);
      const from = startOfWeek(first.getTime());
      return { from, to: from + 42 * DAY - 1 };
    }
    if (view === "week") { const from = startOfWeek(cursor); return { from, to: from + 7 * DAY - 1 }; }
    if (view === "team") { const from = startOfDay(cursor); return { from, to: from + DAY - 1 }; }
    const from = startOfDay(cursor);
    return { from, to: from + 30 * DAY - 1 };
  }, [view, cursor]);

  const effectiveScope: Scope = view === "team" ? (tier === "member" ? { kind: "me" } : scope.kind === "department" ? scope : { kind: "all" }) : scope;
  const local = useQuery(api.calendar.items, { from: range.from, to: range.to, scope: effectiveScope });
  const fetchRemote = useAction(api.calendar.remote);
  const scopeKey = JSON.stringify(effectiveScope);
  const requestKey = `${range.from}|${range.to}|${scopeKey}`;
  const [remoteState, setRemoteState] = useState<{ key: string; items: CalItem[] | null } | null>(null);
  useEffect(() => {
    let live = true;
    fetchRemote({ from: range.from, to: range.to, scope: JSON.parse(scopeKey) })
      .then((items) => { if (live) setRemoteState({ key: requestKey, items }); })
      .catch(() => { if (live) setRemoteState({ key: requestKey, items: null }); });
    return () => { live = false; };
  }, [fetchRemote, range.from, range.to, scopeKey, requestKey]);
  const remote = remoteState?.key === requestKey ? remoteState.items : undefined;

  const entryParam = params.get("entry");
  const all = useMemo(() => {
    const list = [...(sources.hub ? local ?? [] : []), ...(sources.os ? remote ?? [] : [])] as CalItem[];
    return list.sort((a, b) => a.start - b.start);
  }, [local, remote, sources]);
  const fromLink = entryParam ? all.find((i) => i.id === `entry:${entryParam}`) ?? null : null;
  const shown = open ?? fromLink;
  const closeItem = () => {
    setOpen(null);
    if (entryParam) setParams((p) => { p.delete("entry"); return p; }, { replace: true });
  };

  const byDay = useMemo(() => {
    const map = new Map<number, CalItem[]>();
    for (const i of all) {
      const first = startOfDay(i.start);
      const last = startOfDay(Math.max(i.start, i.end ?? i.start));
      for (let d = first; d <= last && d <= range.to; d += DAY) {
        if (d < range.from) continue;
        map.set(d, [...(map.get(d) ?? []), i]);
      }
    }
    return map;
  }, [all, range]);

  const step = (dir: number) => {
    const d = new Date(cursor);
    if (view === "month") d.setMonth(d.getMonth() + dir);
    else if (view === "week") d.setDate(d.getDate() + 7 * dir);
    else if (view === "team") d.setDate(d.getDate() + dir);
    else d.setDate(d.getDate() + 30 * dir);
    setCursor(startOfDay(d.getTime()));
  };
  const title = view === "month" ? new Date(cursor).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : view === "team" ? new Date(cursor).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : `${fmtDay(range.from)} – ${fmtDay(range.to)}`;
  const loading = local === undefined;
  const overdue = all.filter((i) => i.overdue && !i.done).length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Calendar"
        title={scope.kind === "person" ? `${directory?.people.find((p) => p.email === scope.email)?.name ?? scope.email}'s calendar` : scope.kind === "department" ? `${scope.name}` : scope.kind === "all" ? "Everyone" : "My calendar"}
        description="What you are expected to do and when, from the Knowledge Hub and GatherOS together: signatures, reviews, approvals, acknowledgements, renewals, onboarding, events, tasks and meetings. Add your own entries and choose who can see them."
      />

      <div className="mt-6 flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="icon" className="size-9 rounded-none" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" className="h-9 rounded-none px-3 text-[0.72rem]" onClick={() => setCursor(today)}>Today</Button>
          <Button variant="outline" size="icon" className="size-9 rounded-none" aria-label="Next" onClick={() => step(1)}><ChevronRight className="size-4" /></Button>
          <h2 className="ml-2 font-display text-[1rem] font-semibold text-deep-navy">{title}</h2>
          {overdue > 0 && <span className="ml-2 flex items-center gap-1 bg-red-50 px-2 py-0.5 text-[0.62rem] font-semibold text-red-800"><AlertTriangle className="size-3.5" /> {overdue} overdue</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tier !== "member" && directory && (
            <select
              aria-label="Whose calendar"
              value={scope.kind === "person" ? `p:${scope.email}` : scope.kind === "department" ? `d:${scope.name}` : scope.kind}
              onChange={(e) => {
                const x = e.target.value;
                setScope(x === "me" ? { kind: "me" } : x === "all" ? { kind: "all" } : x.startsWith("p:") ? { kind: "person", email: x.slice(2) } : { kind: "department", name: x.slice(2) });
              }}
              className="h-9 max-w-64 cursor-pointer rounded-none border border-input bg-card px-2 text-[0.72rem]"
            >
              <option value="me">My calendar</option>
              <option value="all">Everyone{tier === "founder" ? " (all departments)" : " (what I can see)"}</option>
              <optgroup label="Departments">{directory.departments.map((d) => <option key={d} value={`d:${d}`}>{d}</option>)}</optgroup>
              <optgroup label="People">{directory.people.filter((p) => p.email !== directory.me.email).map((p) => <option key={p.email} value={`p:${p.email}`}>{p.name}{p.department ? ` · ${p.department}` : ""}</option>)}</optgroup>
            </select>
          )}
          <div className="flex border border-border">
            {(["month", "week", "agenda", ...(tier !== "member" ? ["team"] : [])] as View[]).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={cn("cursor-pointer px-3 py-2 text-[0.7rem] font-semibold capitalize", view === v ? "bg-navy text-paper" : "bg-card text-navy hover:bg-paper")}>{v === "team" ? "Team day" : v}</button>
            ))}
          </div>
          <Button onClick={() => setAdding(cursor + 9 * 3600_000)} className="h-9 cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy"><Plus className="mr-1 size-4" /> Add</Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.64rem] text-muted-foreground">
        <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" className="accent-[#33CC7A]" checked={sources.hub} onChange={(e) => setSources((s) => ({ ...s, hub: e.target.checked }))} /> Knowledge Hub</label>
        <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" className="accent-[#1F3954]" checked={sources.os} onChange={(e) => setSources((s) => ({ ...s, os: e.target.checked }))} /> GatherOS {remote === undefined ? <Loader2 className="size-3 animate-spin" /> : remote === null ? <span className="text-amber-700">(not connected yet)</span> : null}</label>
        <span className="flex items-center gap-1"><span className="size-2.5 bg-[#33CC7A]/40" /> Your entries</span>
        <span className="flex items-center gap-1"><span className="size-2.5 bg-amber-200" /> Hub tasks</span>
        <span className="flex items-center gap-1"><span className="size-2.5 bg-[#1F3954]/30" /> GatherOS</span>
        <span className="flex items-center gap-1"><span className="size-2.5 bg-red-200" /> Overdue or urgent</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="size-5 animate-spin text-navy" /></div>
      ) : view === "month" ? (
        <div className="mt-4 grid grid-cols-[repeat(7,minmax(0,1fr))] border-l border-t border-border bg-card text-[0.6rem] sm:text-[0.66rem]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="min-w-0 truncate border-b border-r border-border bg-paper px-1 py-1.5 text-center font-semibold text-navy sm:px-2 sm:text-left">{d}</div>)}
          {Array.from({ length: 42 }, (_, i) => range.from + i * DAY).map((day) => {
            const list = byDay.get(day) ?? [];
            const inMonth = new Date(day).getMonth() === new Date(cursor).getMonth();
            return (
              <div key={day} className={cn("min-h-20 min-w-0 overflow-hidden border-b border-r border-border p-1 sm:min-h-28 sm:p-1.5", !inMonth && "bg-muted/30", day === today && "ring-2 ring-inset ring-[#33CC7A]")}>
                <button type="button" onClick={() => setAdding(day + 9 * 3600_000)} className={cn("mb-1 cursor-pointer text-[0.66rem] font-semibold hover:text-[#1A8F52]", inMonth ? "text-deep-navy" : "text-muted-foreground")} title="Add on this day">{new Date(day).getDate()}</button>
                <div className="space-y-1">
                  {list.slice(0, 4).map((i) => <Chip key={`${i.id}-${day}`} item={i} onOpen={setOpen} />)}
                  {list.length > 4 && <button type="button" onClick={() => { setCursor(day); setView("agenda"); }} className="cursor-pointer text-[0.6rem] font-semibold text-navy">+{list.length - 4} more</button>}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === "week" ? (
        <div className="mt-4 grid gap-px border border-border bg-border md:grid-cols-[repeat(7,minmax(0,1fr))]">
          {Array.from({ length: 7 }, (_, i) => range.from + i * DAY).map((day) => (
            <div key={day} className={cn("min-h-64 min-w-0 overflow-hidden bg-card p-2", day === today && "bg-[#33CC7A]/5")}>
              <p className="mb-2 text-[0.68rem] font-semibold text-deep-navy">{fmtDay(day)}</p>
              <div className="space-y-1.5">{(byDay.get(day) ?? []).map((i) => <Chip key={`${i.id}-${day}`} item={i} onOpen={setOpen} long />)}</div>
            </div>
          ))}
        </div>
      ) : view === "agenda" ? (
        <div className="mt-4 space-y-4">
          {[...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([day, list]) => (
            <section key={day}>
              <h3 className={cn("border-b border-border pb-1 text-[0.72rem] font-semibold", day === today ? "text-[#1A8F52]" : "text-navy")}>{day === today ? "Today · " : ""}{fmtDay(day)}</h3>
              <ul className="mt-1 divide-y divide-border">{list.map((i) => <Row key={`${i.id}-${day}`} item={i} onOpen={setOpen} />)}</ul>
            </section>
          ))}
          {byDay.size === 0 && <Empty />}
        </div>
      ) : (
        <TeamDay items={all} people={directory?.people ?? []} onOpen={setOpen} />
      )}

      {shown && <ItemDialog item={shown} onClose={closeItem} />}
      {adding !== null && directory && <AddDialog at={adding} departments={directory.departments} people={directory.people} canAssign={tier !== "member"} onClose={() => setAdding(null)} />}
    </AppShell>
  );
}

function Empty() {
  return <div className="border border-dashed border-border px-6 py-12 text-center"><CalendarDays className="mx-auto size-6 text-navy/40" /><p className="mt-2 text-[0.74rem] font-semibold text-deep-navy">Nothing scheduled in this period</p></div>;
}

function Chip({ item, onOpen, long }: { item: CalItem; onOpen: (i: CalItem) => void; long?: boolean }) {
  return (
    <button type="button" onClick={() => onOpen(item)} className={cn("block w-full min-w-0 max-w-full cursor-pointer truncate border px-1 py-0.5 text-left text-[0.56rem] font-medium sm:px-1.5 sm:text-[0.62rem]", tone(item), item.done && "line-through opacity-60")} title={item.title}>
      {item.busy && <Lock className="mr-1 inline size-3" />}{!item.allDay && <span className="mr-1 font-semibold">{fmtTime(item.start)}</span>}{item.title}{long && item.ownerName && <span className="block truncate text-[0.58rem] opacity-70">{item.ownerName}</span>}
    </button>
  );
}

function Row({ item, onOpen }: { item: CalItem; onOpen: (i: CalItem) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onOpen(item)} className="flex w-full cursor-pointer items-start gap-3 px-1 py-2 text-left hover:bg-paper">
        <span className={cn("mt-0.5 shrink-0 border px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.06em]", tone(item))}>{item.kind}</span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[0.76rem] font-semibold text-deep-navy", item.done && "line-through opacity-60")}>{item.title}</span>
          <span className="block text-[0.64rem] text-muted-foreground">{item.allDay ? "All day" : fmtTime(item.start)}{item.ownerName ? ` · ${item.ownerName}` : ""}{item.department ? ` · ${item.department}` : ""} · {item.source === "os" ? "GatherOS" : "Hub"}{item.overdue ? " · overdue" : ""}</span>
        </span>
      </button>
    </li>
  );
}

/** Everyone's day at a glance: one column per person, plus department items with no one named. */
function TeamDay({ items, people, onOpen }: { items: CalItem[]; people: { email: string; name: string; department: string }[]; onOpen: (i: CalItem) => void }) {
  const groups = new Map<string, { label: string; sub: string; items: CalItem[] }>();
  for (const i of items) {
    const who = [i.ownerEmail, ...i.assignees].filter((e): e is string => Boolean(e)).map((e) => e.toLowerCase());
    const keys = who.length ? who : [`dept:${i.department ?? "General"}`];
    for (const k of keys) {
      const person = people.find((p) => p.email === k);
      const g = groups.get(k) ?? { label: k.startsWith("dept:") ? k.slice(5) : person?.name ?? i.ownerName ?? k, sub: k.startsWith("dept:") ? "Department" : person?.department ?? "", items: [] };
      g.items.push(i);
      groups.set(k, g);
    }
  }
  if (!groups.size) return <div className="mt-4"><Empty /></div>;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {[...groups.entries()].sort((a, b) => b[1].items.length - a[1].items.length).map(([k, g]) => (
        <section key={k} className="min-w-0 border border-border bg-card">
          <header className="flex items-center gap-2 border-b border-border bg-paper px-3 py-2">
            <Users className="size-3.5 text-navy" />
            <div className="min-w-0"><p className="truncate text-[0.74rem] font-semibold text-deep-navy">{g.label}</p><p className="truncate text-[0.6rem] text-muted-foreground">{g.sub} · {g.items.length} {g.items.length === 1 ? "item" : "items"}</p></div>
          </header>
          <div className="space-y-1 p-2">{g.items.map((i) => <Chip key={i.id} item={i} onOpen={onOpen} />)}</div>
        </section>
      ))}
    </div>
  );
}

function ItemDialog({ item, onClose }: { item: CalItem; onClose: () => void }) {
  const update = useMutation(api.calendar.update);
  const remove = useMutation(api.calendar.remove);
  const entryId = item.id.startsWith("entry:") ? (item.id.slice(6) as Id<"calendarEntries">) : null;
  const external = /^https?:\/\//.test(item.href);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-none">
        <span className={cn("w-fit border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.08em]", tone(item))}>{item.kind} · {item.source === "os" ? "GatherOS" : "Knowledge Hub"}</span>
        <DialogTitle className="font-display text-[1.05rem] text-deep-navy">{item.title}</DialogTitle>
        <DialogDescription className="text-[0.74rem]">
          {new Date(item.start).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{item.allDay ? "" : ` · ${fmtTime(item.start)}${item.end ? `–${fmtTime(item.end)}` : ""}`}{item.overdue ? " · overdue" : ""}
        </DialogDescription>
        {!item.busy && (
          <dl className="grid grid-cols-[7rem_1fr] gap-y-1 text-[0.72rem]">
            {item.ownerName && <><dt className="text-muted-foreground">Who</dt><dd>{item.ownerName}</dd></>}
            {item.assignees.length > 0 && <><dt className="text-muted-foreground">Assigned to</dt><dd>{item.assignees.join(", ")}</dd></>}
            {item.department && <><dt className="text-muted-foreground">Department</dt><dd>{item.department}</dd></>}
            <dt className="text-muted-foreground">Visible to</dt><dd>{AUDIENCE_LABEL[item.audience]}</dd>
            {item.detail && <><dt className="text-muted-foreground">Details</dt><dd className="whitespace-pre-wrap">{item.detail}</dd></>}
          </dl>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {item.href && !entryId && (external ? (
            <Button asChild className="rounded-none bg-navy text-paper"><a href={item.href} target="_blank" rel="noreferrer">Open in {item.source === "os" ? "GatherOS" : "the Hub"} <ExternalLink className="ml-1 size-3.5" /></a></Button>
          ) : (
            <Button asChild className="rounded-none bg-navy text-paper"><Link to={item.href}>Open</Link></Button>
          ))}
          {entryId && item.editable && (
            <>
              <Button variant="outline" className="rounded-none" onClick={() => update({ id: entryId, done: !item.done }).then(onClose)}><CheckCircle2 className="mr-1 size-4" /> {item.done ? "Mark not done" : "Mark done"}</Button>
              <Button variant="outline" className="rounded-none text-red-700" onClick={() => remove({ id: entryId }).then(() => { toast.success("Removed"); onClose(); })}><Trash2 className="mr-1 size-4" /> Remove</Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddDialog({ at, departments, people, canAssign, onClose }: { at: number; departments: string[]; people: { email: string; name: string }[]; canAssign: boolean; onClose: () => void }) {
  const create = useMutation(api.calendar.create);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(toLocalInput(at));
  const [end, setEnd] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [audience, setAudience] = useState<Audience>("department");
  const [department, setDepartment] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [kind, setKind] = useState("Meeting");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const s = new Date(start).getTime();
      await create({ title, notes: notes || undefined, start: allDay ? startOfDay(s) : s, end: end ? new Date(end).getTime() : undefined, allDay, audience, department: department || undefined, assigneeEmails: assignees, kind });
      toast.success("Added to the calendar");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Couldn't add it");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-none">
        <DialogTitle className="font-display text-[1.05rem] text-deep-navy">Add to the calendar</DialogTitle>
        <DialogDescription className="text-[0.72rem]">A meeting, deadline or reminder. Choose who can see it.</DialogDescription>
        <div className="grid gap-3">
          <div className="grid grid-cols-[1fr_9rem] gap-2">
            <div className="space-y-1"><Label className="text-[0.64rem]">Title</Label><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 rounded-none" /></div>
            <div className="space-y-1"><Label className="text-[0.64rem]">Type</Label>
              <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 w-full rounded-none border border-input bg-card px-2 text-[0.74rem]">{["Meeting", "Deadline", "Task", "Reminder", "Event", "Travel", "Leave"].map((k) => <option key={k}>{k}</option>)}</select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1"><Label className="text-[0.64rem]">Starts</Label><Input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="h-9 rounded-none" /></div>
            <div className="space-y-1"><Label className="text-[0.64rem]">Ends (optional)</Label><Input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className="h-9 rounded-none" /></div>
          </div>
          <label className="flex items-center gap-2 text-[0.72rem]"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day</label>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1"><Label className="text-[0.64rem]">Who can see it</Label>
              <select value={audience} onChange={(e) => setAudience(e.target.value as Audience)} className="h-9 w-full rounded-none border border-input bg-card px-2 text-[0.74rem]">{(Object.keys(AUDIENCE_LABEL) as Audience[]).map((a) => <option key={a} value={a}>{AUDIENCE_LABEL[a]}</option>)}</select>
            </div>
            <div className="space-y-1"><Label className="text-[0.64rem]">Department</Label>
              <select value={department} onChange={(e) => setDepartment(e.target.value)} className="h-9 w-full rounded-none border border-input bg-card px-2 text-[0.74rem]"><option value="">My department</option>{departments.map((d) => <option key={d}>{d}</option>)}</select>
            </div>
          </div>
          {canAssign && people.length > 0 && (
            <div className="space-y-1"><Label className="text-[0.64rem]">Assign to (it appears on their calendars)</Label>
              <select multiple value={assignees} onChange={(e) => setAssignees([...e.target.selectedOptions].map((o) => o.value))} className="h-24 w-full rounded-none border border-input bg-card px-2 text-[0.72rem]">{people.map((p) => <option key={p.email} value={p.email}>{p.name}</option>)}</select>
            </div>
          )}
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="min-h-16 rounded-none text-[0.74rem]" />
          <Button disabled={busy || !title.trim()} onClick={save} className="cursor-pointer rounded-none bg-navy text-paper">{busy ? <Loader2 className="size-4 animate-spin" /> : "Add"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
