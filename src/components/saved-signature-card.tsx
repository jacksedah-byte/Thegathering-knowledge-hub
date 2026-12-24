import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { SignatureUpload } from "@/components/signature-upload";
import { Button } from "@/components/ui/button";
import type { InkResult } from "@/lib/signature-ink";
import { PenLine } from "lucide-react";

/** Profile: save your signature once (from a photo) and use it whenever you sign in the Hub. */
export function SavedSignatureCard({ name }: { name: string }) {
  const saved = useQuery(api.savedSignatures.mine);
  const save = useMutation(api.savedSignatures.save);
  const remove = useMutation(api.savedSignatures.remove);
  const [draft, setDraft] = useState<InkResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const showUpload = editing || saved === null;

  return (
    <section className="mt-5 border border-border bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
        <PenLine className="size-3.5 text-navy dark:text-green" />
        <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Your signature</h2>
        <span className="ml-auto text-[0.62rem] text-muted-foreground">Used when you sign documents in the Hub</span>
      </header>
      <div className="grid gap-5 p-4 md:grid-cols-[1.2fr_1fr]">
        {showUpload ? (
          <SignatureUpload value={draft} onChange={setDraft} name={name} />
        ) : saved ? (
          <div className="doc-surface flex h-40 flex-col justify-end border border-navy/30 bg-white px-5 pb-3">
            <div className="flex h-[92px] items-end">
              <img src={saved.image} alt="Your saved signature" className="max-h-[84px] max-w-full object-contain mix-blend-multiply" style={{ marginBottom: -10 }} />
            </div>
            <div className="border-t border-navy/70 pt-1 text-[0.66rem] text-muted-foreground">{name}</div>
          </div>
        ) : (
          <div className="h-40 animate-pulse bg-muted" />
        )}
        <div className="space-y-3 text-[0.74rem] leading-5 text-navy">
          <p>Sign your name on plain white paper with a dark pen and take a close, well-lit photo. The Hub removes the paper, shadows and specks and keeps only the ink, so it sits on the signature line like a real signature.</p>
          <p className="text-muted-foreground">Each time you sign, you still confirm the document and the date of signing is added then. Your signature is only visible on documents you have signed.</p>
          {showUpload ? (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!draft || busy}
                className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy"
                onClick={async () => {
                  if (!draft) return;
                  setBusy(true);
                  try {
                    await save({ image: draft.image, width: draft.width, height: draft.height });
                    toast.success("Signature saved.");
                    setDraft(null);
                    setEditing(false);
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "Could not save your signature.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Save signature
              </Button>
              {saved && (
                <Button variant="outline" className="cursor-pointer rounded-none text-[0.72rem]" onClick={() => { setDraft(null); setEditing(false); }}>
                  Cancel
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="cursor-pointer rounded-none text-[0.72rem]" onClick={() => setEditing(true)}>Replace</Button>
              <Button
                variant="ghost"
                className="cursor-pointer rounded-none text-[0.72rem] text-red-700"
                onClick={async () => {
                  await remove({});
                  toast.success("Saved signature removed.");
                }}
              >
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
