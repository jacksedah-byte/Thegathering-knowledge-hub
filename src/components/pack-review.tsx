import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DocMarkdown } from "@/lib/doc-markdown";
import { fillFields, findFields } from "@/lib/merge-fields";
import { cn } from "@/lib/utils";
import { BadgeCheck, CheckCircle2, Eye, FilePenLine, Loader2, Lock, RotateCcw, Save, Type, Upload } from "lucide-react";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/signatures";
import { SignatureUpload } from "@/components/signature-upload";
import type { InkResult } from "@/lib/signature-ink";

export type PackReviewTarget = { email: string; name: string; roleKey?: string; documentId: Id<"documents"> };

const STAGE_LABEL: Record<string, string> = { draft: "Not sent yet", awaiting: "Sent · waiting for signature", shared: "Sent to read", signed: "Signed · locked" };

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : fallback);

/**
 * Review one document exactly as one person will receive it, fill in anything still blank and edit
 * the wording for them. Before sending, the edit is kept for the pack; after sending (while unsigned)
 * it changes what their link shows.
 */
export function PackReviewDialog({ target, onClose }: { target: PackReviewTarget; onClose: () => void }) {
  const data = useQuery(api.packReview.get, target);
  const save = useMutation(api.packReview.save);
  const reset = useMutation(api.packReview.reset);
  const [text, setText] = useState<string | null>(null);
  const [tab, setTab] = useState<"preview" | "edit">("preview");
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [signing, setSigning] = useState(false);
  const importText = useMutation(api.packReview.importText);

  const current = text ?? data?.content ?? "";
  const open = useMemo(() => findFields(current), [current]);
  const dirty = data ? current.trim() !== data.content.trim() : false;
  const editable = data?.editable ?? false;

  const fillIn = () => {
    const chosen = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()));
    if (!Object.keys(chosen).length) return toast.error("Type at least one detail to fill in.");
    setText(fillFields(current, chosen));
    setValues({});
    toast.success("Filled in. Check the preview, then save.");
  };

  async function onSave() {
    setBusy(true);
    try {
      const r = await save({ email: target.email, documentId: target.documentId, content: current });
      toast.success(r.stage === "draft" ? `Saved for ${target.name}. It goes out with their pack.` : `Saved. ${target.name}'s link now shows the new text.`);
      onClose();
    } catch (e) {
      toast.error(errorText(e, "Couldn't save the document."));
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(file: File) {
    setBusy(true);
    try {
      const name = file.name.toLowerCase();
      let text = "";
      if (name.endsWith(".docx")) text = await (await import("@/components/rich-editor")).docxToMarkdown(file);
      else if (name.endsWith(".md") || name.endsWith(".txt")) text = await file.text();
      else if (name.endsWith(".pdf")) text = await (await import("@/components/file-preview")).extractFileText(file);
      else throw new Error("Upload a Word file (.docx), a PDF, Markdown or plain text.");
      const r = await importText({ ...target, text, fileName: file.name });
      setText(null);
      setTab("preview");
      toast.success(`Uploaded and filled with ${target.name.split(" ")[0]}'s details${r.open ? `. ${r.open} ${r.open === 1 ? "blank is" : "blanks are"} still open.` : "."}`);
    } catch (e) {
      toast.error(errorText(e, "Couldn't use that file."));
    } finally {
      setBusy(false);
    }
  }

  async function onReset() {
    setBusy(true);
    try {
      await reset(target);
      setText(null);
      toast.success("Back to the standard text for this person.");
    } catch (e) {
      toast.error(errorText(e, "Couldn't reset the document."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="flex max-h-[94vh] w-[96vw] max-w-[1180px] sm:max-w-[1180px] flex-col gap-0 overflow-hidden border-border bg-card p-0">
        <div className="border-b border-border px-6 py-4">
          <p className="eyebrow text-navy/55">Review for {target.name} · {target.email}</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{data ? data.title : "Loading…"}</DialogTitle>
          {data && (
            <DialogDescription asChild>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono text-[0.62rem]">{data.ref}</span>
                <span className={cn("px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em]", data.stage === "signed" ? "bg-[#33CC7A]/15 text-[#1A8F52]" : data.stage === "draft" ? "bg-muted text-muted-foreground" : "bg-amber-100 text-amber-800")}>{STAGE_LABEL[data.stage]}</span>
                <span className="px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em] bg-navy/10 text-navy">{data.action === "sign" ? "To sign" : "To read"}</span>
                {(data.edited || dirty) && <span className="px-2 py-0.5 text-[0.56rem] font-semibold uppercase tracking-[0.08em] bg-[#F2C46D]/25 text-[#8E6A2E]">Edited for them</span>}
                <span className="basis-full text-[0.7rem] leading-5">{data.note}</span>
              </div>
            </DialogDescription>
          )}
        </div>

        {!data ? (
          <div className="flex flex-1 items-center justify-center py-24"><Loader2 className="size-5 animate-spin text-navy" /></div>
        ) : (
          <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex min-h-0 flex-col border-border lg:border-r">
              <div className="flex items-center gap-1 border-b border-border px-4 py-2">
                {([["preview", "Preview", Eye], ["edit", "Edit text", Type]] as const).map(([key, label, Icon]) => (
                  <button key={key} type="button" disabled={key === "edit" && !editable} onClick={() => setTab(key)}
                    className={cn("inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[0.68rem] font-semibold disabled:cursor-not-allowed disabled:opacity-40", tab === key ? "bg-navy text-paper" : "text-navy hover:bg-muted")}>
                    <Icon className="size-3.5" /> {label}
                  </button>
                ))}
                {editable && (
                  <span className="ml-auto flex items-center gap-1.5">
                    <label className={cn("inline-flex cursor-pointer items-center gap-1.5 border border-border px-2.5 py-1.5 text-[0.66rem] font-semibold text-navy hover:bg-muted", (busy || dirty) && "pointer-events-none opacity-40")} title={dirty ? "Save your edits first" : "Use your own Word file for this person; their details fill in by themselves"}>
                      <Upload className="size-3.5" /> Upload file
                      <input type="file" accept=".docx,.pdf,.md,.txt" className="sr-only" disabled={busy || dirty} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void onUpload(f); }} />
                    </label>
                    {data.action === "sign" && (
                      <button type="button" disabled={busy || dirty} onClick={() => setSigning(true)} title={dirty ? "Save your edits first" : undefined} className="inline-flex cursor-pointer items-center gap-1.5 bg-green px-2.5 py-1.5 text-[0.66rem] font-semibold text-deep-navy hover:bg-green/90 disabled:cursor-not-allowed disabled:opacity-40">
                        <BadgeCheck className="size-3.5" /> {data.orgSigned ? "Signed for TGC · sign again" : "Sign for The Gathering & Co."}
                      </button>
                    )}
                  </span>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto bg-paper/50">
                {tab === "edit" && editable && <p className="border-b border-border bg-paper px-6 py-1.5 text-[0.6rem] text-muted-foreground">Markdown: **bold**, ## heading, - bullet. Blanks look like [Their start date].</p>}
                {tab === "edit" && editable ? (
                  <Textarea value={current} onChange={(e) => setText(e.target.value)} spellCheck className="h-full min-h-[60vh] resize-none rounded-none border-0 bg-paper px-6 py-5 font-mono text-[0.74rem] leading-6 focus-visible:ring-0" aria-label="Document text" />
                ) : (
                  <div className="px-6 py-6 sm:px-10"><DocMarkdown content={current} /></div>
                )}
              </div>
            </div>

            <aside className="flex min-h-0 flex-col overflow-y-auto border-t border-border bg-card lg:border-t-0">
              <div className="px-5 py-4">
                <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-navy"><FilePenLine className="size-3.5" /> Their details</p>
                {!editable ? (
                  <p className="mt-3 flex items-start gap-2 text-[0.72rem] leading-5 text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" /> Signed documents can't be changed.</p>
                ) : open.length === 0 ? (
                  <p className="mt-3 flex items-start gap-2 text-[0.72rem] leading-5 text-[#1A8F52]"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0" /> Nothing left blank. Their name, role and dates are already filled in. Use Edit text to change any wording.</p>
                ) : (
                  <>
                    <p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">{open.length} {open.length === 1 ? "blank is" : "blanks are"} still open in this document. Type what this person's copy should say.</p>
                    <div className="mt-3 space-y-3">
                      {open.map((f) => (
                        <label key={f.key} className="block space-y-1">
                          <span className="block text-[0.64rem] font-semibold text-deep-navy">{f.label}{f.count > 1 ? <span className="font-normal text-muted-foreground"> · {f.count} places</span> : null}</span>
                          {f.options.length > 1 ? (
                            <select value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9 w-full cursor-pointer border border-input bg-paper px-2 text-[0.74rem]">
                              <option value="">Choose…</option>
                              {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                            </select>
                          ) : (
                            <Input value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9 rounded-none bg-paper text-[0.74rem]" />
                          )}
                          {f.context && <span className="block truncate text-[0.6rem] text-muted-foreground" title={f.context}>…{f.context}…</span>}
                        </label>
                      ))}
                    </div>
                    <Button type="button" onClick={fillIn} variant="outline" className="mt-3 h-8 w-full cursor-pointer rounded-none border-navy text-[0.68rem] text-navy hover:bg-navy hover:text-paper">Fill in</Button>
                  </>
                )}
              </div>
            </aside>
          </div>
        )}

        {data && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-6 py-3">
            {editable && (data.edited || dirty) && (
              <Button type="button" variant="ghost" disabled={busy} onClick={onReset} className="cursor-pointer rounded-none text-[0.68rem] text-navy">
                <RotateCcw className="mr-1.5 size-3.5" /> Back to standard text
              </Button>
            )}
            <span className="ml-auto" />
            <Button type="button" variant="outline" disabled={busy} onClick={onClose} className="cursor-pointer rounded-none text-[0.7rem]">{editable ? "Cancel" : "Close"}</Button>
            {editable && (
              <Button type="button" disabled={busy || !dirty} onClick={onSave} className="cursor-pointer rounded-none bg-navy text-[0.7rem] text-paper hover:bg-deep-navy">
                {busy ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <Save className="mr-1.5 size-3.5" />} Save for {target.name.split(" ")[0]}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
      {signing && data && <OrgSignDialog target={target} me={data.me} title={data.title} onClose={(done) => { setSigning(false); if (done) setText(null); }} />}
    </Dialog>
  );
}

const todayLong = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

async function dataUrlToStorage(dataUrl: string, uploadUrl: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": blob.type || "image/png" }, body: blob });
  if (!res.ok) throw new Error("Couldn't upload the signature.");
  return (await res.json()).storageId as Id<"_storage">;
}

/** Sign the organisation's block (For The Gathering & Co.) on this person's copy. */
function OrgSignDialog({ target, me, title, onClose }: { target: PackReviewTarget; me: { name: string; title: string; savedImage: string | null }; title: string; onClose: (done: boolean) => void }) {
  const sign = useMutation(api.packReview.signForOrg);
  const uploadUrl = useMutation(api.documents.generateUploadUrl);
  const [mode, setMode] = useState<"saved" | "draw" | "upload" | "type">(me.savedImage ? "saved" : "draw");
  const [drawn, setDrawn] = useState("");
  const [uploaded, setUploaded] = useState<InkResult | null>(null);
  const [name, setName] = useState(me.name);
  const [role, setRole] = useState(me.title);
  const [date, setDate] = useState(todayLong());
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const image = mode === "saved" ? me.savedImage ?? "" : mode === "draw" ? drawn : mode === "upload" ? uploaded?.image ?? "" : "";
  const ready = agree && name.trim().length > 1 && (mode === "type" || image);

  const submit = async () => {
    setBusy(true);
    try {
      const storageId = image ? await dataUrlToStorage(image, await uploadUrl()) : undefined;
      await sign({ ...target, signerName: name, signerTitle: role, storageId, date });
      toast.success(`Signed for The Gathering & Co. ${target.name.split(" ")[0]} will see your signature when they sign.`);
      onClose(true);
    } catch (e) {
      toast.error(errorText(e, "Couldn't sign."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose(false)}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto rounded-none">
        <DialogTitle className="font-display text-lg text-deep-navy">Sign for The Gathering & Co.</DialogTitle>
        <DialogDescription>{title} for {target.name}. Your signature, name, title and date fill the company's signature block. They then sign their part.</DialogDescription>
        <div className="mt-2 flex flex-wrap gap-px border border-border bg-border" role="tablist" aria-label="How to sign">
          {([["saved", "Saved signature"], ["draw", "Draw"], ["upload", "Photo"], ["type", "Type"]] as const).map(([m, label]) =>
            m === "saved" && !me.savedImage ? null : (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("flex-1 cursor-pointer px-3 py-2 font-display text-[0.7rem] font-semibold", mode === m ? "bg-navy text-paper" : "bg-card text-navy hover:bg-muted")}>{label}</button>
            ),
          )}
        </div>
        {mode === "draw" ? <SignaturePad onChange={setDrawn} /> : mode === "upload" ? <SignatureUpload value={uploaded} onChange={setUploaded} name={name} /> : mode === "saved" && me.savedImage ? (
          <div className="doc-surface flex h-32 items-end border border-navy/30 bg-white px-5 pb-3"><img src={me.savedImage} alt="Your saved signature" className="max-h-[76px] max-w-full object-contain mix-blend-multiply" /></div>
        ) : (
          <div className="doc-surface flex h-32 items-center border border-navy/30 bg-white px-5"><span style={{ fontFamily: "\"Caveat\", cursive" }} className="truncate text-[2.2rem] font-semibold text-deep-navy">{name || "Your name"}</span></div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1"><Label htmlFor="os-name">Name</Label><Input id="os-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" /></div>
          <div className="space-y-1"><Label htmlFor="os-title">Title</Label><Input id="os-title" value={role} onChange={(e) => setRole(e.target.value)} className="rounded-none" /></div>
          <div className="space-y-1"><Label htmlFor="os-date">Date</Label><Input id="os-date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-none" /></div>
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-[0.8rem]"><input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I have reviewed this document for {target.name} and sign it for The Gathering & Co. electronically.</label>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={() => onClose(false)} className="rounded-none">Cancel</Button>
          <Button disabled={!ready || busy} onClick={() => void submit()} className="rounded-none bg-green font-display text-[0.74rem] font-semibold text-deep-navy hover:bg-green/90">
            {busy ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <BadgeCheck className="mr-1.5 size-4" />} Sign
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Type a person's details once (start date, fee, supervisor…) and fill every document in their pack. */
export function PackDetailsDialog({ person, documentIds, onClose }: { person: { email: string; name: string; roleKey?: string }; documentIds: Id<"documents">[]; onClose: () => void }) {
  const data = useQuery(api.packReview.packFields, { ...person, documentIds });
  const fill = useMutation(api.packReview.fillAll);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const typed = Object.values(values).filter((v) => v.trim()).length;
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="flex max-h-[92vh] max-w-3xl flex-col gap-0 overflow-hidden rounded-none p-0">
        <div className="border-b border-border px-6 py-4">
          <p className="eyebrow text-navy/55">{person.name} · {person.email}</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Their details for every document</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5">Their name, email and role are filled in already. Type anything else once (start date, fee, supervisor, project) and it goes into every document in the pack that asks for it.</DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {data === undefined ? <Loader2 className="mx-auto my-10 size-5 animate-spin text-navy" /> : !data || data.fields.length === 0 ? (
            <p className="flex items-center gap-2 py-6 text-[0.8rem] text-[#1A8F52]"><CheckCircle2 className="size-4" /> Nothing left blank in these documents.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.fields.map((f) => (
                <label key={f.key} className="block space-y-1">
                  <span className="block text-[0.7rem] font-semibold text-deep-navy">{f.label}</span>
                  {f.options.length > 1 ? (
                    <select value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9 w-full cursor-pointer border border-input bg-paper px-2 text-[0.76rem]">
                      <option value="">Choose…</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <Input value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="h-9 rounded-none bg-paper text-[0.76rem]" />
                  )}
                  <span className="block font-mono text-[0.56rem] text-muted-foreground">In {f.docs.join(", ")}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-border px-6 py-3">
          {data && <span className="text-[0.66rem] text-muted-foreground">{data.docs.filter((d) => d.open > 0).length} of {data.docs.length} documents have blanks</span>}
          <span className="ml-auto" />
          <Button variant="outline" className="cursor-pointer rounded-none" disabled={busy} onClick={onClose}>Close</Button>
          <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" disabled={busy || !typed} onClick={async () => {
            setBusy(true);
            try {
              const r = await fill({ ...person, documentIds, values });
              toast.success(`Filled in ${r.changed} ${r.changed === 1 ? "document" : "documents"} for ${person.name.split(" ")[0]}.`);
              setValues({});
            } catch (e) { toast.error(errorText(e, "Couldn't fill in the documents.")); } finally { setBusy(false); }
          }}>{busy ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <Save className="mr-1.5 size-3.5" />} Fill in all documents</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
