import { useRef, useState } from "react";
import { signatureFromPhoto, type InkResult } from "@/lib/signature-ink";
import { cn } from "@/lib/utils";
import { ImageUp, Loader2, RotateCcw } from "lucide-react";

/**
 * Upload a photo of a signature on paper. The photo is cleaned to ink on a
 * transparent background and shown on a signature line, exactly as it will sit
 * on documents.
 */
export function SignatureUpload({
  value,
  onChange,
  name,
  className,
}: {
  value: InkResult | null;
  onChange: (v: InkResult | null) => void;
  name?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!/^image\//.test(file.type)) return setError("Choose a photo (JPG, PNG or HEIC from your phone).");
    if (file.size > 25 * 1024 * 1024) return setError("That photo is over 25 MB. Choose a smaller one.");
    setBusy(true);
    try {
      onChange(await signatureFromPhoto(file));
    } catch (e) {
      onChange(null);
      setError(e instanceof Error ? e.message : "Could not read that photo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className="doc-surface relative flex h-40 flex-col justify-end border border-navy/30 bg-white px-5 pb-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void pick(e.dataTransfer.files?.[0]);
        }}
      >
        {value ? (
          <div className="flex h-[92px] items-end">
            {/* Ink on a transparent background; multiply keeps it looking like ink on the page. */}
            <img src={value.image} alt="Your signature" className="max-h-[84px] max-w-full object-contain mix-blend-multiply" style={{ marginBottom: -10 }} />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1.5 text-navy/70 hover:text-navy"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImageUp className="size-5" />}
            <span className="font-display text-[0.75rem] font-semibold">{busy ? "Cleaning up your signature…" : "Upload a photo of your signature"}</span>
            <span className="text-[0.68rem] text-muted-foreground">Sign on plain white paper in dark ink, then photograph it close up.</span>
          </button>
        )}
        <div className="border-t border-navy/70 pt-1 text-[0.66rem] text-muted-foreground">{name || "Signature"}</div>
      </div>
      {value && (
        <div className="flex items-center justify-between text-[0.7rem] text-muted-foreground">
          <span>Background removed. This is how it will sit on documents.</span>
          <button type="button" onClick={() => input.current?.click()} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-navy hover:underline">
            <RotateCcw className="size-3" /> Use another photo
          </button>
        </div>
      )}
      {error && <p className="text-[0.72rem] text-red-700" role="alert">{error}</p>}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
    </div>
  );
}
