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
import { CheckCircle2, Eye, FilePenLine, Loader2, Lock, RotateCcw, Save, Type } from "lucide-react";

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
                {tab === "edit" && <span className="ml-auto text-[0.62rem] text-muted-foreground">Markdown: **bold**, ## heading, - bullet. Blanks look like [Their start date].</span>}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto bg-paper/50">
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
    </Dialog>
  );
}
