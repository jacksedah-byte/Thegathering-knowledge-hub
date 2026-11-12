import { useEffect, useRef, useState } from "react";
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
import { DocumentWatermark, FooterBand, LetterheadHeader } from "@/components/brand";
import { DocMarkdown } from "@/lib/doc-markdown";
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { CheckCircle2, Clock, PenLine, Plus, Trash2, XCircle } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

const REQUEST_STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Awaiting signatures", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  completed: { label: "Signed", cls: "border-[#1A8F52]/40 bg-[#33CC7A]/10 text-[#1A8F52]" },
  declined: { label: "Declined", cls: "border-destructive/30 bg-destructive/5 text-destructive" },
  cancelled: { label: "Cancelled", cls: "border-border bg-muted text-muted-foreground" },
};

export function RequestStatus({ status }: { status: string }) {
  const meta = REQUEST_STATUS[status] ?? REQUEST_STATUS.pending;
  return (
    <span className={cn("inline-flex items-center border px-2 py-0.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.08em]", meta.cls)}>
      {meta.label}
    </span>
  );
}

export function SignerStatus({ status }: { status: string }) {
  if (status === "signed") return <span className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-[#1A8F52]"><CheckCircle2 className="size-3.5" /> Signed</span>;
  if (status === "declined") return <span className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-destructive"><XCircle className="size-3.5" /> Declined</span>;
  return <span className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-amber-700"><Clock className="size-3.5" /> Waiting</span>;
}

/* ------------------------------------------------------------------ */
/* Signature pad                                                       */
/* ------------------------------------------------------------------ */

/** A drawing area for a handwritten signature. Calls onChange with a PNG data URL, or "" when cleared. */
export function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#172C42";
  }, []);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function finish() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    const canvas = canvasRef.current;
    if (canvas && !empty) onChange(canvas.toDataURL("image/png"));
  }

  return (
    <div>
      <div className="relative border border-navy/30 bg-white">
        <canvas
          ref={canvasRef}
          aria-label="Draw your signature here"
          className="block h-40 w-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            last.current = point(e);
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !last.current) return;
            const ctx = e.currentTarget.getContext("2d");
            if (!ctx) return;
            const p = point(e);
            ctx.beginPath();
            ctx.moveTo(last.current.x, last.current.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            last.current = p;
            if (empty) setEmpty(false);
          }}
          onPointerUp={finish}
          onPointerLeave={finish}
          onPointerCancel={finish}
        />
        <span className="pointer-events-none absolute bottom-3 left-4 right-4 border-t border-dashed border-navy/25" />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[0.72rem] text-muted-foreground">
            Sign here with your finger or mouse
          </span>
        )}
      </div>
      <div className="mt-2 flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 cursor-pointer rounded-none border-border text-[0.64rem]"
          onClick={() => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext("2d");
            if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
            setEmpty(true);
            onChange("");
          }}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}

