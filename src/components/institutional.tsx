import type { ReactNode } from "react";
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
    <header
      data-tour="page-header"
      className={cn(
        "flex flex-col gap-5 border-b border-border pb-7 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className="max-w-3xl">
        {eyebrow && <p className="eyebrow font-bold text-[#1A8F52]">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl leading-[1.1] font-bold tracking-tight text-navy sm:text-[2.35rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div data-tour="page-actions" className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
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
      <h2 className="eyebrow text-navy/60">{children}</h2>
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
    <div className="flex flex-col items-center justify-center border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-full border border-border bg-paper text-navy/60">
        {icon ?? <FileText className="size-5" />}
      </div>
      <p className="font-display text-sm font-semibold text-deep-navy">{title}</p>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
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
    <div className="border-t border-border pt-4">
      <p className="eyebrow text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-[1.9rem] leading-none font-semibold tracking-tight",
          tone === "green"
            ? "text-navy"
            : tone === "navy"
              ? "text-deep-navy"
              : "text-ink",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-2 text-[0.72rem] text-muted-foreground">{hint}</p>}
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
        "inline-flex h-7 shrink-0 items-center border border-navy/30 bg-card px-2.5 font-display text-[0.6rem] font-semibold text-navy transition-colors group-hover:border-navy group-hover:bg-navy group-hover:text-paper",
        className,
      )}
    >
      {label}
    </span>
  );
}
