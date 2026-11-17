import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES } from "@/lib/taxonomy";
import { EMPTY_SHARE, SharePicker, type ShareValue } from "@/components/share-picker";
import { X } from "lucide-react";

const PUBLISHERS = ["admin", "ceo", "ops"];

/** Actions on the records ticked in the library: share, move, publish, archive or restore. */
export function BulkBar({ ids, role, archivedView, onClear }: { ids: string[]; role: string; archivedView: boolean; onClear: () => void }) {
  const bulk = useMutation(api.documents.bulkAction);
  const setAccess = useMutation(api.documents.setAccess);
  const [busy, setBusy] = useState("");
  const [sharing, setSharing] = useState(false);
  const [share, setShare] = useState<ShareValue>(EMPTY_SHARE);
  const [target, setTarget] = useState("");
  const documentIds = ids as Id<"documents">[];
  const privileged = role === "admin" || role === "ceo";
  const canPublish = PUBLISHERS.includes(role);

  const run = async (action: "publish" | "archive" | "restore" | "move", label: string) => {
    if (action === "archive" && !window.confirm(`Archive ${ids.length} ${ids.length === 1 ? "record" : "records"}? You can restore them from Archived records.`)) return;
    setBusy(action);
    try {
      const res = await bulk({ documentIds, action, category: action === "move" ? target : undefined });
      toast.success(`${label}: ${res.done} ${res.done === 1 ? "record" : "records"}.`);
      if (res.skipped.length) toast.warning(`${res.skipped.length} skipped. ${res.skipped.slice(0, 3).join("; ")}${res.skipped.length > 3 ? "…" : ""}`);
      if (action === "move") setTarget("");
      onClear();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That didn't work.");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <div className="sticky top-2 z-20 mt-4 flex flex-wrap items-center gap-2 border border-navy bg-deep-navy px-3 py-2 text-paper shadow-lg">
        <span className="font-display text-[0.72rem] font-semibold">{ids.length} selected</span>
        <span className="mx-1 h-4 w-px bg-paper/30" />
        {privileged && (
          <Button size="sm" disabled={Boolean(busy)} onClick={() => { setShare(EMPTY_SHARE); setSharing(true); }} className="h-8 cursor-pointer rounded-none bg-[#33CC7A] text-[0.66rem] font-semibold text-deep-navy hover:bg-[#2bb56b]">Share…</Button>
        )}
        <div className="flex items-center gap-1">
          <select value={target} onChange={(e) => setTarget(e.target.value)} disabled={Boolean(busy)} aria-label="Move to collection" className="h-8 max-w-[11rem] border border-paper/40 bg-deep-navy px-2 text-[0.66rem] text-paper">
            <option value="">Move to collection…</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.short}</option>)}
          </select>
          {target && <Button size="sm" disabled={Boolean(busy)} onClick={() => void run("move", "Moved")} className="h-8 cursor-pointer rounded-none bg-paper text-[0.66rem] text-deep-navy hover:bg-sand">Move</Button>}
        </div>
        {canPublish && !archivedView && <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => void run("publish", "Published")} className="h-8 cursor-pointer rounded-none border-paper/50 bg-transparent text-[0.66rem] text-paper hover:bg-paper hover:text-deep-navy">Publish</Button>}
        {canPublish && !archivedView && <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => void run("archive", "Archived")} className="h-8 cursor-pointer rounded-none border-paper/50 bg-transparent text-[0.66rem] text-paper hover:bg-paper hover:text-deep-navy">Archive</Button>}
        {canPublish && archivedView && <Button size="sm" variant="outline" disabled={Boolean(busy)} onClick={() => void run("restore", "Restored")} className="h-8 cursor-pointer rounded-none border-paper/50 bg-transparent text-[0.66rem] text-paper hover:bg-paper hover:text-deep-navy">Restore</Button>}
        <button type="button" onClick={onClear} className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[0.64rem] text-paper/80 hover:text-paper"><X className="size-3.5" /> Clear</button>
      </div>

      <Dialog open={sharing} onOpenChange={(o) => !busy && setSharing(o)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-none border-border bg-card">
          <DialogTitle className="text-base font-semibold text-deep-navy">Share {ids.length} {ids.length === 1 ? "record" : "records"}</DialogTitle>
          <DialogDescription className="text-xs leading-5 text-muted-foreground">This replaces who can open each of the selected records. Leave everything empty to return them to the classification default.</DialogDescription>
          <SharePicker value={share} onChange={setShare} disabled={Boolean(busy)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="cursor-pointer rounded-none" disabled={Boolean(busy)} onClick={() => setSharing(false)}>Cancel</Button>
            <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" disabled={Boolean(busy)} onClick={async () => {
              setBusy("share");
              try {
                await setAccess({ documentIds, accessRoles: share.roles, accessUsers: share.users, accessDepartments: share.departments, accessUntil: share.until });
                toast.success("Sharing updated.");
                setSharing(false);
                onClear();
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not update sharing.");
              } finally {
                setBusy("");
              }
            }}>{busy === "share" ? "Saving…" : "Save sharing"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
