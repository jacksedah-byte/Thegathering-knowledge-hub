import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { LogoHorizontal } from "@/components/brand";
import { SignaturePad, SignedCopy } from "@/components/signatures";
import { SignatureUpload } from "@/components/signature-upload";
import type { InkResult } from "@/lib/signature-ink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { CheckCircle2, Loader2, Printer, XCircle } from "lucide-react";

/** Public signing page, reached from the private link in a signer's email. No account needed. */
export default function SignPage() {
  const { token = "" } = useParams<{ token: string }>();
  const data = useQuery(api.signing.forToken, { token });
  const markViewed = useMutation(api.signing.markViewed);
  const sign = useMutation(api.signing.sign);
  const decline = useMutation(api.signing.decline);

  const [mode, setMode] = useState<"draw" | "type" | "upload" | "saved">("draw");
  const [drawn, setDrawn] = useState("");
  const [uploaded, setUploaded] = useState<InkResult | null>(null);
  // A member signed in to the Hub with a saved signature can use it in one click.
  const saved = useQuery(api.savedSignatures.mine);
  const savedFits = !!saved && !!data && saved.email === data.me.email.trim().toLowerCase();
  useEffect(() => {
    if (savedFits) setMode((m) => (m === "draw" ? "saved" : m));
  }, [savedFits]);
  const image = mode === "draw" ? drawn : mode === "upload" ? uploaded?.image ?? "" : mode === "saved" ? saved?.image ?? "" : "";
  const [nameDraft, setName] = useState<string | null>(null);
  const name = nameDraft ?? data?.me.name ?? "";
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  const pendingForMe = data?.me.status === "pending";
  useEffect(() => {
    if (pendingForMe) void markViewed({ token });
  }, [pendingForMe, markViewed, token]);

  if (data === undefined) {
    return <Shell><div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-navy" /></div></Shell>;
  }
  if (data === null) {
    return (
      <Shell>
        <div className="mx-auto max-w-lg py-20 text-center">
          <p className="font-display text-lg font-bold text-navy">This signing link isn't valid</p>
          <p className="mt-2 text-sm text-muted-foreground">Check you opened the whole link from your email. If it still doesn't work, reply to the email or write to hello@thegatheringandco.online.</p>
        </div>
      </Shell>
    );
  }

  const { request, me, signers } = data;
  const open = request.status === "pending" && me.status === "pending";

  return (
    <Shell>
      <div className="no-print mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        <p className="eyebrow font-bold text-[#1A8F52]">Signature request</p>
        <h1 className="mt-2 text-2xl font-bold text-navy sm:text-3xl">{request.documentTitle}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {request.createdBy} of The Gathering &amp; Co. sent this to {me.name} ({me.email}) on {formatDateTime(request.createdAt)}.
          {request.message ? ` “${request.message}”` : ""}
        </p>

        <StatusBanner status={request.status} myStatus={me.status} signedAt={me.signedAt} signers={signers} />
      </div>

      <div className="mx-auto mt-6 max-w-4xl px-4 sm:px-6">
        <SignedCopy
          request={request}
          signers={signers}
        />
      </div>

      {open && (
        <section className="no-print mx-auto mt-8 max-w-4xl px-4 pb-16 sm:px-6">
          <div className="border-t-[3px] border-green bg-card p-6 shadow-sm sm:p-8">
            <p className="eyebrow text-[#1A8F52]">Your signature</p>
            <h2 className="mt-1 text-xl font-bold text-navy">Sign this document</h2>
            <p className="mt-2 text-[0.8rem] leading-6 text-muted-foreground">Read the whole document above first. Then draw your signature, upload a photo of it, or type your name.</p>

            <div className="mt-5 inline-flex border border-border" role="tablist" aria-label="How to sign">
              {([...(savedFits ? ["saved"] : []), "draw", "upload", "type"] as const as ("draw" | "type" | "upload" | "saved")[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={cn("cursor-pointer px-4 py-2 font-display text-[0.72rem] font-semibold", mode === m ? "bg-navy text-paper" : "bg-card text-navy hover:bg-muted")}
                >
                  {m === "saved" ? "Use my saved signature" : m === "draw" ? "Draw" : m === "upload" ? "Upload a photo" : "Type my name"}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-5 md:grid-cols-[1.3fr_1fr]">
              <div>
                {mode === "draw" ? (
                  <SignaturePad onChange={setDrawn} />
                ) : mode === "upload" ? (
                  <SignatureUpload value={uploaded} onChange={setUploaded} name={name} />
                ) : mode === "saved" && saved ? (
                  <div className="doc-surface flex h-40 flex-col justify-end border border-navy/30 bg-white px-5 pb-3">
                    <div className="flex h-[92px] items-end"><img src={saved.image} alt="Your saved signature" className="max-h-[84px] max-w-full object-contain mix-blend-multiply" style={{ marginBottom: -10 }} /></div>
                    <div className="border-t border-navy/70 pt-1 text-[0.66rem] text-muted-foreground">{name} · saved signature</div>
                  </div>
                ) : (
                  <div className="doc-surface flex h-40 items-center border border-navy/30 bg-white px-5">
                    <span style={{ fontFamily: "\"Caveat\", cursive" }} className="truncate font-semibold text-[2.6rem] text-deep-navy">{name || "Your name"}</span>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sign-name" className="eyebrow text-navy/60">Full name</Label>
                  <Input id="sign-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" />
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-[0.74rem] leading-5 text-navy">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#1F3954]" />
                  I have read this document, and I agree to sign it electronically. My electronic signature has the same intent as my handwritten one.
                </label>
                <Button
                  disabled={busy || !agree || name.trim().length < 2 || (mode !== "type" && !image)}
                  className="h-11 w-full cursor-pointer rounded-none bg-navy font-display text-[0.8rem] font-semibold text-paper hover:bg-deep-navy"
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res = await sign({
                        token,
                        signedName: name,
                        // A drawn, uploaded or saved signature is stored the same way: ink on a transparent background.
                        signatureType: mode === "type" ? "typed" : "drawn",
                        signatureData: mode === "type" ? undefined : image,
                        agree,
                        userAgent: navigator.userAgent,
                      });
                      toast.success(res.completed ? "Signed. Everyone has now signed." : "Signed. Thank you.");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Could not sign.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Sign the document
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full cursor-pointer rounded-none border-destructive/40 text-[0.72rem] text-destructive hover:bg-destructive/5"
                  onClick={() => setDeclining((d) => !d)}
                >
                  I don't want to sign
                </Button>
                {declining && (
                  <div className="space-y-2 border border-destructive/30 bg-destructive/5 p-3">
                    <Label htmlFor="decline-reason" className="text-[0.66rem] text-navy">Tell the sender why (optional)</Label>
                    <Textarea id="decline-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-none bg-card" />
                    <Button
                      disabled={busy}
                      className="h-9 w-full cursor-pointer rounded-none bg-destructive text-[0.72rem] text-white hover:bg-destructive/90"
                      onClick={async () => {
                        setBusy(true);
                        try { await decline({ token, reason: reason || undefined }); toast.success("You declined. The sender has been told."); }
                        catch (e) { toast.error(e instanceof Error ? e.message : "Could not decline."); }
                        finally { setBusy(false); }
                      }}
                    >
                      Decline to sign
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
      {!open && <div className="pb-16" />}
    </Shell>
  );
}

function StatusBanner({
  status,
  myStatus,
  signedAt,
  signers,
}: {
  status: string;
  myStatus: string;
  signedAt: number | null;
  signers: { status: string }[];
}) {
  const signed = signers.filter((s) => s.status === "signed").length;
  if (status === "completed") {
    return (
      <div className="mt-5 flex flex-col gap-3 border border-[#1A8F52]/30 bg-[#33CC7A]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#1A8F52]"><CheckCircle2 className="size-4" /> Everyone has signed. This is the signed copy.</p>
        <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={() => window.print()}>
          <Printer className="mr-2 size-4" /> Print or save as PDF
        </Button>
      </div>
    );
  }
  if (myStatus === "signed") {
    return (
      <p className="mt-5 flex items-center gap-2 border border-[#1A8F52]/30 bg-[#33CC7A]/10 p-4 text-sm font-semibold text-[#1A8F52]">
        <CheckCircle2 className="size-4" /> You signed {signedAt ? formatDateTime(signedAt) : ""}. {signed} of {signers.length} have signed; we'll email you the signed copy when everyone has.
      </p>
    );
  }
  if (status === "declined" || status === "cancelled" || myStatus === "declined") {
    return (
      <p className="mt-5 flex items-center gap-2 border border-destructive/30 bg-destructive/5 p-4 text-sm font-semibold text-destructive">
        <XCircle className="size-4" /> This request is closed ({myStatus === "declined" ? "you declined" : status}). Nothing more is needed from you.
      </p>
    );
  }
  return (
    <p className="mt-5 border border-border bg-card p-4 text-[0.8rem] text-muted-foreground">
      {signed} of {signers.length} {signers.length === 1 ? "person has" : "people have"} signed so far. Your signature box is at the end of the document.
    </p>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="no-print border-b-[3px] border-green bg-navy">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <LogoHorizontal variant="light" compact />
          <span className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-paper/70">Secure signing</span>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
