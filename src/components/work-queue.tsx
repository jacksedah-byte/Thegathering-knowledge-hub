/** "My actions": everything waiting for this person, plus favourites and recently viewed. */
import { Children, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AlertTriangle, CalendarClock, CheckCheck, CheckCircle2, ClipboardCheck, FileSignature, Inbox, Receipt, ShieldAlert, Star, History, Archive, UserSearch } from "lucide-react";

function Section({ icon: Icon, title, count, children, tone = "navy" }: { icon: typeof Inbox; title: string; count: number; children: React.ReactNode; tone?: "navy" | "red" | "green" }) {
  if (!count) return null;
  const items = Children.toArray(children);
  const toneClass = tone === "red" ? "bg-destructive text-white" : tone === "green" ? "bg-green text-navy" : "bg-navy text-paper";
  return (
    <section className="group/queue relative flex flex-col overflow-hidden border border-border bg-card">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] w-0 bg-green transition-all duration-500 ease-out group-hover/queue:w-full" />
      <header className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Icon className="size-3.5 text-navy dark:text-green" aria-hidden="true" />
        <h3 className="truncate font-display text-[0.68rem] font-bold uppercase tracking-[0.06em] text-deep-navy">{title}</h3>
        <span className={`ml-auto shrink-0 px-1.5 py-0.5 font-display text-[0.58rem] font-bold ${toneClass}`}>{count}</span>
      </header>
      <ul className="flex-1 divide-y divide-border">{items.slice(0, 2)}</ul>
      {items.length > 2 && (
        <Link to="/workspace" className="border-t border-border px-3 py-1.5 text-[0.58rem] font-semibold text-navy hover:bg-paper dark:text-green dark:hover:bg-muted/40">
          +{items.length - 2} more in your workspace
        </Link>
      )}
    </section>
  );
}

function Row({ to, href, title, meta, badge }: { to?: string; href?: string; title: string; meta?: string; badge?: React.ReactNode }) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.7rem] font-semibold text-navy group-hover:underline">{title}</span>
        {meta && <span className="block truncate text-[0.6rem] text-muted-foreground">{meta}</span>}
      </span>
      {badge}
      <span className="row-button ml-1 shrink-0 border border-navy/60 px-1.5 py-0.5 font-display text-[0.55rem] font-semibold text-navy group-hover:bg-navy group-hover:text-paper">Open</span>
    </>
  );
  const cls = "group flex items-center gap-2 px-3 py-2 transition-colors duration-200 hover:bg-paper dark:hover:bg-muted/40";
  return <li>{to ? <Link to={to} className={cls}>{inner}</Link> : <a href={href} className={cls}>{inner}</a>}</li>;
}

