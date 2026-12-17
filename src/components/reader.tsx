/** Reading view for long documents: a progress line, reading time and comfort controls. */
import { useEffect, useState, type RefObject } from "react";
import { Clock, Maximize2, Minimize2, Minus, Plus, Printer } from "lucide-react";
import { cn } from "@/lib/utils";

/** Words and rough reading time for a document body. */
export function readingStats(content: string) {
  const words = (typeof content === "string" ? content : "")
    .replace(/[#>*_`|]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.round(words / 220)) };
}

/** A thin line across the top of the screen that follows the reading position. */
export function ReaderProgress({ target }: { target: RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const node = target.current;
    if (!node) return;
    function measure() {
      const rect = node!.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const seen = -rect.top + window.innerHeight * 0.25;
      setProgress(total > 60 ? Math.min(100, Math.max(0, Math.round((seen / total) * 100))) : 0);
    }
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [target]);

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent" aria-hidden>
      <div
        className="h-full bg-green transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

/** The bar above the page: how long it takes to read, and how to make it easier. */
export function ReaderBar({
  content,
  size,
  onSize,
  focus,
  onFocus,
  onPrint,
}: {
  content: string;
  size: number;
  onSize: (size: number) => void;
  focus: boolean;
  onFocus: () => void;
  onPrint: () => void;
}) {
  const { words, minutes } = readingStats(content);
  const step = (delta: number) => {
    const next = Math.min(1.25, Math.max(0.9, Math.round((size + delta) * 100) / 100));
    onSize(next);
  };
  return (
    <div className="no-print sticky top-[57px] z-30 mt-5 flex flex-wrap items-center justify-between gap-2 border border-border bg-card/95 px-3 py-2 backdrop-blur">
      <p className="inline-flex items-center gap-1.5 font-display text-[0.64rem] uppercase tracking-[0.1em] text-muted-foreground">
        <Clock className="size-3.5 text-green-dark" />
        {minutes} min read · {words.toLocaleString()} words
      </p>
      <div className="flex items-center gap-1">
        <span className="mr-1 font-display text-[0.58rem] uppercase tracking-[0.12em] text-muted-foreground">Text</span>
        <button
          type="button"
          aria-label="Smaller text"
          onClick={() => step(-0.1)}
          disabled={size <= 0.9}
          className="inline-flex size-7 cursor-pointer items-center justify-center border border-border text-navy transition-colors hover:border-navy/40 hover:bg-paper disabled:cursor-default disabled:opacity-40"
        >
          <Minus className="size-3" />
        </button>
        <button
          type="button"
          aria-label="Larger text"
          onClick={() => step(0.1)}
          disabled={size >= 1.25}
          className="inline-flex size-7 cursor-pointer items-center justify-center border border-border text-navy transition-colors hover:border-navy/40 hover:bg-paper disabled:cursor-default disabled:opacity-40"
        >
          <Plus className="size-3" />
        </button>
        <button
          type="button"
          onClick={onFocus}
          aria-pressed={focus}
          className={cn(
            "ml-2 inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2 font-display text-[0.6rem] uppercase tracking-[0.1em] transition-colors",
            focus
              ? "border-green bg-green/10 text-deep-navy"
              : "border-border text-muted-foreground hover:border-navy/40 hover:text-navy",
          )}
        >
          {focus ? <Minimize2 className="size-3" /> : <Maximize2 className="size-3" />}
          {focus ? "Exit focus" : "Focus"}
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 border border-border px-2 font-display text-[0.6rem] uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:border-navy/40 hover:text-navy"
        >
          <Printer className="size-3" /> Print
        </button>
      </div>
    </div>
  );
}
