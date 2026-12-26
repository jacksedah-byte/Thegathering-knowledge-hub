import { useMemo, useState } from "react";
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
import { formatDate, formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { BookOpen, CheckCircle2, ChevronDown, FilePenLine, FolderOpen, Forward, Loader2, Mail, PenLine, Send, UserCheck, XCircle } from "lucide-react";
import { PackDetailsDialog, PackReviewDialog, type PackReviewTarget } from "./pack-review";

type Item = { id: Id<"documents">; ref: string; title: string; description: string; action: "sign" | "read"; state: string; approved: boolean };

const STATE_LABEL: Record<string, string> = { signed: "Signed", awaiting: "Awaiting signature", sent: "Sent", new: "Not sent yet" };

/** People who have signed the NDA, each with a pack of the documents their role needs next. */
export function StartersPanel({ search }: { search: string }) {
  const data = useQuery(api.starters.queue);
  const term = search.trim().toLowerCase();
  if (data === undefined) return <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-navy" /></div>;
  if (data === null) return <p className="mt-8 text-[0.74rem] text-muted-foreground">Your role can't send documents to new starters.</p>;
  const people = data.people.filter((p) => !term || p.name.toLowerCase().includes(term) || p.email.includes(term) || p.roleLabel.toLowerCase().includes(term));
  return (
    <div className="mt-6 space-y-3">
      <p className="max-w-3xl text-[0.74rem] leading-relaxed text-muted-foreground">
        Everyone who has signed the NDA appears here with a pack of what their role needs next: the remaining agreements to sign, then onboarding and role documents to read.
        The role comes from <b>Signing as</b> when the NDA was sent; you can change it. Untick anything you don't want to send, then send it all in one email.
      </p>
      {people.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-12 text-center">
          <UserCheck className="mx-auto size-6 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">No one has signed the NDA yet</p>
          <p className="mt-1 text-[0.72rem] text-muted-foreground">Send the NDA (TGC-PACK-005) for signature from the library. People appear here as soon as they sign.</p>
        </div>
      ) : (
        people.map((p) => <StarterCard key={p.email} person={p} roles={data.roles} />)
      )}
    </div>
  );
}

