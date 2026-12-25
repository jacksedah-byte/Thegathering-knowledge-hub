import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Clock, Lock } from "lucide-react";

/**
 * Downloads, printing and exports are for the Super Administrator, and for anyone they give access
 * to. Everyone else sees "Request download" instead of the button.
 */

export function useDownloadAccess(documentId?: Id<"documents"> | string | null) {
  const access = useQuery(api.downloads.mine);
  const id = documentId ? String(documentId) : null;
  const allowed = Boolean(access && (access.superAdmin || access.all || (id && access.documents.includes(id))));
  const pending = Boolean(access && !allowed && (access.pendingAll || (id && access.pending.includes(id))));
  return { loading: access === undefined, allowed, pending, superAdmin: Boolean(access?.superAdmin) };
}

/** For lists: a function telling whether each document may be downloaded. */
export function useDownloadChecker() {
  const access = useQuery(api.downloads.mine);
  return (documentId?: string | null) => Boolean(access && (access.superAdmin || access.all || (documentId && access.documents.includes(String(documentId)))));
}

/** Records a download (and checks permission on the server). Returns false if it was refused. */
export function useRecordDownload() {
  const record = useMutation(api.downloads.record);
  return async (what: string, documentId?: Id<"documents">) => {
    try {
      await record({ what, documentId });
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Download refused.");
      return false;
    }
  };
}

/** Shows its children (the download button) when allowed, otherwise a Request download button. */
export function DownloadGate({ documentId, title, children, className, tone = "light", label }: { documentId?: Id<"documents">; title?: string; children: ReactNode; className?: string; tone?: "light" | "dark"; label?: string }) {
  const { loading, allowed, pending } = useDownloadAccess(documentId);
  if (loading) return null;
  if (allowed) return <>{children}</>;
  return <RequestDownloadButton documentId={documentId} title={title} pending={pending} className={className} tone={tone} label={label} />;
}

export function RequestDownloadButton({ documentId, title, pending, className, tone = "light", label }: { documentId?: Id<"documents">; title?: string; pending?: boolean; className?: string; tone?: "light" | "dark"; label?: string }) {
  const [open, setOpen] = useState(false);
  const request = useMutation(api.downloads.request);
  const [reason, setReason] = useState("");
  const [scope, setScope] = useState<"document" | "all">(documentId ? "document" : "all");
  const [busy, setBusy] = useState(false);
  const base = tone === "dark"
    ? "border-paper/30 bg-transparent text-paper/80 hover:bg-paper/10 hover:text-paper"
    : "border-border text-navy/80 hover:bg-muted";
  if (pending) {
    return (
      <span className={cn("inline-flex h-8 items-center gap-1.5 border px-2.5 text-[0.64rem] font-semibold", base, className)} title="Waiting for the Super Administrator">
        <Clock className="size-3.5" /> Download requested
      </span>
    );
  }
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)} className={cn("cursor-pointer rounded-none text-[0.66rem]", base, className)}>
        <Lock className="mr-1.5 size-3.5" /> {label ?? "Request download"}
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && !busy && setOpen(false)}>
          <DialogContent className="max-w-md gap-0 rounded-none border-border bg-card p-0">
            <div className="border-b border-border px-6 py-5">
              <p className="eyebrow text-navy/55">Downloads need permission</p>
              <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Ask to download{title ? ` ${title}` : ""}</DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
                You can read everything in the Hub. Downloading, printing and exporting are switched on by the Super Administrator. Say why you need it and they'll be notified.
              </DialogDescription>
            </div>
            <form
              className="space-y-4 px-6 py-5"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  const r = await request({ documentId: scope === "document" ? documentId : undefined, reason });
                  toast.success(r.already ? "You've already asked. The Super Administrator has been notified." : "Request sent. You'll get a notice when it's answered.");
                  setOpen(false);
                } catch (err) {
                  toast.error(err instanceof Error ? err.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Couldn't send the request.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {documentId && (
                <div className="grid grid-cols-2 gap-2">
                  {(["document", "all"] as const).map((s) => (
                    <button key={s} type="button" onClick={() => setScope(s)} className={cn("cursor-pointer border px-3 py-2 text-left text-[0.68rem]", scope === s ? "border-navy bg-navy text-paper" : "border-border text-navy hover:border-navy")}>
                      <b className="block">{s === "document" ? "This document" : "All documents"}</b>
                      <span className={scope === s ? "text-paper/75" : "text-muted-foreground"}>{s === "document" ? "Only this record" : "Everything I can open"}</span>
                    </button>
                  ))}
                </div>
              )}
              <Textarea required minLength={4} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why do you need to download it? e.g. to print for the event on 14 March" className="rounded-none bg-paper text-[0.78rem]" />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">{busy ? "Sending…" : "Send request"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

/**
 * Blocks the browser's print (and Save as PDF) for people without download access.
 * Pass the open document so a permission for just that document lifts it there.
 */
export function PrintLock({ documentId }: { documentId?: Id<"documents"> }) {
  const { loading, allowed } = useDownloadAccess(documentId);
  useEffect(() => {
    if (loading) return;
    const root = document.documentElement;
    const prev = root.dataset.printLocked;
    root.dataset.printLocked = allowed ? "0" : "1";
    return () => {
      if (prev === undefined) delete root.dataset.printLocked;
      else root.dataset.printLocked = prev;
    };
  }, [loading, allowed]);
  return null;
}
