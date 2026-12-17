import type { ReactNode } from "react";
import { motion } from "motion/react";
import { GlowingEffect } from "@/components/velora/glowing-effect";
import { NumberTicker } from "@/components/velora/number-ticker";
import {
  Archive,
  FileSpreadsheet,
  FileText,
  FileType2,
  Image as ImageIcon,
  Lock,
  Presentation,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CLASSIFICATIONS, categoryLabel, statusMeta } from "@/lib/taxonomy";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const meta = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-display text-[0.62rem] font-semibold tracking-[0.06em] uppercase",
        meta.className,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function ClassificationBadge({
  classification,
  className,
}: {
  classification: string;
  className?: string;
}) {
  const meta =
    CLASSIFICATIONS[classification as keyof typeof CLASSIFICATIONS] ??
    CLASSIFICATIONS.internal;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-display text-[0.6rem] font-semibold tracking-[0.08em] uppercase",
        meta.className,
        className,
      )}
      title={meta.description}
    >
      {classification === "restricted" && <Lock className="size-2.5" />}
      {meta.label}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border border-chart-3/50 bg-chart-3/10 px-1.5 py-0.5 font-display text-[0.58rem] font-semibold tracking-[0.1em] uppercase text-ink",
        className,
      )}
      title="This record contains sample content for demonstration and must be replaced before operational use."
    >
      Demonstration data
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <motion.header
      data-tour="page-header"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
      className={cn(
        "hub-plate relative overflow-hidden border-t-[3px] border-t-green px-5 py-7 sm:px-7 sm:py-8",
        className,
      )}
    >
      <span
        aria-hidden
        className="hub-grid pointer-events-none absolute inset-0 opacity-60"
      />
      <img
        aria-hidden="true"
        alt=""
        src="/brand/watermark-circle-on-dark.svg"
        className="pointer-events-none absolute -right-14 -top-24 w-64 select-none opacity-25 sm:w-80"
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="eyebrow inline-flex items-center gap-2 text-green">
              <span className="size-1.5 rounded-full bg-green" />
              {eyebrow}
            </p>
          )}
          <h1 className="mt-3 text-balance text-[2.05rem] leading-[1.05] font-bold tracking-[-0.022em] text-[#faf5f0] sm:text-[2.5rem]">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-2xl text-pretty text-sm leading-6 text-[#faf5f0]/65">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div data-tour="page-actions" className="flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </motion.header>
  );
}

export function SectionLabel({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="eyebrow flex items-center gap-2 text-navy/60">
        <span aria-hidden className="h-3 w-[2px] bg-green" />
        {children}
      </h2>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.5] [background-image:linear-gradient(to_right,rgba(227,216,203,0.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(227,216,203,0.55)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,#000,transparent_78%)]"
      />
      <div className="relative mb-4 flex size-11 items-center justify-center rounded-full border border-border bg-paper text-navy/60">
        {icon ?? <FileText className="size-5" />}
      </div>
      <p className="relative font-display text-sm font-semibold text-deep-navy">{title}</p>
      {description && (
        <p className="relative mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "green" | "navy";
}) {
  return (
    <div
      className={cn(
        "hub-surface group relative overflow-hidden border-white/10 bg-[linear-gradient(155deg,#112236_0%,#182f45_58%,#1f3954_100%)] p-4",
        tone === "green" && "border-[#33cc7a]/45",
        tone === "navy" && "border-white/20",
      )}
    >
      <GlowingEffect proximity={54} spread={46} borderWidth={1} />
      <span
                  aria-hidden
          className={cn(
            "absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[#33cc7a] transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-x-100",
            tone === "green" && "scale-x-100",
          )}
      />
      <p className="eyebrow text-[#faf5f0]/55">{label}</p>
      <p
        className={cn(
          "mt-2.5 font-display text-[2rem] leading-none font-semibold tracking-tight tabular-nums",
          tone === "green" ? "text-[#33cc7a]" : "text-[#faf5f0]",
        )}
      >
        {typeof value === "number" ? <NumberTicker value={value} /> : value}
      </p>
      {hint && (
        <p className="mt-2 text-[0.72rem] leading-5 text-[#faf5f0]/45">{hint}</p>
      )}
    </div>
  );
}

export function FileTypeMark({
  format,
  className,
}: {
  format: string;
  className?: string;
}) {
  const value = format.toUpperCase();
  const base = "flex items-center justify-center border border-border bg-paper text-navy";
  if (["XLSX", "XLS", "CSV"].includes(value)) {
    return (
      <span className={cn(base, "size-9", className)}>
        <FileSpreadsheet className="size-4" />
      </span>
    );
  }
  if (["PPTX", "PPT"].includes(value)) {
    return (
      <span className={cn(base, "size-9", className)}>
        <Presentation className="size-4" />
      </span>
    );
  }
  if (["PNG", "JPG", "JPEG", "WEBP", "SVG"].includes(value)) {
    return (
      <span className={cn(base, "size-9", className)}>
        <ImageIcon className="size-4" />
      </span>
    );
  }
  if (["PDF"].includes(value)) {
    return (
      <span className={cn(base, "size-9", className)}>
        <FileType2 className="size-4" />
      </span>
    );
  }
  return (
    <span className={cn(base, "size-9", className)}>
      <FileText className="size-4" />
    </span>
  );
}

export function CategoryLabel({ category }: { category: string }) {
  return <span>{categoryLabel(category, true)}</span>;
}

export function ArchivedMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-display text-[0.62rem] font-semibold tracking-[0.08em] uppercase text-muted-foreground",
        className,
      )}
    >
      <Archive className="size-3" /> Archived
    </span>
  );
}

/** Class for a link that should look and act like a secondary button. */
export const linkButtonClass =
  "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 border border-navy bg-card px-3 font-display text-[0.66rem] font-semibold text-navy transition-colors hover:bg-navy hover:text-paper";

/**
 * The visible "Open" button on a clickable row or card. The whole row is the
 * link; this shows where to click. Put `group` on the row.
 */
export function OpenChip({ label = "Open", className }: { label?: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-7 shrink-0 items-center border border-navy/30 bg-card px-2.5 font-display text-[0.6rem] font-semibold text-navy transition-all duration-300 group-hover:border-navy group-hover:bg-navy group-hover:text-paper group-hover:tracking-[0.04em]",
        className,
      )}
    >
      {label}
    </span>
  );
}