function StarterCard({ person, roles }: { person: { name: string; email: string; capacity: string; roleKey: string; roleLabel: string; signedAt: number; items: Item[]; lastSentAt: number | null; lastSentBy: string | null }; roles: { key: string; label: string; group: string }[] }) {
  const [open, setOpen] = useState(!person.lastSentAt);
  const [roleKey, setRoleKey] = useState(person.roleKey);
  const changed = roleKey !== person.roleKey;
  const other = useQuery(api.starters.itemsForRole, changed ? { roleKey, email: person.email } : "skip");
  const items: Item[] = useMemo(() => (changed ? (other ?? []) : person.items), [changed, other, person.items]);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const send = useMutation(api.starters.send);
  const drafts = useQuery(api.packReview.drafts, open ? { email: person.email } : "skip");
  const edited = useMemo(() => new Set(drafts ?? []), [drafts]);
  const [review, setReview] = useState<PackReviewTarget | null>(null);
  const [details, setDetails] = useState(false);

  const chosen = items.filter((i) => !skipped.has(i.ref) && i.state !== "signed" && i.state !== "awaiting");
  const toSign = items.filter((i) => i.action === "sign");
  const toRead = items.filter((i) => i.action === "read");
  const done = items.filter((i) => i.state === "signed").length;

  async function go() {
    setBusy(true);
    try {
      const r = await send({ name: person.name, email: person.email, roleKey, documentIds: chosen.map((i) => i.id), message: message.trim() || undefined, days });
      toast.success(`Sent to ${person.name}: ${r.toSign} to sign, ${r.toRead} to read`);
      setSkipped(new Set());
      setMessage("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Couldn't send the pack.");
    } finally {
      setBusy(false);
    }
  }

  const row = (i: Item) => {
    const locked = i.state === "signed" || i.state === "awaiting";
    const on = !locked && !skipped.has(i.ref);
    return (
      <li key={i.ref} className="flex items-start gap-3 px-3 py-2.5">
        <input
          type="checkbox"
          className="mt-0.5 size-4 cursor-pointer accent-[#1F3954]"
          checked={on}
          disabled={locked}
          aria-label={`Include ${i.title}`}
          onChange={(e) => setSkipped((s) => { const n = new Set(s); if (e.target.checked) n.delete(i.ref); else n.add(i.ref); return n; })}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[0.76rem] font-semibold text-deep-navy">{i.title}</p>
          <p className="font-mono text-[0.58rem] text-muted-foreground">{i.ref}{!i.approved && " · still waiting for approval"}</p>
        </div>
        {edited.has(String(i.id)) && i.state === "new" && <span className="shrink-0 bg-[#F2C46D]/25 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-[#8E6A2E]">Edited</span>}
        <button type="button" onClick={() => setReview({ email: person.email, name: person.name, roleKey, documentId: i.id })} className="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-navy px-2 py-0.5 text-[0.6rem] font-semibold text-navy hover:bg-navy hover:text-paper" aria-label={`Review and edit ${i.title} for ${person.name}`}>
          <FilePenLine className="size-3" /> {i.state === "signed" ? "View" : "Review"}
        </button>
        <span className={cn("shrink-0 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em]", i.state === "signed" ? "bg-[#33CC7A]/15 text-[#1A8F52]" : i.state === "awaiting" ? "bg-amber-100 text-amber-800" : i.state === "sent" ? "bg-navy/10 text-navy" : "bg-muted text-muted-foreground")}>
          {STATE_LABEL[i.state] ?? i.state}
        </span>
      </li>
    );
  };

  return (
    <section className="border border-border bg-card">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left hover:bg-paper" aria-expanded={open}>
        <FolderOpen className="size-5 shrink-0 text-navy" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[0.86rem] font-semibold text-deep-navy">{person.name} <span className="font-normal text-muted-foreground">· {person.email}</span></p>
          <p className="text-[0.66rem] text-muted-foreground">
            {person.roleLabel} · NDA signed {formatDate(person.signedAt)} · {toSign.length} to sign, {toRead.length} to read{done ? ` · ${done} signed` : ""}
            {person.lastSentAt ? ` · pack sent ${formatDate(person.lastSentAt)} by ${person.lastSentBy}` : ""}
          </p>
        </div>
        <span className={cn("shrink-0 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em]", person.lastSentAt ? "bg-[#33CC7A]/15 text-[#1A8F52]" : "bg-amber-100 text-amber-800")}>{person.lastSentAt ? "Pack sent" : "Ready to send"}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-navy transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1">
              <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-navy/70">Role (from Signing as{person.capacity ? `: “${person.capacity}”` : ""})</span>
              <select value={roleKey} onChange={(e) => { setRoleKey(e.target.value); setSkipped(new Set()); }} className="h-9 min-w-64 cursor-pointer rounded-none border border-input bg-paper px-2 text-[0.74rem]">
                {[...new Set(roles.map((r) => r.group))].map((g) => (
                  <optgroup key={g} label={g}>{roles.filter((r) => r.group === g).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</optgroup>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-navy/70">Reading links last</span>
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 cursor-pointer rounded-none border border-input bg-paper px-2 text-[0.74rem]">
                {[14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </label>
          </div>
          {changed && other === undefined ? (
            <div className="flex justify-center py-8"><Loader2 className="size-4 animate-spin text-navy" /></div>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[#1A8F52]"><PenLine className="size-3.5" /> To sign ({toSign.length})</p>
                <ul className="mt-2 divide-y divide-border border border-border bg-paper/60">{toSign.length ? toSign.map(row) : <li className="px-3 py-3 text-[0.7rem] text-muted-foreground">Nothing else to sign for this role.</li>}</ul>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-navy"><BookOpen className="size-3.5" /> To read ({toRead.length})</p>
                <ul className="mt-2 max-h-96 divide-y divide-border overflow-y-auto border border-border bg-paper/60">{toRead.length ? toRead.map(row) : <li className="px-3 py-3 text-[0.7rem] text-muted-foreground">Nothing to read for this role.</li>}</ul>
              </div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setDetails(true)} className="h-8 cursor-pointer rounded-none border-navy text-[0.66rem] text-navy hover:bg-navy hover:text-paper">
              <FilePenLine className="mr-1.5 size-3.5" /> Fill in their details for all documents
            </Button>
            <p className="text-[0.66rem] text-muted-foreground">Or press <b>Review</b> on a document to read it as {person.name.split(" ")[0]} will, edit it, upload your own file, or sign for The Gathering & Co.</p>
          </div>
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Add a personal note to the email (optional)" className="mt-4 min-h-16 rounded-none bg-paper text-[0.74rem]" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.66rem] text-muted-foreground">One email, two sections: signing links for the {chosen.filter((i) => i.action === "sign").length} to sign, and reading links for the {chosen.filter((i) => i.action === "read").length} to read.</p>
            <Button type="button" disabled={busy || chosen.length === 0} onClick={go} className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send {chosen.length} {chosen.length === 1 ? "document" : "documents"}
            </Button>
          </div>
        </div>
      )}
      {review && <PackReviewDialog target={review} onClose={() => setReview(null)} />}
      {details && <PackDetailsDialog person={{ email: person.email, name: person.name, roleKey }} documentIds={items.map((i) => i.id)} onClose={() => setDetails(false)} />}
    </section>
  );
}

const KIND_LABEL: Record<string, string> = { signature: "Signature request", reminder: "Signature reminder", pack: "Document pack", "starter-pack": "Starter pack" };

/** Every email sent from the Hub to people outside it, newest first. */
export function SentEmailsPanel({ search }: { search: string }) {
  const rows = useQuery(api.mailLog.list);
  const [kind, setKind] = useState("all");
  const [forwarding, setForwarding] = useState<Id<"sentEmails"> | null>(null);
  const term = search.trim().toLowerCase();
  const forwardRow = forwarding && rows ? rows.find((r) => r.id === String(forwarding)) : null;
  if (rows === undefined) return <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-navy" /></div>;
  if (rows === null) return <p className="mt-8 text-[0.74rem] text-muted-foreground">Your role can't see sent emails.</p>;
  const visible = rows.filter(
    (r) => (kind === "all" || r.kind === kind) && (!term || r.toName.toLowerCase().includes(term) || r.toEmail.includes(term) || r.subject.toLowerCase().includes(term) || r.documents.some((d) => d.ref.toLowerCase().includes(term) || d.title.toLowerCase().includes(term))),
  );
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-2">
        {["all", "signature", "starter-pack", "pack", "reminder"].map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={cn("cursor-pointer border px-3 py-1.5 text-[0.66rem] font-semibold", kind === k ? "border-navy bg-navy text-paper" : "border-border bg-card text-navy hover:border-navy")}>
            {k === "all" ? `All (${rows.length})` : `${KIND_LABEL[k]}s (${rows.filter((r) => r.kind === k).length})`}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="mt-6 border border-dashed border-border px-6 py-12 text-center">
          <Mail className="mx-auto size-6 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">No emails here yet</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border bg-card">
          {visible.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-navy/10 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-navy">{KIND_LABEL[r.kind] ?? r.kind}</span>
                  {r.status === "failed" ? (
                    <span className="flex items-center gap-1 text-[0.62rem] font-semibold text-red-700"><XCircle className="size-3.5" /> Not delivered{r.error ? `: ${r.error}` : ""}</span>
                  ) : r.signed ? (
                    <span className="flex items-center gap-1 text-[0.62rem] font-semibold text-[#1A8F52]"><CheckCircle2 className="size-3.5" /> Signed</span>
                  ) : null}
                </div>
                <p className="mt-1 font-display text-[0.84rem] font-semibold text-deep-navy">{r.subject}</p>
                <p className="text-[0.68rem] text-muted-foreground">To {r.toName} ({r.toEmail}) · sent by {r.sentBy} · {formatDateTime(r.sentAt)}</p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-[0.66rem] font-semibold text-navy">{r.documents.length} {r.documents.length === 1 ? "document" : "documents"}</summary>
                  <ul className="mt-1 space-y-0.5 pl-3">
                    {r.documents.map((d) => <li key={`${d.ref}-${d.action}`} className="text-[0.66rem] text-muted-foreground"><span className="font-mono">{d.ref}</span> {d.title} · {d.action === "sign" ? "to sign" : "to read"}</li>)}
                  </ul>
                </details>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {r.canForward && (
                  <Button variant="outline" className="h-8 cursor-pointer rounded-none border-navy px-3 text-[0.66rem] text-navy hover:bg-navy hover:text-paper" onClick={() => setForwarding(r.id as Id<"sentEmails">)}>
                    <Forward className="mr-1.5 size-3.5" /> Forward
                  </Button>
                )}
                {r.requestId && <Button asChild variant="outline" className="h-8 shrink-0 rounded-none border-navy px-3 text-[0.66rem] text-navy hover:bg-navy hover:text-paper"><Link to={`/signatures/${r.requestId}`}>Open request</Link></Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {forwarding && forwardRow && (
        <ForwardPackDialog
          emailId={forwarding}
          subject={forwardRow.subject}
          documents={forwardRow.documents}
          originalEmail={forwardRow.toEmail}
          onClose={() => setForwarding(null)}
        />
      )}
    </div>
  );
}

/** Forward a sent pack to a team member or anyone else, with fresh links and a calendar entry. */
function ForwardPackDialog({
  emailId,
  subject,
  documents,
  originalEmail,
  onClose,
}: {
  emailId: Id<"sentEmails">;
  subject: string;
  documents: { ref: string; title: string; action: "sign" | "read" }[];
  originalEmail: string;
  onClose: () => void;
}) {
  const forward = useMutation(api.sharing.forwardEmail);
  const team = useQuery(api.sharing.teamRecipients);
  const [pick, setPick] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [days, setDays] = useState(14);
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [busy, setBusy] = useState(false);
  const read = documents.filter((d) => d.action === "read");

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Forward a document pack</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{subject}</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Send the {read.length} {read.length === 1 ? "document" : "documents"} to another person with fresh private links, filled with their own details. They get one email, a calendar invite, a Hub calendar entry and a bell notice. The email already sent to {originalEmail} stays as it is.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await forward({ emailId, recipientName: name, recipientEmail: email, message: message || undefined, days, addToCalendar });
              toast.success(`Forwarded ${res.sent} ${res.sent === 1 ? "document" : "documents"} to ${name}${res.calendarAdded ? " and added them to their calendar" : addToCalendar ? ", with a calendar invite attached" : ""}.`);
              onClose();
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not forward the pack.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {(team?.length ?? 0) > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="fwd-team" className="eyebrow text-navy/60">Forward to a team member</Label>
              <select
                id="fwd-team"
                value={pick}
                onChange={(e) => {
                  const id = e.target.value;
                  setPick(id);
                  const m = (team ?? []).find((t) => String(t.id) === id);
                  if (m) { setName(m.name); setEmail(m.email); }
                }}
                className="h-10 w-full border border-input bg-card px-3 text-sm"
              >
                <option value="">Choose from the team (optional)</option>
                {team?.filter((t) => t.email !== originalEmail.toLowerCase()).map((t) => (
                  <option key={t.id} value={String(t.id)}>{t.name} · {t.roleLabel}{t.department ? ` · ${t.department}` : ""} · {t.email}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fwd-name" className="eyebrow text-navy/60">Their name</Label>
              <Input id="fwd-name" required value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fwd-email" className="eyebrow text-navy/60">Their email</Label>
              <Input id="fwd-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-none" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fwd-message" className="eyebrow text-navy/60">Message (optional)</Label>
            <Textarea id="fwd-message" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" placeholder="A short note for the new person." />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fwd-days" className="eyebrow text-navy/60">Links expire after</Label>
              <select id="fwd-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-10 w-full border border-input bg-card px-3 text-sm">
                {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </div>
            <label className="flex cursor-pointer items-start gap-2 self-end border border-border bg-paper px-3 py-2 text-[0.68rem] leading-5 text-navy">
              <input type="checkbox" checked={addToCalendar} onChange={(e) => setAddToCalendar(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[#1F3954]" />
              <span><b>Add to their calendar.</b> Meet the email invite and the Hub calendar entry.</span>
            </label>
          </div>
          <div>
            <p className="eyebrow text-navy/60">Documents in this pack</p>
            <ul className="mt-2 max-h-40 divide-y divide-border overflow-y-auto border border-border bg-paper">
              {read.map((d) => (
                <li key={d.ref} className="px-3 py-1.5 text-[0.7rem] text-navy"><span className="font-semibold">{d.title}</span> <span className="text-muted-foreground">· {d.ref}</span></li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              <Forward className="mr-2 size-3.5" /> {busy ? "Forwarding…" : "Forward pack"}
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
