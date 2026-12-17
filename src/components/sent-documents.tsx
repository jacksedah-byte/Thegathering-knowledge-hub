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
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { CheckCircle2, ExternalLink, FileText, Loader2, Mail, PencilLine, Search, XCircle } from "lucide-react";

const KIND_LABEL: Record<string, string> = {
  signature: "Signature request",
  reminder: "Signature reminder",
  pack: "Document pack",
  "starter-pack": "Starter pack",
  share: "Shared by email",
};

const FILTERS = ["all", "signature", "pack", "starter-pack", "share"] as const;

/** Administration: every document sent out, with the option to edit the record. */
export function SentDocumentsPanel() {
  const rows = useQuery(api.sentDocs.list);
  const [kind, setKind] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Id<"documents"> | null>(null);
  const term = q.trim().toLowerCase();

  if (rows === undefined) return <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-navy" /></div>;
  if (rows === null) return <p className="mt-8 text-[0.74rem] text-muted-foreground">Only a Super Administrator can see this list.</p>;

  const visible = rows.filter(
    (r) =>
      (kind === "all" || r.kind === kind) &&
      (!term ||
        r.title.toLowerCase().includes(term) ||
        r.ref.toLowerCase().includes(term) ||
        r.toName.toLowerCase().includes(term) ||
        r.toEmail.toLowerCase().includes(term) ||
        r.sentBy.toLowerCase().includes(term)),
  );

  return (
    <div className="mt-6">
      <h2 className="font-display text-sm font-semibold text-deep-navy">Documents sent out</h2>
      <p className="mt-1 max-w-3xl text-[0.7rem] leading-5 text-muted-foreground">
        Every document the Hub has emailed or shared: signature requests, reminders, packs and links. Choose Edit to change a record that has already gone out. Copies already sent keep the text they were sent with; the record gets a new version.
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={cn(
                "cursor-pointer border px-3 py-1.5 text-[0.66rem] font-semibold",
                kind === k ? "border-navy bg-navy text-paper" : "border-border bg-card text-navy hover:border-navy",
              )}
            >
              {k === "all" ? `All (${rows.length})` : `${KIND_LABEL[k]} (${rows.filter((r) => r.kind === k).length})`}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search document, person or sender" className="h-9 rounded-none pl-8 text-[0.74rem]" />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 border border-dashed border-border px-6 py-12 text-center">
          <Mail className="mx-auto size-6 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">Nothing sent out yet</p>
          <p className="mt-1 text-[0.72rem] text-muted-foreground">Documents appear here when you send them for signature, in a pack, or by email.</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border bg-card">
          {visible.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-navy/10 px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-navy">{KIND_LABEL[r.kind] ?? r.kind}</span>
                  {r.status === "failed" ? (
                    <span className="flex items-center gap-1 text-[0.62rem] font-semibold text-red-700"><XCircle className="size-3.5" /> Not delivered{r.error ? `: ${r.error}` : ""}</span>
                  ) : (
                    <span className="flex items-center gap-1 text-[0.62rem] font-semibold text-[#1A8F52]"><CheckCircle2 className="size-3.5" /> Sent</span>
                  )}
                </div>
                <p className="mt-1 font-display text-[0.84rem] font-semibold text-deep-navy">{r.title}</p>
                <p className="text-[0.68rem] text-muted-foreground">
                  <span className="font-mono">{r.ref}</span> · {r.action === "sign" ? "to sign" : r.action === "read" ? "to read" : "link"} · to {r.toName}
                  {r.toEmail ? ` (${r.toEmail})` : ""} · sent by {r.sentBy} · {formatDateTime(r.sentAt)}
                  {r.packLabel ? ` · ${r.packLabel}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {r.documentId && (
                  <Button asChild variant="outline" className="h-8 rounded-none border-navy px-3 text-[0.66rem] text-navy hover:bg-navy hover:text-paper">
                    <Link to={`/documents/${r.documentId}`}><ExternalLink className="mr-1.5 size-3.5" /> Open</Link>
                  </Button>
                )}
                {r.requestId && (
                  <Button asChild variant="outline" className="h-8 rounded-none px-3 text-[0.66rem]">
                    <Link to={`/signatures/${r.requestId}`}>Request</Link>
                  </Button>
                )}
                {r.documentId && (
                  <Button variant="outline" className="h-8 rounded-none px-3 text-[0.66rem]" onClick={() => setEditing(r.documentId)}>
                    <PencilLine className="mr-1.5 size-3.5" /> Edit
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <EditSentDialog documentId={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EditSentDialog({ documentId, onClose }: { documentId: Id<"documents">; onClose: () => void }) {
  const record = useQuery(api.sentDocs.forEdit, { documentId });
  const update = useMutation(api.sentDocs.updateSent);
  const [draft, setDraft] = useState<{ title: string; description: string; content: string; notes: string } | null>(null);
  const [bump, setBump] = useState<"minor" | "major">("minor");
  const [busy, setBusy] = useState(false);

  if (record === undefined) return null;
  if (record === null) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-md border-border bg-card">
          <DialogTitle className="font-display text-lg font-semibold text-deep-navy">Record not available</DialogTitle>
          <DialogDescription className="text-[0.72rem] text-muted-foreground">This record is no longer in the library.</DialogDescription>
          <div className="mt-4 flex justify-end"><Button variant="outline" className="rounded-none" onClick={onClose}>Close</Button></div>
        </DialogContent>
      </Dialog>
    );
  }

  const value = draft ?? { title: record.title, description: record.description, content: record.content, notes: "" };
  const field = (key: keyof typeof value, next: string) => setDraft({ ...value, [key]: next });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Super Administrator · edit a sent record</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{record.title}</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            <span className="font-mono">{record.ref}</span> · v{record.version} · {record.status}. The new version is saved to the record. Copies already sent keep their original text.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await update({ documentId, title: value.title, description: value.description, content: value.content, notes: value.notes, bump });
              toast.success(`Saved as version ${res.version}.`);
              onClose();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Could not save.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label className="eyebrow text-navy/60">Title</Label>
            <Input required value={value.title} onChange={(e) => field("title", e.target.value)} className="rounded-none" />
          </div>
          <div className="space-y-1.5">
            <Label className="eyebrow text-navy/60">Description</Label>
            <Textarea required rows={2} value={value.description} onChange={(e) => field("description", e.target.value)} className="rounded-none" />
          </div>
          <div className="space-y-1.5">
            <Label className="eyebrow text-navy/60">Body (markdown)</Label>
            <Textarea rows={14} value={value.content} onChange={(e) => field("content", e.target.value)} className="rounded-none font-mono text-[0.72rem]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-1.5">
              <Label className="eyebrow text-navy/60">What changed (version note)</Label>
              <Input required value={value.notes} onChange={(e) => field("notes", e.target.value)} placeholder="e.g. Updated the expense limit in section 4" className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="eyebrow text-navy/60">Version change</Label>
              <select value={bump} onChange={(e) => setBump(e.target.value as "minor" | "major")} className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm">
                <option value="minor">Minor</option>
                <option value="major">Major</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              <FileText className="mr-2 size-3.5" /> {busy ? "Saving…" : "Save new version"}
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