function BulkApprove({ items, onClose }: { items: { id: Id<"documents">; ref: string; title: string }[]; onClose: () => void }) {
  const bulk = useMutation(api.work.bulkApprove);
  const [selected, setSelected] = useState<Set<string>>(new Set(items.map((i) => i.id)));
  const [note, setNote] = useState("Reviewed and approved for use.");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col gap-0 border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Bulk approval</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Approve {selected.size} records</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">Each record is approved with the same decision note, logged in its history, and its Word file is refreshed. Untick anything you haven't reviewed.</DialogDescription>
        </div>
        <div className="flex items-center justify-between border-b border-border px-6 py-2 text-[0.68rem]">
          <button className="cursor-pointer font-semibold text-navy underline" onClick={() => setSelected(new Set(items.map((i) => i.id)))}>Select all</button>
          <button className="cursor-pointer font-semibold text-navy underline" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {items.map((i) => (
            <li key={i.id}>
              <label className="flex cursor-pointer items-center gap-3 px-6 py-2 text-[0.74rem] hover:bg-paper">
                <input type="checkbox" className="size-4 accent-[#1F3954]" checked={selected.has(i.id)} onChange={(e) => setSelected((s) => { const n = new Set(s); if (e.target.checked) n.add(i.id); else n.delete(i.id); return n; })} />
                <span className="w-24 shrink-0 font-mono text-[0.66rem] text-muted-foreground">{i.ref}</span>
                <span className="truncate font-semibold text-navy">{i.title}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="space-y-3 border-t border-border px-6 py-4">
          <label className="eyebrow block text-navy/60" htmlFor="bulk-note">Decision note</label>
          <Textarea id="bulk-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-none" />
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button
              disabled={busy || !selected.size || !note.trim()}
              className="cursor-pointer rounded-none bg-green font-display text-[0.72rem] font-semibold text-navy hover:bg-green/90"
              onClick={async () => {
                setBusy(true);
                try {
                  const r = await bulk({ documentIds: [...selected] as Id<"documents">[], comments: note });
                  toast.success(`${r.approved} records approved.`);
                  onClose();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Approval failed.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <CheckCheck className="mr-2 size-4" /> Approve {selected.size}
            </Button>
            <Button variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MyActions() {
  const a = useQuery(api.work.myActions);
  const [bulk, setBulk] = useState(false);
  if (a === undefined) return <div className="mt-8 h-28 animate-pulse bg-muted/40" />;
  if (!a) return null;
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return (
    <section className="mt-8" aria-labelledby="my-actions">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-green-dark">Your work queue</p>
          <h2 id="my-actions" className="mt-1 font-display text-lg font-bold text-deep-navy">
            {a.total ? `${a.total} things need you` : "You're all caught up"}
          </h2>
        </div>
        {a.approvals.length > 1 && (
          <Button onClick={() => setBulk(true)} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
            <CheckCheck className="mr-2 size-4" /> Review and approve in bulk ({a.approvals.length})
          </Button>
        )}
      </div>
      {a.total === 0 ? (
        <div className="mt-4 flex items-center gap-3 border border-dashed border-border bg-card px-5 py-4 text-[0.72rem] text-muted-foreground">
          <CheckCircle2 className="size-4 text-green-dark" /> Nothing is waiting for you: no approvals, signatures, acknowledgements or reviews.
        </div>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Section icon={ClipboardCheck} title="Waiting for your approval" count={a.approvals.length}>
            {a.approvals.slice(0, 8).map((d) => <Row key={d.id} to={`/documents/${d.id}`} title={d.title} meta={`${d.ref} · v${d.version} · ${d.status.replace(/_/g, " ")}`} />)}
          </Section>
          <Section icon={FileSignature} title="Waiting for your signature" count={a.signatures.length} tone="green">
            {a.signatures.map((s) => <Row key={s.token} to={`/sign/${s.token}`} title={s.title} meta={`${s.ref} · sent ${new Date(s.sentAt).toLocaleDateString("en-GB")}`} />)}
          </Section>
          <Section icon={Inbox} title="Read and acknowledge" count={a.acknowledgements.length}>
            {a.acknowledgements.slice(0, 8).map((d) => <Row key={d.id} to={`/documents/${d.id}`} title={d.title} meta={`${d.ref} · v${d.version}`} />)}
          </Section>
          <Section icon={CalendarClock} title="Reviews due within 30 days" count={a.reviews.length}>
            {a.reviews.slice(0, 8).map((d) => <Row key={d.id} to={`/documents/${d.id}`} title={d.title} meta={`${d.ref} · review ${fmt(d.reviewDate)}`} badge={d.overdue ? <span className="bg-destructive px-1.5 py-0.5 text-[0.58rem] font-bold text-white">Overdue</span> : null} />)}
          </Section>
          <Section icon={ShieldAlert} title="Critical risks (score 15+)" count={a.risks.length} tone="red">
            {a.risks.map((r) => <Row key={r.id} to="/registers?tab=risks" title={`${r.ref} ${r.risk}`} meta={`Score ${r.score} · ${r.owner}`} />)}
          </Section>
          <Section icon={AlertTriangle} title="Licences, insurance and renewals" count={a.renewals.length}>
            {a.renewals.map((r) => <Row key={r.id} to="/registers?tab=renewals" title={r.item} meta={`${r.status}${r.dueDate ? ` · due ${fmt(r.dueDate)}` : " · set a due date"}${r.amount ? ` · ${r.amount}` : ""}`} />)}
          </Section>
          <Section icon={Receipt} title="Expense claims to process" count={a.claims.length}>
            {a.claims.map((c) => <Row key={c.id} to="/registers?tab=expenseClaims" title={c.claimant} meta={`KES ${c.amount.toLocaleString()} · ${c.status}`} />)}
          </Section>
          <Section icon={UserSearch} title="Personal data requests" count={a.dataRequests.length} tone="red">
            {a.dataRequests.map((d) => <Row key={d.id} to="/registers?tab=dataRequests" title={`${d.requester}: ${d.type}`} meta={d.dueDate ? `Due ${fmt(d.dueDate)}` : ""} />)}
          </Section>
          <Section icon={Archive} title="Records due for retention review" count={a.retention.length}>
            {a.retention.map((d) => <Row key={d.id} to={`/documents/${d.id}`} title={d.title} meta={`${d.ref} · ${d.retentionYears}-year retention ends ${fmt(d.due)}`} />)}
          </Section>
        </div>
      )}
      {bulk && <BulkApprove items={a.approvals} onClose={() => setBulk(false)} />}
    </section>
  );
}

export function Shelves() {
  const s = useQuery(api.personal.shelves);
  if (!s || (!s.favourites.length && !s.recent.length)) return null;
  return (
    <section className="mt-8 grid gap-4 lg:grid-cols-2">
      {[["Favourites", Star, s.favourites, "Star a document to keep it here."], ["Recently viewed", History, s.recent, ""]].map(([title, Icon, items, empty]) => {
        const I = Icon as typeof Star;
        const list = items as typeof s.recent;
        return (
          <div key={title as string} className="border border-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-4 py-3">
              <I className="size-4 text-navy" aria-hidden="true" />
              <h3 className="font-display text-[0.78rem] font-bold text-deep-navy">{title as string}</h3>
            </header>
            {list.length ? (
              <>
                <ul className="divide-y divide-border">
                  {list.slice(0, 4).map((d) => <Row key={d.id} to={`/documents/${d.id}`} title={d.title} meta={d.ref} />)}
                </ul>
                {list.length > 4 && (
                  <p className="border-t border-border px-3 py-1.5 text-[0.58rem] text-muted-foreground">
                    +{list.length - 4} more in the library
                  </p>
                )}
              </>
            ) : (
              <p className="px-4 py-4 text-[0.72rem] text-muted-foreground">{empty as string}</p>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** Signatures as they come back, newest first. Shown to people who can see signature requests. */
export function SignedReturned() {
  const rows = useQuery(api.signatures.returned, { limit: 6 });
  const counts = useQuery(api.signatures.counts);
  if (!rows || (rows.length === 0 && !counts?.pending)) return null;
  const when = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="mt-8" aria-labelledby="signed-returned">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-green-dark">Signatures</p>
          <h2 id="signed-returned" className="mt-1 font-display text-lg font-bold text-deep-navy">Signed and returned</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[0.7rem] text-muted-foreground">
          {counts && <span>{counts.completed} fully signed · {counts.pending} still waiting</span>}
          <Link to="/signatures" className="font-display font-semibold text-navy underline underline-offset-4">All signatures</Link>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="mt-4 border border-dashed border-border bg-card px-5 py-6 text-[0.78rem] text-muted-foreground">
          Nothing has come back yet. When someone signs, it appears here straight away.
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border border border-border border-t-[3px] border-t-green bg-card">
          {rows.map((r) => (
            <li key={r.key} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-display text-[0.8rem] font-semibold text-deep-navy">{r.documentTitle}</p>
                <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                  {r.outcome === "signed" ? "Signed" : "Declined"} by <span className="font-semibold text-navy">{r.signerName}</span> · {when(r.at)} · {r.documentRef} v{r.version}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className={r.requestStatus === "completed" ? "border border-[#1A8F52]/40 bg-[#33CC7A]/10 px-2 py-0.5 text-[0.6rem] font-semibold text-[#136B3C]" : r.outcome === "declined" ? "border border-destructive/30 bg-destructive/5 px-2 py-0.5 text-[0.6rem] font-semibold text-destructive" : "border border-amber-300 bg-amber-50 px-2 py-0.5 text-[0.6rem] font-semibold text-amber-800"}>
                  {r.requestStatus === "completed" ? "Everyone has signed" : r.outcome === "declined" ? "Declined" : `${r.signed} of ${r.total} signed`}
                </span>
                <Button asChild size="sm" variant="outline" className="h-8 cursor-pointer rounded-none border-navy text-[0.66rem] font-semibold text-navy hover:bg-navy hover:text-paper">
                  <Link to={`/signatures/${r.requestId}`}>{r.requestStatus === "completed" ? "View signed copy" : "View"}</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
