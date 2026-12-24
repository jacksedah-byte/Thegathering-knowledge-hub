import { useEffect, useMemo, useRef, useState } from "react";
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
import { autoValues, fieldsForSigner, fillFields, findFields, identityValues, isoToLong, longToIso, resolveSigningDates, todayLong, type MergeField } from "@/lib/merge-fields";
import { inputFor } from "@/lib/field-inputs";
import { ROLE_PACKS } from "@/lib/role-packs";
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
    return <img src={signatureData} alt={`Signature of ${signedName ?? "signer"}`} className="mix-blend-multiply h-16 max-w-[240px] object-contain object-left" />;
  }
  if (signedName) {
    return <span style={{ fontFamily: "\"Caveat\", cursive" }} className="block font-semibold text-[2rem] leading-none text-deep-navy">{signedName}</span>;
  }
  return <span className="block h-16" />;
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

type SignerDraft = { name: string; email: string; capacity: string; roleKey?: string; other?: boolean };

const ROLE_GROUPS = [...new Set(ROLE_PACKS.map((p) => p.group))];

export function SendForSignatureDialog({
  documentId,
  title,
  version,
  prefill,
  onClose,
}: {
  documentId: Id<"documents">;
  title: string;
  version: string;
  /** Details typed in the "Fill in" dialog, keyed by the blank's label. */
  prefill?: { label: string; value: string }[];
  onClose: () => void;
}) {
  const create = useMutation(api.signatures.create);
  const prepared = useQuery(api.signatures.prepare, { documentId });
  const [signers, setSigners] = useState<SignerDraft[]>([{ name: "", email: "", capacity: "" }]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  /** Only what the sender typed; everything else is worked out (today's date, the signer's name). */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const prefillApplied = useRef(false);

  const content = prepared?.content ?? "";
  const fields = useMemo(() => findFields(content), [content]);

  // Carry over details that are nobody's identity: an ID number, an address, a telephone number.
  // Names, emails and titles always follow what is typed in step 1, so a new signer never
  // inherits the person who was in an earlier copy of the document.
  useEffect(() => {
    if (prefillApplied.current || !prepared || !prefill?.length) return;
    prefillApplied.current = true;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const byName = new Map<string, string>();
    for (const f of fields) {
      if (f.party) continue;
      byName.set(norm(f.base), f.key);
      byName.set(norm(f.label), f.key);
    }
    const next: Record<string, string> = {};
    for (const p of prefill) {
      const key = byName.get(norm(p.label));
      if (key && p.value.trim() && !next[key]) next[key] = p.value.trim();
    }
    if (Object.keys(next).length) setTyped((t) => ({ ...next, ...t }));
  }, [prepared, fields, prefill]);
  // When each signer signed their NDA and their reference code, for start dates and codes.
  const ndaFacts = useQuery(api.signatures.personFacts, { emails: signers.map((s) => s.email).filter((e) => /@/.test(e)) }) ?? {};
  // Worked out afresh on every keystroke: today's date, each signer's name, email and role, and the sender's details.
  const auto = useMemo(
    () =>
      autoValues(fields, {
        signers: signers.map((s) => {
          const f = (ndaFacts as Record<string, { ndaSignedAt: number | null; code: string }>)[s.email.trim().toLowerCase()];
          return { name: s.name, email: s.email, title: s.capacity, ndaSignedAt: f?.ndaSignedAt ?? null, code: f?.code ?? "" };
        }),
        sender: { name: prepared?.senderName, title: prepared?.senderTitle },
      }),
    [fields, signers, prepared?.senderName, prepared?.senderTitle, ndaFacts],
  );
  // A person's own name, email and role come from the people in step 1, never
  // from typed text, so a signer's block can only show that signer's name.
  const identity = useMemo(
    () =>
      identityValues(fields, {
        signers: signers.map((s) => ({ name: s.name, email: s.email, title: s.capacity })),
        sender: { name: prepared?.senderName, title: prepared?.senderTitle },
      }),
    [fields, signers, prepared?.senderName, prepared?.senderTitle],
  );
  const values = useMemo(() => ({ ...auto, ...typed, ...identity }), [auto, typed, identity]);
  const preview = useMemo(
    () => resolveSigningDates(fillFields(content, values), signers.map((s) => ({ name: s.name, signedAt: null }))),
    [content, values, signers],
  );
  const open = fields.filter((f) => !(values[f.key] ?? "").trim()).length;
  /** Blanks grouped by whose column they are in, so a two-party signature block reads as two short forms. */
  const groups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, MergeField[]>();
    for (const f of fields) {
      const name = f.group ?? "Details in the text";
      if (!map.has(name)) { map.set(name, []); order.push(name); }
      map.get(name)!.push(f);
    }
    return order.map((name) => ({ name, fields: map.get(name)! }));
  }, [fields]);

  /** Forget anything typed over a signer's own details, so the blanks follow the person now entered. */
  function release(indexes: number[]) {
    const keys = new Set(indexes.flatMap((i) => fieldsForSigner(fields, i)));
    if (keys.size) setTyped((t) => Object.fromEntries(Object.entries(t).filter(([k]) => !keys.has(k))));
  }

  function update(i: number, patch: Partial<SignerDraft>) {
    setSigners((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    release([i]);
  }

  function remove(i: number) {
    setSigners((rows) => rows.filter((_, j) => j !== i));
    release(signers.map((_, j) => j).filter((j) => j >= i));
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-6xl gap-0 overflow-y-auto border-border bg-card p-0 sm:max-w-6xl">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Electronic signature</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Send for signature</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            “{title}”, version {version}. Add who is signing and fill in the details; the preview shows each one in its place as you type. The text is then frozen, so everyone signs exactly the same thing.
          </DialogDescription>
        </div>
        <form
          className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
          onSubmit={async (e) => {
            e.preventDefault();
            if (open > 0 && !window.confirm(`${open} ${open === 1 ? "detail is" : "details are"} still blank and will stay blank in the document. Send anyway?`)) return;
            setBusy(true);
            try {
              await create({
                documentId,
                signers: signers.map((s) => ({ name: s.name, email: s.email, capacity: s.capacity || undefined, roleKey: s.roleKey || undefined })),
                message: message || undefined,
                fields: Object.entries(values).filter(([, value]) => value.trim()).map(([key, value]) => ({ key, value })),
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
          <div className="space-y-6 px-6 py-5">
            <div className="space-y-3">
              <p className="eyebrow text-navy/60">1 · Who needs to sign</p>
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
                    <Label htmlFor={`signer-cap-${i}`} className="text-[0.62rem] text-navy/70">Signing as</Label>
                    <select
                      id={`signer-cap-${i}`}
                      value={s.other ? "__other" : s.roleKey ?? ""}
                      onChange={(e) => {
                        const key = e.target.value;
                        if (key === "__other") update(i, { other: true, roleKey: undefined, capacity: "" });
                        else update(i, { other: false, roleKey: key || undefined, capacity: ROLE_PACKS.find((p) => p.key === key)?.label ?? "" });
                      }}
                      className="h-9 w-full cursor-pointer rounded-none border border-input bg-card px-2 text-[0.74rem] text-foreground"
                    >
                      <option value="">Choose their role…</option>
                      {ROLE_GROUPS.map((g) => (
                        <optgroup key={g} label={g}>
                          {ROLE_PACKS.filter((p) => p.group === g).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                        </optgroup>
                      ))}
                      <option value="__other">Other (type it)</option>
                    </select>
                    {s.other && <Input aria-label="Signing as" placeholder="e.g. Guest speaker" value={s.capacity} onChange={(e) => update(i, { capacity: e.target.value })} className="mt-1 h-9 rounded-none bg-card" />}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={signers.length === 1}
                    aria-label={`Remove signer ${i + 1}`}
                    className="h-9 cursor-pointer rounded-none border-border px-3"
                    onClick={() => remove(i)}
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

            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="eyebrow text-navy/60">2 · Details in the document</p>
                {fields.length > 0 && (
                  <p className={cn("text-[0.64rem] font-semibold", open ? "text-amber-700" : "text-[#1A8F52]")}>
                    {open ? `${open} of ${fields.length} still blank` : `All ${fields.length} filled in`}
                  </p>
                )}
              </div>
              {prepared === undefined ? (
                <p className="text-[0.72rem] text-muted-foreground">Reading the document…</p>
              ) : fields.length === 0 ? (
                <p className="border-l-[3px] border-amber-500 bg-paper px-3 py-2 text-[0.72rem] leading-5 text-muted-foreground">
                  This document has no blanks for names or details, so the text stays exactly as the record has it. A name written into the record cannot be changed here: edit the record, or use a template that still has its blanks, then send again.
                </p>
              ) : (
                <>
                  <p className="text-[0.66rem] leading-5 text-muted-foreground">
                    Names, emails and roles follow the people you add in step 1, so each signature block shows that person and no one else. Your own details fill The Gathering & Co.'s side, and the date is today ({todayLong()}). Each signer's date of signing is added by itself when they sign. Change anything else that isn't right; a blank you leave empty stays blank.
                  </p>
                  <div className="max-h-[26rem] space-y-5 overflow-y-auto border border-border bg-paper p-3">
                    {groups.map((g) => (
                      <div key={g.name} className="space-y-2.5">
                        {groups.length > 1 && <p className="border-b border-border pb-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-navy/70">{g.name}</p>}
                        <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2">
                          {g.fields.map((f) => {
                            const isAuto = !(f.key in typed) && Boolean(auto[f.key]);
                            if (f.role === "signingDate" && isAuto && f.party?.who === "signer") {
                              const who = signers[f.party.index]?.name.trim() || `signer ${f.party.index + 1}`;
                              return (
                                <div key={f.key} className="space-y-1">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <Label className="text-[0.66rem] font-semibold text-navy">{f.label}</Label>
                                    <span className="shrink-0 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-[#1A8F52]">Automatic</span>
                                  </div>
                                  <p className="flex h-9 items-center border border-dashed border-border bg-card px-3 text-[0.72rem] text-muted-foreground">Added when {who} signs</p>
                                </div>
                              );
                            }
                            return (
                              <FieldControl
                                key={f.key}
                                field={f}
                                id={`merge-${f.key.replace(/[^a-z0-9]+/gi, "-")}`}
                                value={values[f.key] ?? ""}
                                filledForYou={isAuto}
                                locked={f.key in identity}
                                onChange={(v) => setTyped((t) => ({ ...t, [f.key]: v }))}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sig-message" className="eyebrow text-navy/60">3 · Message (optional)</Label>
              <Textarea id="sig-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" placeholder="A short note that goes in the email." />
            </div>
            <p className="text-[0.64rem] leading-5 text-muted-foreground">
              Each person gets a private link by email and doesn't need an account. When someone signs, it shows on your dashboard straight away; when everyone has signed, the signed copy and its certificate go to Signed documents.
            </p>
            <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
              <Button type="submit" disabled={busy || prepared === undefined} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
                <PenLine className="mr-2 size-3.5" /> Send for signature
              </Button>
              <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </div>

          <div className="border-t border-border bg-sand/40 px-6 py-5 lg:border-l lg:border-t-0">
            <p className="eyebrow text-navy/60">Preview · what they will sign</p>
            <div className="mt-3 max-h-[70vh] overflow-y-auto border border-border bg-white px-5 py-5">
              <h2 className="font-display text-lg font-bold text-navy">{title}</h2>
              <div className="mt-4 text-[0.78rem]">
                {content ? <DocMarkdown content={preview} /> : <p className="text-muted-foreground">Reading the document…</p>}
              </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const OTHER = "__other__";
const controlClass = "h-9 w-full rounded-none border border-input bg-card px-3 text-[0.78rem] text-deep-navy outline-none focus-visible:ring-2 focus-visible:ring-navy/40";

/** One blank, shown as the control that suits it: a date picker, a dropdown of choices, or a text box. */
function FieldControl({ field, id, value, filledForYou, locked = false, onChange }: { field: MergeField; id: string; value: string; filledForYou: boolean; locked?: boolean; onChange: (value: string) => void }) {
  const input = inputFor(field);
  const inOptions = input.options.includes(value);
  const [custom, setCustom] = useState(false);
  const showCustom = custom || (value !== "" && !inOptions);
  return (
    <div className={cn("space-y-1", input.type === "textarea" && "sm:col-span-2")}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} className="text-[0.66rem] font-semibold text-navy">
          {field.label}
          {field.count > 1 && <span className="font-normal text-muted-foreground"> · {field.count} places</span>}
        </Label>
        {locked ? (
          <span className="shrink-0 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-[#1A8F52]">From the signer</span>
        ) : filledForYou ? (
          <span className="shrink-0 text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-[#1A8F52]">Filled</span>
        ) : null}
      </div>
      {input.type === "select" ? (
        <>
          <select
            id={id}
            disabled={locked}
            className={cn(controlClass, locked && "cursor-not-allowed opacity-80")}
            value={showCustom ? OTHER : value}
            onChange={(e) => {
              if (e.target.value === OTHER) { setCustom(true); onChange(""); } else { setCustom(false); onChange(e.target.value); }
            }}
          >
            <option value="">Choose…</option>
            {input.options.map((o) => <option key={o} value={o}>{o}</option>)}
            <option value={OTHER}>Other (type it)…</option>
          </select>
          {showCustom && <Input aria-label={`${field.label}, other`} autoFocus={custom && value === ""} disabled={locked} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Type it here" className="h-9 rounded-none bg-card" />}
        </>
      ) : input.type === "date" ? (
        <input id={id} type="date" disabled={locked} className={cn(controlClass, locked && "opacity-80")} value={longToIso(value)} onChange={(e) => onChange(e.target.value ? isoToLong(e.target.value) : "")} />
      ) : input.type === "textarea" ? (
        <Textarea id={id} rows={2} disabled={locked} value={value} onChange={(e) => onChange(e.target.value)} className="rounded-none bg-card" />
      ) : (
        <Input id={id} type={input.type} placeholder={input.placeholder} disabled={locked} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-none bg-card" />
      )}
    </div>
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
    /** Set when an administrator corrected this copy after signing. */
    editedAt?: number | null;
    editedBy?: string | null;
    originalContentHash?: string | null;
  };
  signers: SignedCopySigner[];
}) {
  const complete = request.status === "completed";
  // A record saved before the text was frozen, or a failed read, can leave this empty.
  // The copy must still open, so show the signature page and the certificate.
  const content = typeof request.content === "string" ? request.content : "";
  return (
    <article className="print-sheet doc-surface relative overflow-hidden border border-border bg-white">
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
          {content ? (
            <DocMarkdown content={resolveSigningDates(content, signers)} />
          ) : (
            <p className="text-[0.8rem] leading-6 text-muted-foreground">
              The text of this copy is not stored. Open the record in the library to read it, or print this page for the signature certificate.
            </p>
          )}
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
            {request.originalContentHash && (
              <>
                <dt className="text-muted-foreground">Fingerprint of the signed text</dt>
                <dd className="break-all font-mono text-[0.62rem] text-navy">SHA-256 {request.originalContentHash}</dd>
              </>
            )}
          </dl>
          {request.editedAt && (
            <p className="mt-3 border-l-[3px] border-amber-500 bg-amber-50 px-3 py-2 text-[0.64rem] leading-5 text-amber-900">
              This copy was corrected by {request.editedBy ?? "an administrator"} on {formatDateTime(request.editedAt)}. A name, a role or the text changed after signing. Both fingerprints are shown above, and the correction is in the audit log.
            </p>
          )}
          <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[0.66rem]">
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
          </div>
          <p className="mt-3 text-[0.6rem] leading-5 text-muted-foreground">
            Each signer opened a private link sent to the email address above, confirmed they had read the document and agreed to sign it electronically. The fingerprint changes if a single character of the signed text changes, so this copy can be checked against the record in the Knowledge Hub.
          </p>
        </section>
      </div>
      <FooterBand label={`${request.documentRef} · Signed copy`} right={complete ? "Signed" : "Awaiting signatures"} />
    </article>
  );
}
