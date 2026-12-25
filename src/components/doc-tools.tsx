import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { downloadBrandedDocx, type ExportMeta } from "@/lib/docx-export";
import { FOLDERS, categoryLabel, folderLabel, folderOf } from "@/lib/taxonomy";
import { FileDown, Loader2, Mail, UserCog } from "lucide-react";
import { applySignOff } from "@/lib/sign-off";

type Doc = {
  _id: Id<"documents">;
  title: string;
  ref: string;
  version: string;
  status: string;
  classification: string;
  owner: string;
  department: string;
  category: string;
  folder: string | null;
  content: string;
  files: { label: string; url: string; format: string }[];
  hasFile: boolean;
  approvalAuthority: string | null;
  effectiveDate: string | null;
  reviewDate: string | null;
  editRestricted: boolean;
  editors: { _id: Id<"users">; name: string }[];
};

function metaOf(doc: Doc): ExportMeta {
  return {
    title: doc.title,
    ref: doc.ref,
    version: doc.version,
    status: doc.status,
    classification: doc.classification,
    owner: doc.owner,
    department: doc.department,
    category: categoryLabel(doc.category, true),
    folder: folderLabel(folderOf(doc)),
    approvalAuthority: doc.approvalAuthority,
    effectiveDate: doc.effectiveDate,
    reviewDate: doc.reviewDate,
  };
}

/** "Download as Word": the current text, on the letterhead, with the document control table. */
export function DownloadWordButton({ doc, className, signOff }: { doc: Doc; className?: string; signOff?: ExportMeta["signOff"] }) {
  const [busy, setBusy] = useState(false);
  if (!doc.content.trim()) return null;
  return (
    <Button
      variant="outline"
      disabled={busy}
      className={className ?? "rounded-none border-navy font-display text-[0.72rem] font-semibold text-navy hover:bg-navy hover:text-paper"}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadBrandedDocx({ ...metaOf(doc), signOff: signOff ?? null }, applySignOff(doc.content, signOff ?? null));
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Could not build the Word file.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="mr-2 size-3.5 animate-spin" /> : <FileDown className="mr-2 size-3.5" />} Download as Word
    </Button>
  );
}

