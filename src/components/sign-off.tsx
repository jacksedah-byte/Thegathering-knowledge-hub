import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { SignaturePad } from "@/components/signatures";
import { SignatureUpload } from "@/components/signature-upload";
import type { InkResult } from "@/lib/signature-ink";
import { longDate } from "@/lib/sign-off";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { BadgeCheck, CalendarClock, FileSignature, Loader2, PenLine, RotateCcw } from "lucide-react";

export type SignOffData = NonNullable<FunctionReturnType<typeof api.signOff.forDocument>>;

const todayIso = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);

function Box({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-white px-4 py-3", className)}>
      <p className="font-display text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <div className="mt-1 text-[0.8rem] leading-5 text-deep-navy">{children}</div>
    </div>
  );
}

/**
 * The approval and sign-off block at the end of a company document: prepared, reviewed and
 * approved, with boxes for the approver's signature and the dates. The approver signs here.
 */
export function SignOffBlock({ documentId, title, data }: { documentId: Id<"documents">; title: string; data: SignOffData }) {
  const [open, setOpen] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  if (!data.needed) return null;
  const s = data.signOff;
  const reviewed = data.reviewers.length ? data.reviewers.map((r) => `${r.name}${r.at ? ` · ${longDate(r.at)}` : ""}`).join("; ") : "—";
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="doc-surface mt-10 break-inside-avoid" aria-labelledby="sign-off-title">
      <h2 id="sign-off-title" className="mb-3 border-l-4 border-green pl-3 font-display text-[1.05rem] font-bold text-navy">Approval and sign-off</h2>
      <div className="grid gap-px border border-navy/25 bg-navy/20 sm:grid-cols-2">
        <Box label="Prepared by">{data.preparedBy}{data.department ? <span className="text-muted-foreground"> · {data.department}</span> : null}</Box>
        <Box label="Reviewed by">{reviewed}</Box>
        <Box label="Approved by">{s ? `${s.name}${s.title ? `, ${s.title}` : ""}` : <span className="text-muted-foreground">Awaiting sign-off</span>}</Box>
        <Box label="Version">{data.version}</Box>
        <Box label="Signature" className="sm:col-span-2">
          {s ? (
            <div className="flex min-h-[72px] flex-col justify-end">
              {s.signature ? (
                <img src={s.signature} alt={`Signature of ${s.name}`} className="h-14 max-w-[260px] object-contain object-left mix-blend-multiply" />
              ) : (
                <span style={{ fontFamily: "\"Caveat\", cursive" }} className="text-[2.1rem] font-semibold leading-none text-deep-navy">{s.name}</span>
              )}
              <span className="mt-1 border-t border-navy/60 pt-1 text-[0.64rem] text-muted-foreground">Signed electronically in the Knowledge Hub</span>
            </div>
          ) : data.canSign ? (
            <div className="flex min-h-[72px] flex-wrap items-center gap-3 border border-dashed border-navy/40 px-4 py-3 print:hidden">
              <p className="min-w-0 flex-1 text-[0.76rem] text-muted-foreground">Read the document above, then sign it off. Your signature and today's date go here, and the effective date fills in wherever the document asks for it.</p>
              <Button onClick={() => setOpen(true)} className="rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
                <PenLine className="mr-1.5 size-3.5" /> Review and sign off
              </Button>
            </div>
          ) : (
            <div className="flex min-h-[72px] items-end border-b border-navy/50 pb-1 text-[0.72rem] text-muted-foreground">Awaiting the approver's signature.</div>
          )}
        </Box>
        <Box label="Date signed">{s ? longDate(s.signedAt) : "—"}</Box>
        <Box label="Takes effect">
          {s ? (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CalendarClock className="size-3.5 text-green" /> {longDate(s.effectiveAt)}
              {s.effectiveAt > Date.now() ? <span className="font-normal text-muted-foreground">(scheduled)</span> : null}
            </span>
          ) : "On sign-off"}
        </Box>
        {data.reviewDate ? <Box label="Next review" className="sm:col-span-2">{data.reviewDate}</Box> : null}
      </div>
      {s?.changedSince && (
        <p className="mt-2 border-l-2 border-amber-400 bg-amber-50 px-3 py-2 text-[0.72rem] text-amber-900 print:hidden">The text has changed since it was signed off. Save it as a new version to have the new text signed off.</p>
      )}
      {s && data.canSign && (
        <button type="button" onClick={() => setWithdraw(true)} className="mt-2 inline-flex items-center gap-1 text-[0.68rem] text-muted-foreground underline underline-offset-2 hover:text-navy print:hidden">
          <RotateCcw className="size-3" /> Withdraw this sign-off
        </button>
      )}
      {open && data.me && <SignOffDialog documentId={documentId} title={title} data={data} onClose={() => setOpen(false)} />}
      {withdraw && <WithdrawDialog documentId={documentId} onClose={() => setWithdraw(false)} />}
    </motion.section>
  );
}

