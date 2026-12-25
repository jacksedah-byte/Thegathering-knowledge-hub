import { useState } from "react";
import { DownloadGate, PrintLock } from "@/components/download-access";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/components/app-shell";
import { OpenChip, PageHeader } from "@/components/institutional";
import { RequestStatus, SignedCopy, SignerStatus } from "@/components/signatures";
import { SentEmailsPanel, StartersPanel } from "@/components/starters";
import { CompanySignaturesPanel, WaitingForMePanel } from "@/components/my-signing";
import { JoiningDeadlinesPanel } from "@/components/joining-panel";
import { SignOffQueuePanel } from "@/components/sign-off";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { FileSignature, Loader2, Pencil, Printer, Search } from "lucide-react";

const TABS = [
  { key: "completed", label: "Signed documents" },
  { key: "pending", label: "Awaiting signatures" },
  { key: "closed", label: "Declined & cancelled" },
  { key: "starters", label: "New starters (NDA signed)" },
  { key: "emails", label: "Sent emails" },
] as const;
type RequestTab = "completed" | "pending" | "closed";

/** The signed documents repository, and requests still waiting. */
export default function SignaturesPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return (TABS.find((x) => x.key === t)?.key ?? "completed") as (typeof TABS)[number]["key"];
  });
  const [q, setQ] = useState("");
  const listTab = tab === "starters" || tab === "emails" ? null : (tab as RequestTab);
  const rows = useQuery(api.signatures.list, listTab ? { status: listTab } : "skip");
  const counts = useQuery(api.signatures.counts);
  const term = q.trim().toLowerCase();
  const visible = (rows ?? []).filter(
    (r) =>
      !term ||
      r.documentTitle.toLowerCase().includes(term) ||
      r.documentRef.toLowerCase().includes(term) ||
      r.signers.some((s) => s.name.toLowerCase().includes(term) || s.email.toLowerCase().includes(term)),
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Electronic signatures"
        title="Signatures"
        description="Every document sent for signature, the people who have signed the NDA and are ready for their role's documents, and a record of every email sent. To send a document, open it in the library and choose Send for signature."
      />

      <WaitingForMePanel />
      <SignOffQueuePanel />
      <JoiningDeadlinesPanel />
      <CompanySignaturesPanel />

      <div className="mt-7 flex flex-col gap-3 border-b border-border sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "-mb-px cursor-pointer border-b-2 px-3 py-2.5 font-display text-[0.72rem] font-semibold transition-colors",
                tab === t.key ? "border-navy text-navy" : "border-transparent text-muted-foreground hover:text-navy",
              )}
            >
              {t.label}
              {t.key === "completed" && counts ? ` (${counts.completed})` : ""}
              {t.key === "pending" && counts ? ` (${counts.pending})` : ""}
            </button>
          ))}
        </div>
        <div className="relative mb-2 w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "starters" ? "Search name, email or role" : tab === "emails" ? "Search person, email or document" : "Search title, reference or signer"} className="h-9 rounded-none pl-8 text-[0.74rem]" />
        </div>
      </div>

      {tab === "starters" ? (
        <StartersPanel search={q} />
      ) : tab === "emails" ? (
        <SentEmailsPanel search={q} />
      ) : rows === undefined ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-navy" /></div>
      ) : visible.length === 0 ? (
        <div className="mt-8 border border-dashed border-border px-6 py-12 text-center">
          <FileSignature className="mx-auto size-6 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">
            {tab === "completed" ? "No signed documents yet" : tab === "pending" ? "Nothing is waiting for signatures" : "Nothing here"}
          </p>
          <p className="mt-1 text-[0.72rem] text-muted-foreground">
            Open a document in the library and choose <b>Send for signature</b>.
          </p>
          <Button asChild variant="outline" className="mt-4 cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper">
            <Link to="/documents">Open the library</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border border-y border-border bg-card">
          {visible.map((r) => {
            const signed = r.signers.filter((s) => s.status === "signed").length;
            return (
              <li key={r._id}>
                <Link to={`/signatures/${r._id}`} className="group flex flex-col gap-3 px-4 py-4 hover:bg-paper sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[0.6rem] text-muted-foreground">{r.documentRef} · v{r.version}</span>
                      <RequestStatus status={r.status} />
                    </div>
                    <p className="mt-1 font-display text-[0.86rem] font-semibold text-deep-navy">{r.documentTitle}</p>
                    <p className="mt-0.5 text-[0.66rem] text-muted-foreground">
                      {r.signers.map((s) => s.name).join(", ")} · {signed} of {r.signers.length} signed ·{" "}
                      {r.completedAt ? `${r.status === "completed" ? "signed" : "closed"} ${formatDate(r.completedAt)}` : `sent ${formatDate(r.createdAt)} by ${r.createdBy}`}
                    </p>
                  </div>
                  <OpenChip label={r.status === "completed" ? "Open signed copy" : "Open"} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}

/** One request: who has signed, actions, and the signed copy. */
export function SignatureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const data = useQuery(api.signatures.get, { requestId: id as Id<"signatureRequests"> });
  const resend = useMutation(api.signatures.resend);
  const cancel = useMutation(api.signatures.cancel);
  const [editing, setEditing] = useState(false);

  if (data === undefined) {
    return (
      <AppShell>
        <div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-navy" /></div>
      </AppShell>
    );
  }
  if (data === null) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md py-24 text-center">
          <p className="font-display text-sm font-semibold text-deep-navy">This signature request isn't available to you</p>
          <Button asChild variant="outline" className="mt-4 rounded-none"><Link to="/signatures">All signatures</Link></Button>
        </div>
      </AppShell>
    );
  }
  const { request, signers, canManage } = data;

  return (
    <AppShell>
      <div className="no-print">
        <PageHeader
          eyebrow={`${request.documentRef} · version ${request.version}`}
          title={request.documentTitle}
          description={request.message ? `Message to signers: ${request.message}` : undefined}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper" onClick={() => navigate("/signatures")}>
                All signatures
              </Button>
              {canManage && (
                <Button variant="outline" className="cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper" onClick={() => setEditing(true)}>
                  <Pencil className="mr-2 size-4" /> Edit names, roles or text
                </Button>
              )}
              <Button asChild variant="outline" className="cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper">
                <Link to={`/documents/${request.documentId}`}>Open the record</Link>
              </Button>
              <DownloadGate documentId={request.documentId} title={request.documentRef} className="h-10 px-4">
                <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={() => window.print()}>
                  <Printer className="mr-2 size-4" /> Print or save as PDF
                </Button>
              </DownloadGate>
              <PrintLock documentId={request.documentId} />
            </div>
          }
        />

        <section className="mt-7 border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-3">
              <RequestStatus status={request.status} />
              <span className="text-[0.66rem] text-muted-foreground">
                Sent by {request.createdBy}, {formatDateTime(request.createdAt)}
                {request.closedReason ? ` · ${request.closedReason}` : ""}
              </span>
            </div>
            {canManage && request.status === "pending" && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 cursor-pointer rounded-none border-destructive/40 text-[0.64rem] text-destructive hover:bg-destructive/5"
                onClick={async () => {
                  if (!window.confirm("Cancel this signature request? Anyone who hasn't signed won't be able to.")) return;
                  try { await cancel({ requestId: request._id }); toast.success("Request cancelled."); }
                  catch (e) { toast.error(e instanceof Error ? e.message : "Could not cancel."); }
                }}
              >
                Cancel request
              </Button>
            )}
          </div>
          <ul className="divide-y divide-border">
            {signers.map((s) => (
              <li key={s._id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[0.78rem] font-semibold text-deep-navy">
                    {s.name}{s.capacity ? <span className="font-normal text-muted-foreground"> · {s.capacity}</span> : null}
                  </p>
                  <p className="mt-0.5 text-[0.64rem] text-muted-foreground">
                    {s.email}
                    {s.signedAt ? ` · signed ${formatDateTime(s.signedAt)}` : ""}
                    {s.declinedAt ? ` · declined ${formatDateTime(s.declinedAt)}${s.declineReason ? `: “${s.declineReason}”` : ""}` : ""}
                    {s.status === "pending" && s.viewedAt ? ` · opened ${formatDateTime(s.viewedAt)}` : ""}
                    {s.status === "pending" && !s.viewedAt && s.emailedAt ? ` · emailed ${formatDateTime(s.emailedAt)}` : ""}
                  </p>
                  {s.status === "pending" && s.emailError && (
                    <p className="mt-0.5 text-[0.62rem] text-destructive">Email not sent: {s.emailError}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <SignerStatus status={s.status} />
                  {request.status === "pending" && s.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 cursor-pointer rounded-none border-border text-[0.64rem]"
                      onClick={async () => {
                        try { await resend({ signerId: s._id }); toast.success(`Reminder sent to ${s.email}.`); }
                        catch (e) { toast.error(e instanceof Error ? e.message : "Could not send the reminder."); }
                      }}
                    >
                      Send reminder
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
        <p className="mt-8 eyebrow text-navy/60">{request.status === "completed" ? "Signed copy" : "Document as sent"}</p>
      </div>

      <div className="mt-3">
        <SignedCopy request={request} signers={signers} />
      </div>

      {editing && (
        <EditSignedCopyDialog
          request={request}
          signers={signers}
          onClose={() => setEditing(false)}
        />
      )}
    </AppShell>
  );
}

/**
 * Correct a signed copy: the title, the text, and each signer's name and role.
 * The email address is not editable, because it is the evidence of who signed.
 */
function EditSignedCopyDialog({
  request,
  signers,
  onClose,
}: {
  request: {
    _id: Id<"signatureRequests">;
    documentTitle: string;
    content: string;
    message: string;
    originalContentHash: string | null;
  };
  signers: { _id: Id<"signatureSigners">; name: string; capacity: string }[];
  onClose: () => void;
}) {
  const edit = useMutation(api.signatures.edit);
  const [title, setTitle] = useState(request.documentTitle);
  const [content, setContent] = useState(request.content);
  const [message, setMessage] = useState(request.message);
  const [rows, setRows] = useState(signers.map((s) => ({ signerId: s._id, name: s.name, capacity: s.capacity })));
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-3xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Correction</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Edit this signed copy</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Change the names, the roles or the text. The copy keeps the fingerprint from the moment of signing, and the correction is written to the audit log with your name.
          </DialogDescription>
        </div>
        <form
          className="space-y-5 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await edit({
                requestId: request._id,
                documentTitle: title,
                content,
                message,
                signers: rows.map((r) => ({ signerId: r.signerId, name: r.name, capacity: r.capacity })),
              });
              toast.success(res.changed ? "Saved. The correction is on the record." : "Nothing was different, so nothing changed.");
              onClose();
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not save the correction.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="edit-title" className="eyebrow text-navy/60">Document title</Label>
            <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-none" />
          </div>

          <div className="space-y-2">
            <p className="eyebrow text-navy/60">Names and roles of the signers</p>
            {rows.map((r, i) => (
              <div key={r.signerId} className="grid gap-2 border border-border bg-paper p-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor={`edit-name-${i}`} className="text-[0.62rem] text-navy/70">Full name</Label>
                  <Input
                    id={`edit-name-${i}`}
                    required
                    value={r.name}
                    onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                    className="h-9 rounded-none bg-card"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`edit-cap-${i}`} className="text-[0.62rem] text-navy/70">Role or capacity</Label>
                  <Input
                    id={`edit-cap-${i}`}
                    value={r.capacity}
                    onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? { ...x, capacity: e.target.value } : x)))}
                    placeholder="e.g. For the Company"
                    className="h-9 rounded-none bg-card"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-message" className="eyebrow text-navy/60">Message to signers</Label>
            <Textarea id="edit-message" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-content" className="eyebrow text-navy/60">Text of the signed copy</Label>
            <Textarea id="edit-content" rows={14} value={content} onChange={(e) => setContent(e.target.value)} className="rounded-none font-mono text-[0.72rem] leading-5" />
            <p className="text-[0.62rem] leading-5 text-muted-foreground">
              The text is the copy people signed. Change only what is wrong. The fingerprint of the signed text stays on the certificate{request.originalContentHash ? " (it was already corrected once)" : ""}.
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              {busy ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : <Pencil className="mr-2 size-3.5" />} Save the correction
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