/** A signature as shown on the signed copy. */
export function SignatureMark({
  signatureType,
  signatureData,
  signedName,
}: {
  signatureType: string | null;
  signatureData: string | null;
  signedName: string | null;
}) {
  if (signatureType === "drawn" && signatureData) {
    return <img src={signatureData} alt={`Signature of ${signedName ?? "signer"}`} className="h-16 max-w-[240px] object-contain object-left" />;
  }
  if (signedName) {
    return <span style={{ fontFamily: "\"Caveat\", cursive" }} className="block font-semibold text-[2rem] leading-none text-deep-navy">{signedName}</span>;
  }
  return <span className="block h-16" />;
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

type SignerDraft = { name: string; email: string; capacity: string };

export function SendForSignatureDialog({
  documentId,
  title,
  version,
  onClose,
}: {
  documentId: Id<"documents">;
  title: string;
  version: string;
  onClose: () => void;
}) {
  const create = useMutation(api.signatures.create);
  const [signers, setSigners] = useState<SignerDraft[]>([{ name: "", email: "", capacity: "" }]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function update(i: number, patch: Partial<SignerDraft>) {
    setSigners((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Electronic signature</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Send for signature</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            “{title}”, version {version}. The text is frozen as it is now, so everyone signs exactly the same thing. Each person gets their own private link by email; they don't need an account.
          </DialogDescription>
        </div>
        <form
          className="space-y-5 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await create({
                documentId,
                signers: signers.map((s) => ({ name: s.name, email: s.email, capacity: s.capacity || undefined })),
                message: message || undefined,
              });
              toast.success(`Sent to ${signers.length} ${signers.length === 1 ? "person" : "people"} to sign.`);
              onClose();
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not send the request.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-3">
            <p className="eyebrow text-navy/60">Who needs to sign</p>
            {signers.map((s, i) => (
              <div key={i} className="grid gap-2 border border-border bg-paper p-3 sm:grid-cols-[1fr_1.2fr_1fr_auto] sm:items-end">
                <div className="space-y-1">
                  <Label htmlFor={`signer-name-${i}`} className="text-[0.62rem] text-navy/70">Full name</Label>
                  <Input id={`signer-name-${i}`} required value={s.name} onChange={(e) => update(i, { name: e.target.value })} className="h-9 rounded-none bg-card" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`signer-email-${i}`} className="text-[0.62rem] text-navy/70">Email</Label>
                  <Input id={`signer-email-${i}`} type="email" required value={s.email} onChange={(e) => update(i, { email: e.target.value })} className="h-9 rounded-none bg-card" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`signer-cap-${i}`} className="text-[0.62rem] text-navy/70">Signing as (optional)</Label>
                  <Input id={`signer-cap-${i}`} placeholder="e.g. For the Company" value={s.capacity} onChange={(e) => update(i, { capacity: e.target.value })} className="h-9 rounded-none bg-card" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={signers.length === 1}
                  aria-label={`Remove signer ${i + 1}`}
                  className="h-9 cursor-pointer rounded-none border-border px-3"
                  onClick={() => setSigners((rows) => rows.filter((_, j) => j !== i))}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={signers.length >= 20}
              className="h-9 cursor-pointer rounded-none border-navy text-[0.68rem] font-semibold text-navy hover:bg-navy hover:text-paper"
              onClick={() => setSigners((rows) => [...rows, { name: "", email: "", capacity: "" }])}
            >
              <Plus className="mr-1.5 size-3.5" /> Add another signer
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sig-message" className="eyebrow text-navy/60">Message (optional)</Label>
            <Textarea id="sig-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" placeholder="A short note that goes in the email." />
          </div>
          <p className="text-[0.64rem] leading-5 text-muted-foreground">
            When everyone has signed, the signed copy and its certificate go to Signed documents, and every signer is emailed a link to it. If anyone declines, the request closes and you're told why.
          </p>
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              <PenLine className="mr-2 size-3.5" /> Send for signature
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

/** Signature requests for one document, shown on the document page. */
export function DocumentSignatures({ documentId }: { documentId: Id<"documents"> }) {
  const rows = useQuery(api.signatures.list, { documentId });
  if (!rows || rows.length === 0) return null;
  return (
    <section className="border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <PenLine className="size-3.5 text-navy/60" />
        <h3 className="eyebrow text-navy/60">Signatures</h3>
      </div>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li key={r._id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <RequestStatus status={r.status} />
              <span className="text-[0.6rem] text-muted-foreground">v{r.version}</span>
            </div>
            <p className="mt-1.5 text-[0.64rem] text-muted-foreground">
              {r.signers.filter((s) => s.status === "signed").length} of {r.signers.length} signed · sent {formatDateTime(r.createdAt)}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-2 h-8 w-full cursor-pointer rounded-none border-navy text-[0.64rem] font-semibold text-navy hover:bg-navy hover:text-paper">
              <Link to={`/signatures/${r._id}`}>{r.status === "completed" ? "Open signed copy" : "View request"}</Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The signed copy                                                     */
/* ------------------------------------------------------------------ */

export type SignedCopySigner = {
  name: string;
  email: string | null;
  capacity: string;
  status: string;
  signedAt: number | null;
  signedName: string | null;
  signatureType: string | null;
  signatureData: string | null;
};

/**
 * The document as signed, on the letterhead, followed by the signature page and
 * the certificate. Prints cleanly to PDF.
 */
export function SignedCopy({
  request,
  signers,
}: {
  request: {
    documentRef: string;
    documentTitle: string;
    version: string;
    content: string;
    contentHash: string;
    status: string;
    createdBy: string;
    createdAt: number;
    completedAt: number | null;
  };
  signers: SignedCopySigner[];
}) {
  const complete = request.status === "completed";
  return (
    <article className="print-sheet relative overflow-hidden border border-border bg-white">
      <DocumentWatermark className="left-1/2 top-40 w-[55%] -translate-x-1/2 opacity-50" />
      <LetterheadHeader
        meta={
          <span>
            {request.documentRef} · Version {request.version}
            <br />
            {complete ? `Signed ${formatDateTime(request.completedAt ?? 0)}` : "Awaiting signatures"}
          </span>
        }
      />
      <div className="relative px-7 py-8 sm:px-10">
        <h1 className="font-display text-2xl font-bold text-navy">{request.documentTitle}</h1>
        <div className="mt-6">
          <DocMarkdown content={request.content} />
        </div>

        <section className="mt-10 break-inside-avoid border-t-2 border-navy pt-6">
          <p className="eyebrow text-[#1A8F52]">Signatures</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {signers.map((s, i) => (
              <div key={i} className="break-inside-avoid">
                <div className="flex h-20 items-end border-b border-navy/40 pb-1">
                  {s.status === "signed" ? (
                    <SignatureMark signatureType={s.signatureType} signatureData={s.signatureData} signedName={s.signedName} />
                  ) : (
                    <span className="text-[0.7rem] text-muted-foreground">{s.status === "declined" ? "Declined" : "Not yet signed"}</span>
                  )}
                </div>
                <p className="mt-2 font-display text-[0.8rem] font-semibold text-navy">{s.signedName ?? s.name}</p>
                {s.capacity && <p className="text-[0.68rem] text-muted-foreground">{s.capacity}</p>}
                {s.signedAt && <p className="text-[0.68rem] text-muted-foreground">Signed {formatDateTime(s.signedAt)}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 break-inside-avoid border border-border bg-paper p-5">
          <p className="eyebrow text-navy/60">Signature certificate</p>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[0.68rem] sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted-foreground">Document</dt>
            <dd className="text-navy">{request.documentTitle} ({request.documentRef}), version {request.version}</dd>
            <dt className="text-muted-foreground">Sent by</dt>
            <dd className="text-navy">{request.createdBy}, {formatDateTime(request.createdAt)}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="text-navy">{REQUEST_STATUS[request.status]?.label ?? request.status}{request.completedAt && complete ? `, ${formatDateTime(request.completedAt)}` : ""}</dd>
            <dt className="text-muted-foreground">Content fingerprint</dt>
            <dd className="break-all font-mono text-[0.62rem] text-navy">SHA-256 {request.contentHash}</dd>
          </dl>
          <table className="mt-4 w-full text-left text-[0.66rem]">
            <thead className="bg-navy text-paper">
              <tr>
                <th className="px-2 py-1.5 font-semibold">Signer</th>
                <th className="px-2 py-1.5 font-semibold">Email</th>
                <th className="px-2 py-1.5 font-semibold">Method</th>
                <th className="px-2 py-1.5 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {signers.map((s, i) => (
                <tr key={i}>
                  <td className="px-2 py-1.5 text-navy">{s.signedName ?? s.name}</td>
                  <td className="px-2 py-1.5 text-muted-foreground">{s.email ?? "—"}</td>
                  <td className="px-2 py-1.5 text-muted-foreground">{s.signatureType === "drawn" ? "Drawn signature" : s.signatureType === "typed" ? "Typed name" : "—"}</td>
                  <td className="px-2 py-1.5 text-muted-foreground">
                    {s.status === "signed" && s.signedAt ? `Signed ${formatDateTime(s.signedAt)}` : s.status === "declined" ? "Declined" : "Waiting"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[0.6rem] leading-5 text-muted-foreground">
            Each signer opened a private link sent to the email address above, confirmed they had read the document and agreed to sign it electronically. The fingerprint changes if a single character of the signed text changes, so this copy can be checked against the record in the Knowledge Hub.
          </p>
        </section>
      </div>
      <FooterBand label={`${request.documentRef} · Signed copy`} right={complete ? "Signed" : "Awaiting signatures"} />
    </article>
  );
}