/** Email the document to one or more people through the organisation's email. */
export function ShareByEmailDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const share = useMutation(api.docShare.share);
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const hasFiles = doc.files.length > 0 || doc.hasFile;
  const [attach, setAttach] = useState(hasFiles);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg gap-0 border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Share by email</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{doc.title}</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Sent from noreply@thegatheringandco.online in our branded email, with a button to open the record in the Hub. {doc.classification !== "internal" && `This is a ${doc.classification} record: send it only to people who need it.`}
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await share({ documentId: doc._id, to: to.split(/[\s,;]+/), message: message || undefined, attachFiles: attach });
              toast.success(`Sent to ${res.sent} ${res.sent === 1 ? "person" : "people"}.`);
              onClose();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Could not send.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="share-to" className="eyebrow text-navy/60">To</Label>
            <Input id="share-to" required value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@example.com, another@example.com" className="rounded-none" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="share-msg" className="eyebrow text-navy/60">Message (optional)</Label>
            <Textarea id="share-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" />
          </div>
          {hasFiles && (
            <label className="flex cursor-pointer items-center gap-2 text-[0.74rem] text-navy">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} className="size-4 accent-[#1F3954]" />
              Attach the document's files (Word, PDF, PowerPoint)
            </label>
          )}
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              <Mail className="mr-2 size-3.5" /> Send
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Super Administrator: who may edit this document, and its document control details. */
export function EditorsPanel({ doc, isAdmin }: { doc: Doc; isAdmin: boolean }) {
  const members = useQuery(api.docShare.members, isAdmin ? {} : "skip");
  const setEditors = useMutation(api.docShare.setEditors);
  const setControl = useMutation(api.docShare.setControl);
  const [open, setOpen] = useState(false);
  const [restricted, setRestricted] = useState(doc.editRestricted);
  const [chosen, setChosen] = useState<Id<"users">[]>(doc.editors.map((e) => e._id));
  const [folder, setFolder] = useState(doc.folder ?? "");
  const [authority, setAuthority] = useState(doc.approvalAuthority ?? "");
  const [effective, setEffective] = useState(doc.effectiveDate ?? "");
  const [review, setReview] = useState(doc.reviewDate ?? "");
  const [busy, setBusy] = useState(false);
  if (!isAdmin) return null;
  return (
    <section className="border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <UserCog className="size-3.5 text-navy/60" />
        <h3 className="eyebrow text-navy/60">Editing and control</h3>
      </div>
      <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">
        {doc.editRestricted
          ? doc.editors.length
            ? `Only administrators and ${doc.editors.map((e) => e.name).join(", ")} can edit.`
            : "Only administrators can edit."
          : "Anyone the access levels allow can edit."}
      </p>
      <Button size="sm" variant="outline" className="mt-3 h-8 w-full cursor-pointer rounded-none border-navy text-[0.64rem] font-semibold text-navy hover:bg-navy hover:text-paper" onClick={() => setOpen(true)}>
        Choose editors and control details
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent className="max-h-[88vh] max-w-lg gap-0 overflow-y-auto border-border bg-card p-0">
            <div className="border-b border-border px-6 py-5">
              <p className="eyebrow text-navy/55">Super Administrator</p>
              <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Editing and document control</DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">{doc.ref} · {doc.title}</DialogDescription>
            </div>
            <div className="space-y-5 px-6 py-5">
              <div className="space-y-2">
                <p className="eyebrow text-navy/60">Who can edit</p>
                <label className="flex cursor-pointer items-center gap-2 text-[0.74rem] text-navy">
                  <input type="radio" checked={!restricted} onChange={() => setRestricted(false)} className="accent-[#1F3954]" /> Anyone the access levels allow
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[0.74rem] text-navy">
                  <input type="radio" checked={restricted} onChange={() => setRestricted(true)} className="accent-[#1F3954]" /> Only administrators and the people I choose
                </label>
                {restricted && (
                  <div className="max-h-52 space-y-1 overflow-y-auto border border-border bg-paper p-2">
                    {members === undefined ? <p className="text-[0.66rem] text-muted-foreground">Loading…</p> : members.filter((m) => m.role !== "admin").map((m) => (
                      <label key={m._id} className="flex cursor-pointer items-center gap-2 px-1 py-1 text-[0.72rem] text-navy">
                        <input type="checkbox" checked={chosen.includes(m._id)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, m._id] : c.filter((x) => x !== m._id)))} className="size-4 accent-[#1F3954]" />
                        <span className="font-semibold">{m.name}</span>
                        <span className="text-muted-foreground">{m.email}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="eyebrow text-navy/60">Folder</Label>
                  <select value={folder} onChange={(e) => setFolder(e.target.value)} className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm">
                    <option value="">Automatic (from the collection)</option>
                    {FOLDERS.map((f) => <option key={f.key} value={f.key}>{f.key} · {f.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="eyebrow text-navy/60">Approval authority</Label>
                  <Input value={authority} onChange={(e) => setAuthority(e.target.value)} placeholder="e.g. Founder & CEO" className="rounded-none" />
                </div>
                <div className="space-y-1">
                  <Label className="eyebrow text-navy/60">Effective date</Label>
                  <Input type="date" value={effective} onChange={(e) => setEffective(e.target.value)} className="rounded-none" />
                </div>
                <div className="space-y-1">
                  <Label className="eyebrow text-navy/60">Review date</Label>
                  <Input type="date" value={review} onChange={(e) => setReview(e.target.value)} className="rounded-none" />
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
                <Button
                  disabled={busy}
                  className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy"
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await setEditors({ documentId: doc._id, restricted, editors: restricted ? chosen : [] });
                      await setControl({ documentId: doc._id, folder, approvalAuthority: authority, effectiveDate: effective, reviewDate: review });
                      toast.success("Saved.");
                      setOpen(false);
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Could not save.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Save
                </Button>
                <Button variant="outline" className="cursor-pointer rounded-none" onClick={() => setOpen(false)}>Cancel</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
