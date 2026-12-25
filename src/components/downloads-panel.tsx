import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { Check, Download, Lock, ShieldCheck, X } from "lucide-react";

const DURATIONS: { label: string; days: number | null }[] = [
  { label: "1 day", days: 1 },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
  { label: "No end date", days: null },
];

const errorText = (e: unknown) => (e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "That didn't work.");

/** Super Administrator: who may download, print and export, and the requests waiting for an answer. */
export function DownloadsPanel() {
  const data = useQuery(api.downloads.overview);
  const decide = useMutation(api.downloads.decide);
  const grant = useMutation(api.downloads.grant);
  const revoke = useMutation(api.downloads.revoke);
  const [choice, setChoice] = useState<Record<string, { scope: "document" | "all"; days: number | null }>>({});
  const [person, setPerson] = useState("");
  const [scope, setScope] = useState<"all" | "document">("all");
  const [docSearch, setDocSearch] = useState("");
  const [doc, setDoc] = useState<{ id: Id<"documents">; ref: string; title: string } | null>(null);
  const [days, setDays] = useState<number | null>(7);
  const docs = useQuery(api.downloads.documentChoices, scope === "document" && !doc ? { search: docSearch } : "skip");

  if (data === undefined) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (data === null) return <p className="text-sm text-muted-foreground">Only the Super Administrator manages downloads.</p>;

  const run = async (p: Promise<unknown>, ok: string) => { try { await p; toast.success(ok); } catch (e) { toast.error(errorText(e)); } };

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-3 border-l-[3px] border-green bg-card px-4 py-3 text-[0.74rem] leading-6 text-navy">
        <Lock className="mt-1 size-4 shrink-0" />
        <p>
          Everyone can read what their role allows, but <b>downloading, printing, Save as PDF and exports are off</b> for everyone except you.
          Give access here, for one document or all, for a set time or until you take it away. People can also ask with <b>Request download</b>, and their requests appear below.
          Shared links are read-only unless you switch downloads on for that link.
        </p>
      </div>

      <section>
        <h3 className="font-display text-[0.8rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Waiting for you ({data.pending.length})</h3>
        {data.pending.length === 0 ? (
          <p className="mt-2 text-[0.74rem] text-muted-foreground">No download requests waiting.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border border border-border bg-card">
            {data.pending.map((r) => {
              const c = choice[r.id] ?? { scope: r.documentId ? "document" : "all", days: 7 };
              const set = (patch: Partial<typeof c>) => setChoice((s) => ({ ...s, [r.id]: { ...c, ...patch } }));
              return (
                <li key={r.id} className="space-y-3 px-4 py-3.5">
                  <div>
                    <p className="text-[0.8rem] font-semibold text-deep-navy">{r.name} <span className="font-normal text-muted-foreground">· {r.email} · {formatDateTime(r.createdAt)}</span></p>
                    <p className="text-[0.72rem] text-navy">{r.ref ? <><span className="font-mono">{r.ref}</span> {r.title}</> : "All documents"}</p>
                    <p className="mt-1 border-l-2 border-border pl-2 text-[0.72rem] italic text-muted-foreground">“{r.reason}”</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {r.documentId && (
                      <select value={c.scope} onChange={(e) => set({ scope: e.target.value as "document" | "all" })} className="h-8 border border-border bg-paper px-2 text-[0.7rem]" aria-label="What they may download">
                        <option value="document">This document only</option>
                        <option value="all">All documents</option>
                      </select>
                    )}
                    <select value={c.days ?? ""} onChange={(e) => set({ days: e.target.value ? Number(e.target.value) : null })} className="h-8 border border-border bg-paper px-2 text-[0.7rem]" aria-label="For how long">
                      {DURATIONS.map((d) => <option key={d.label} value={d.days ?? ""}>{d.label}</option>)}
                    </select>
                    <Button size="sm" className="h-8 cursor-pointer rounded-none bg-navy text-[0.68rem] text-paper hover:bg-deep-navy" onClick={() => void run(decide({ requestId: r.id, approve: true, scope: c.scope, days: c.days }), `${r.name} can download now.`)}>
                      <Check className="mr-1 size-3.5" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 cursor-pointer rounded-none text-[0.68rem]" onClick={() => void run(decide({ requestId: r.id, approve: false }), "Request declined.")}>
                      <X className="mr-1 size-3.5" /> Decline
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-display text-[0.8rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Give download access</h3>
        <div className="mt-3 grid gap-3 border border-border bg-card p-4 lg:grid-cols-[1.2fr_1fr_1.4fr_0.8fr_auto] lg:items-end">
          <label className="space-y-1">
            <span className="eyebrow block text-navy/60">Person</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)} className="h-9 w-full border border-border bg-paper px-2 text-[0.74rem]">
              <option value="">Choose someone…</option>
              {data.people.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.email}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="eyebrow block text-navy/60">What</span>
            <select value={scope} onChange={(e) => { setScope(e.target.value as "all" | "document"); setDoc(null); }} className="h-9 w-full border border-border bg-paper px-2 text-[0.74rem]">
              <option value="all">All documents they can open</option>
              <option value="document">One document</option>
            </select>
          </label>
          <div className="relative space-y-1">
            <span className="eyebrow block text-navy/60">Document</span>
            {scope === "all" ? (
              <p className="flex h-9 items-center text-[0.7rem] text-muted-foreground">Includes printing and register exports</p>
            ) : doc ? (
              <button type="button" onClick={() => setDoc(null)} className="flex h-9 w-full items-center justify-between border border-navy bg-paper px-2 text-left text-[0.72rem] text-navy">
                <span className="truncate"><span className="font-mono">{doc.ref}</span> {doc.title}</span> <X className="size-3.5 shrink-0" />
              </button>
            ) : (
              <>
                <Input value={docSearch} onChange={(e) => setDocSearch(e.target.value)} placeholder="Search by reference or title" className="h-9 rounded-none bg-paper text-[0.74rem]" />
                {docs && docs.length > 0 && (
                  <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto border border-border bg-card shadow-lg">
                    {docs.map((d) => (
                      <li key={d.id}><button type="button" onClick={() => setDoc(d)} className="block w-full px-3 py-2 text-left text-[0.7rem] text-navy hover:bg-paper"><span className="font-mono">{d.ref}</span> {d.title}</button></li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <label className="space-y-1">
            <span className="eyebrow block text-navy/60">For</span>
            <select value={days ?? ""} onChange={(e) => setDays(e.target.value ? Number(e.target.value) : null)} className="h-9 w-full border border-border bg-paper px-2 text-[0.74rem]">
              {DURATIONS.map((d) => <option key={d.label} value={d.days ?? ""}>{d.label}</option>)}
            </select>
          </label>
          <Button
            disabled={!person || (scope === "document" && !doc)}
            className="h-9 cursor-pointer rounded-none bg-navy text-[0.7rem] text-paper hover:bg-deep-navy"
            onClick={() => void run(grant({ userId: person as Id<"users">, documentId: scope === "document" ? doc?.id : undefined, days }), "Access given. They've been notified.").then(() => { setPerson(""); setDoc(null); setDocSearch(""); })}
          >
            <ShieldCheck className="mr-1.5 size-3.5" /> Give access
          </Button>
        </div>
      </section>

      <section>
        <h3 className="font-display text-[0.8rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Who can download now ({data.grants.length})</h3>
        <p className="mt-1 text-[0.7rem] text-muted-foreground">You always can. Anyone not listed here can read but not download, print or export.</p>
        {data.grants.length > 0 && (
          <ul className="mt-3 divide-y divide-border border border-border bg-card">
            {data.grants.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <Download className="size-4 text-navy/60" />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.76rem] font-semibold text-deep-navy">{g.name} <span className="font-normal text-muted-foreground">· {g.email}</span></p>
                  <p className="text-[0.66rem] text-muted-foreground">{g.ref ? <span className="font-mono">{g.ref}</span> : "All documents"} · given by {g.grantedBy} on {formatDate(g.grantedAt)}{g.note ? ` · “${g.note}”` : ""}</p>
                </div>
                <span className={cn("px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em]", g.expiresAt ? "bg-amber-100 text-amber-800" : "bg-navy/10 text-navy")}>{g.expiresAt ? `Until ${formatDate(g.expiresAt)}` : "No end date"}</span>
                <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2 text-[0.64rem]" onClick={() => void run(revoke({ grantId: g.id }), "Access taken away.")}>Take away</Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.recent.length > 0 && (
        <section>
          <h3 className="font-display text-[0.8rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Recently answered</h3>
          <ul className="mt-3 divide-y divide-border border border-border bg-card">
            {data.recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-2 text-[0.7rem]">
                <span className={cn("px-1.5 py-0.5 text-[0.56rem] font-bold uppercase", r.status === "approved" ? "bg-[#33CC7A]/15 text-[#1A8F52]" : "bg-red-50 text-red-800")}>{r.status}</span>
                <span className="font-semibold text-navy">{r.name}</span>
                <span className="text-muted-foreground">{r.ref ?? "All documents"} · {r.decidedBy} · {r.decidedAt ? formatDateTime(r.decidedAt) : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