function SignOffDialog({ documentId, title, data, onClose }: { documentId: Id<"documents">; title: string; data: SignOffData; onClose: () => void }) {
  const sign = useMutation(api.signOff.sign);
  const [mode, setMode] = useState<"saved" | "draw" | "upload" | "type">(data.hasSaved ? "saved" : "draw");
  const [drawn, setDrawn] = useState("");
  const [uploaded, setUploaded] = useState<InkResult | null>(null);
  const [name, setName] = useState(data.me?.name ?? "");
  const [role, setRole] = useState(data.me?.title ?? "");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [day, setDay] = useState(todayIso());
  const [note, setNote] = useState("");
  const [publish, setPublish] = useState(data.status !== "published");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const image = mode === "draw" ? drawn : mode === "upload" ? uploaded?.image ?? "" : "";
  const ready = agree && name.trim().length > 1 && (mode === "saved" || mode === "type" || image) && (when === "now" || day >= todayIso());

  const submit = async () => {
    setBusy(true);
    try {
      const r = await sign({
        documentId,
        method: mode === "saved" ? "saved" : mode === "type" ? "typed" : "image",
        image: mode === "draw" || mode === "upload" ? image : undefined,
        name,
        title: role,
        effective: when === "now" ? "now" : day,
        note: note || undefined,
        publish,
      });
      toast.success(`Signed off. It takes effect ${longDate(r.effectiveAt)}${r.published ? " and is in the library" : ""}.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-none">
        <DialogTitle className="font-display text-lg text-deep-navy">Sign off {title}</DialogTitle>
        <DialogDescription>Version {data.version}. Your signature approves this version. The document takes effect when you choose, and its effective date fills in by itself.</DialogDescription>

        <div className="mt-2 flex flex-wrap gap-px border border-border bg-border" role="tablist" aria-label="How to sign">
          {([["saved", "Saved signature"], ["draw", "Draw"], ["upload", "Photo"], ["type", "Type"]] as const).map(([m, label]) =>
            m === "saved" && !data.hasSaved ? null : (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("flex-1 cursor-pointer px-3 py-2 font-display text-[0.7rem] font-semibold", mode === m ? "bg-navy text-paper" : "bg-card text-navy hover:bg-muted")}>
                {label}
              </button>
            ),
          )}
        </div>
        <div>
          {mode === "draw" ? (
            <SignaturePad onChange={setDrawn} />
          ) : mode === "upload" ? (
            <SignatureUpload value={uploaded} onChange={setUploaded} name={name} />
          ) : mode === "saved" && data.savedImage ? (
            <div className="doc-surface flex h-36 flex-col justify-end border border-navy/30 bg-white px-5 pb-3">
              <div className="flex h-[84px] items-end"><img src={data.savedImage} alt="Your saved signature" className="max-h-[76px] max-w-full object-contain mix-blend-multiply" /></div>
              <div className="border-t border-navy/70 pt-1 text-[0.66rem] text-muted-foreground">{name} · saved signature</div>
            </div>
          ) : (
            <div className="doc-surface flex h-36 items-center border border-navy/30 bg-white px-5">
              <span style={{ fontFamily: "\"Caveat\", cursive" }} className="truncate text-[2.4rem] font-semibold text-deep-navy">{name || "Your name"}</span>
            </div>
          )}
          {!data.hasSaved && <p className="mt-1 text-[0.66rem] text-muted-foreground">Tip: save your signature once on your <Link to="/profile" className="underline">Profile</Link> and it is ready every time.</p>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="so-name">Your name</Label><Input id="so-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" /></div>
          <div className="space-y-1"><Label htmlFor="so-title">Your title</Label><Input id="so-title" value={role} onChange={(e) => setRole(e.target.value)} className="rounded-none" /></div>
        </div>

        <fieldset className="space-y-2">
          <legend className="font-display text-[0.72rem] font-semibold text-deep-navy">When does it take effect?</legend>
          <label className="flex cursor-pointer items-center gap-2 text-[0.8rem]"><input type="radio" name="so-when" checked={when === "now"} onChange={() => setWhen("now")} /> As soon as I sign ({longDate(Date.now())})</label>
          <label className="flex cursor-pointer flex-wrap items-center gap-2 text-[0.8rem]">
            <input type="radio" name="so-when" checked={when === "later"} onChange={() => setWhen("later")} /> On a later date
            {when === "later" && <Input type="date" min={todayIso()} value={day} onChange={(e) => setDay(e.target.value)} className="h-8 w-44 rounded-none" aria-label="Effective date" />}
          </label>
        </fieldset>

        <div className="space-y-1"><Label htmlFor="so-note">Note for the record (optional)</Label><Textarea id="so-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-none" placeholder="e.g. Approved at the December steering meeting" /></div>

        {data.status !== "published" && (
          <label className="flex cursor-pointer items-start gap-2 text-[0.8rem]"><input type="checkbox" className="mt-1" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> Publish it to the library now, so the team can read it</label>
        )}
        <label className="flex cursor-pointer items-start gap-2 text-[0.8rem]"><input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I have read version {data.version} and approve it. I agree to sign it electronically.</label>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose} className="rounded-none">Cancel</Button>
          <Button disabled={!ready || busy} onClick={() => void submit()} className="rounded-none bg-green font-display text-[0.74rem] font-semibold text-deep-navy hover:bg-green/90">
            {busy ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <BadgeCheck className="mr-1.5 size-4" />} Sign and approve
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawDialog({ documentId, onClose }: { documentId: Id<"documents">; onClose: () => void }) {
  const revoke = useMutation(api.signOff.revoke);
  const [reason, setReason] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-none">
        <DialogTitle className="font-display text-deep-navy">Withdraw the sign-off?</DialogTitle>
        <DialogDescription>The signature and effective date are removed from this version. The record keeps a note of the withdrawal. You can sign it off again.</DialogDescription>
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why, for the record" className="rounded-none" />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} className="rounded-none">Keep it</Button>
          <Button disabled={reason.trim().length < 3} onClick={async () => { try { await revoke({ documentId, reason }); toast.success("Sign-off withdrawn."); onClose(); } catch (e) { toast.error(e instanceof Error ? e.message : "That didn't work."); } }} className="rounded-none bg-red-700 text-white hover:bg-red-800">Withdraw</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** For the CEO and administrators: company documents waiting for their sign-off. */
export function SignOffQueuePanel({ limit = 8 }: { limit?: number }) {
  const data = useQuery(api.signOff.waiting);
  const [all, setAll] = useState(false);
  if (!data || data.count === 0) return null;
  const items = all ? data.items : data.items.slice(0, limit);
  return (
    <motion.section initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-6 border-l-[3px] border-navy bg-card shadow-sm">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <FileSignature className="size-4 text-navy" />
        <h2 className="font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Waiting for your sign-off</h2>
        <span className="bg-navy/10 px-2 py-0.5 font-mono text-[0.62rem] font-bold text-navy">{data.count}</span>
        <p className="w-full text-[0.7rem] text-muted-foreground">Policies, procedures and guides whose current version hasn't been signed off. Open one, read it, and sign at the end of the document.</p>
      </header>
      <ul className="divide-y divide-border">
        {items.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[0.58rem] text-muted-foreground">{d.ref} · v{d.version}</p>
              <p className="truncate text-[0.8rem] font-semibold text-deep-navy">{d.title}</p>
            </div>
            <span className="font-display text-[0.6rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{d.status.replace(/_/g, " ")}</span>
            <Link to={`/documents/${d.id}#sign-off`} className="bg-navy px-3 py-1.5 font-display text-[0.64rem] font-semibold text-paper hover:bg-deep-navy">Review and sign off</Link>
          </li>
        ))}
      </ul>
      {data.count > limit && (
        <button type="button" onClick={() => setAll(!all)} className="w-full border-t border-border py-2 text-[0.7rem] font-semibold text-navy hover:bg-muted">{all ? "Show fewer" : `Show all ${data.count}`}</button>
      )}
    </motion.section>
  );
}
