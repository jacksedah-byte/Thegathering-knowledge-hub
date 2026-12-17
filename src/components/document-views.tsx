/**
 * The library's card and board views.
 *
 * Cards give each record a visual identity: collection colour, file mark,
 * owner, tags and freshness. The board arranges the same records into
 * columns by status (the working pipeline) or by collection (the taxonomy),
 * and lets a role with publishing rights drag a record to a new status.
 */
import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowUpRight,
  BookOpen,
  CalendarRange,
  Copyright,
  FileSignature,
  FolderKanban,
  GripVertical,
  Handshake,
  LayoutTemplate,
  Lock,
  Megaphone,
  ScrollText,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  ClassificationBadge,
  FileTypeMark,
  StatusBadge,
} from "@/components/institutional";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CATEGORIES,
  categoryLabel,
  relativeTime,
  statusMeta,
} from "@/lib/taxonomy";
import type { DocumentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type Doc = DocumentItem & { _id: string };

/** A colour and icon for every collection, so a record is recognisable at a glance. */
export const CATEGORY_VISUALS: Record<string, { icon: LucideIcon; color: string }> = {
  onboarding: { icon: BookOpen, color: "#1A8F52" },
  governance: { icon: ShieldCheck, color: "#1F3954" },
  policies: { icon: ScrollText, color: "#8A5A2B" },
  operations: { icon: FolderKanban, color: "#3E6B8A" },
  contracts: { icon: FileSignature, color: "#6B4E8A" },
  finance: { icon: Wallet, color: "#A8761C" },
  events: { icon: CalendarRange, color: "#B0563A" },
  partnerships: { icon: Handshake, color: "#2F6F6B" },
  people: { icon: Users, color: "#4C7A3F" },
  communications: { icon: Megaphone, color: "#B03E63" },
  ip: { icon: Copyright, color: "#54607A" },
  templates: { icon: LayoutTemplate, color: "#7A6A3A" },
};

export function categoryVisual(slug: string) {
  return CATEGORY_VISUALS[slug] ?? { icon: LayoutTemplate, color: "#7A6A3A" };
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Records that work as a pipeline, in the order the register moves through them. */
export const BOARD_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "revision_requested",
  "approved",
  "published",
  "archived",
] as const;

const BOARD_STATUS_HINT: Record<string, string> = {
  draft: "Being written",
  submitted: "Waiting for a reviewer",
  under_review: "In review now",
  revision_requested: "Sent back for changes",
  approved: "Ready to publish",
  published: "Live in the library",
  archived: "Retained, not current",
};

function FavouriteStar({
  on,
  onToggle,
  className,
}: {
  on: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
      aria-label={on ? "Remove from favourites" : "Add to favourites"}
      aria-pressed={on}
      title={on ? "Remove from favourites" : "Add to favourites"}
      className={cn(
        "flex size-7 shrink-0 cursor-pointer items-center justify-center border border-transparent text-muted-foreground/50 transition-all duration-200 hover:border-border hover:bg-paper hover:text-navy",
        on && "text-[#C08A1E] hover:text-[#C08A1E]",
        className,
      )}
    >
      <Star className={cn("size-3.5 transition-transform duration-300", on && "fill-current scale-110")} />
    </button>
  );
}

/** One premium card for the grid view. */
export function DocumentCard({
  doc,
  index,
  checked,
  favourite,
  onToggle,
  onFavourite,
}: {
  doc: Doc;
  index: number;
  checked: boolean;
  favourite: boolean;
  onToggle: () => void;
  onFavourite?: () => void;
}) {
  const visual = categoryVisual(doc.category);
  const Icon = visual.icon;
  return (
    <article
      style={{
        animationDelay: `${Math.min(index, 16) * 0.035}s`,
        ["--cat" as string]: visual.color,
      }}
      className={cn(
        "hub-card hub-doc-card group relative flex flex-col overflow-hidden border-b border-r border-border bg-card",
        checked && "bg-[#33CC7A]/[0.06]",
      )}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] w-0 bg-[var(--cat)] transition-all duration-500 ease-out group-hover:w-full" />
      <Checkbox
        aria-label={`Select ${doc.title}`}
        checked={checked}
        onCheckedChange={onToggle}
        className="absolute left-2 top-2 z-20 size-3.5 bg-card opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 data-[state=checked]:opacity-100"
      />
      <Link
        to={`/documents/${doc._id}`}
        className="flex h-full flex-col justify-between p-5 pl-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy/30"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="flex size-9 items-center justify-center border border-border bg-paper transition-colors duration-300 group-hover:border-[var(--cat)]/40"
                style={{ color: visual.color }}
              >
                <Icon className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="font-mono text-[0.6rem] text-muted-foreground">{doc.ref}</span>
                <span className="text-[0.58rem] font-semibold uppercase tracking-[0.09em] text-muted-foreground/80">
                  {categoryLabel(doc.category, true)}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-0.5">
              {onFavourite && (
                <FavouriteStar on={favourite} onToggle={onFavourite} />
              )}
              <StatusBadge status={doc.status} />
            </div>
          </div>

          <h3 className="mt-4 font-display text-[0.9rem] font-semibold leading-5 text-deep-navy transition-colors group-hover:text-navy">
            {doc.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-[0.72rem] leading-5 text-muted-foreground">
            {doc.description}
          </p>

          {doc.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {doc.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="border border-border/80 bg-paper px-1.5 py-0.5 text-[0.56rem] font-medium text-navy/70"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-border pt-3">
          <span
            className="flex size-6 items-center justify-center rounded-full bg-navy/5 font-display text-[0.55rem] font-bold text-navy"
            title={doc.owner}
          >
            {initials(doc.owner)}
          </span>
          <span className="min-w-0 flex-1 truncate text-[0.62rem] text-muted-foreground">
            {doc.owner} · {relativeTime(doc.lastModifiedAt)}
          </span>
          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-navy" />
        </div>
      </Link>
    </article>
  );
}

/** One compact card inside a board column. */
function BoardCard({
  doc,
  index,
  favourite,
  onFavourite,
  canDrag,
  showStatus,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  doc: Doc;
  index: number;
  favourite: boolean;
  onFavourite?: () => void;
  canDrag: boolean;
  showStatus: boolean;
  onDragStart: (event: React.DragEvent) => void;
  onDragEnd: () => void;
  dragging: boolean;
}) {
  const visual = categoryVisual(doc.category);
  const Icon = visual.icon;
  return (
    <article
      draggable={canDrag}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      style={{ animationDelay: `${Math.min(index, 10) * 0.03}s`, ["--cat" as string]: visual.color }}
      className={cn(
        "hub-card hub-board-card group relative border border-border bg-card p-3",
        canDrag && "cursor-grab active:cursor-grabbing",
        dragging && "opacity-40",
      )}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-[2px] bg-[var(--cat)] opacity-70 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/documents/${doc._id}`}
          className="min-w-0 flex-1 outline-none focus-visible:underline"
        >
          <span className="flex items-center gap-1.5 font-mono text-[0.56rem] text-muted-foreground">
            <Icon className="size-3" style={{ color: visual.color }} />
            {doc.ref}
          </span>
          <span className="mt-1 block font-display text-[0.76rem] font-semibold leading-5 text-deep-navy group-hover:text-navy">
            {doc.title}
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-0.5">
          {onFavourite && <FavouriteStar on={favourite} onToggle={onFavourite} className="size-6" />}
          {canDrag && (
            <GripVertical className="size-3.5 text-muted-foreground/25 transition-colors group-hover:text-muted-foreground/60" />
          )}
        </div>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[0.64rem] leading-4 text-muted-foreground">
        {doc.description}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2">
        {showStatus ? (
          <StatusBadge status={doc.status} className="text-[0.52rem]" />
        ) : (
          <span className="inline-flex items-center gap-1 text-[0.56rem] font-semibold uppercase tracking-[0.06em] text-navy/60">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: visual.color }} />
            {categoryLabel(doc.category, true)}
          </span>
        )}
        {doc.classification !== "internal" && (
          <span
            className="inline-flex items-center gap-0.5 text-[0.52rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground"
            title={`${doc.classification} record`}
          >
            {doc.classification === "restricted" && <Lock className="size-2.5" />}
            {doc.classification}
          </span>
        )}
        <span className="ml-auto text-[0.54rem] text-muted-foreground/70">
          {relativeTime(doc.lastModifiedAt)}
        </span>
      </div>
    </article>
  );
}

/** The kanban board: columns by status or by collection. */
export function DocumentBoard({
  docs,
  groupBy,
  canMove,
  onMove,
  favouriteIds,
  onFavourite,
}: {
  docs: Doc[];
  groupBy: "status" | "category";
  canMove: boolean;
  onMove?: (documentId: string, status: string) => void;
  favouriteIds?: Set<string>;
  onFavourite?: (documentId: string) => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  const columns =
    groupBy === "status"
      ? BOARD_STATUSES.map((key) => ({
          key: key as string,
          label: statusMeta(key).label,
          hint: BOARD_STATUS_HINT[key] ?? "",
          color: key === "published" || key === "approved" ? "#2E9E63" : key === "revision_requested" ? "#C08A1E" : key === "archived" ? "#8A8478" : "#1F3954",
          rows: docs.filter((d) => d.status === key),
        }))
      : CATEGORIES.map((c) => ({
          key: c.slug as string,
          label: c.short,
          hint: c.description,
          color: categoryVisual(c.slug).color,
          rows: docs.filter((d) => d.category === c.slug),
        }));

  return (
    <div className="hub-board-scroll -mx-1 mt-4 overflow-x-auto px-1 pb-4">
      <div className="flex min-w-max snap-x snap-mandatory items-start gap-3">
        {columns.map((column, columnIndex) => {
          const droppable = groupBy === "status" && canMove;
          const active = overColumn === column.key;
          return (
            <section
              key={column.key}
              aria-label={`${column.label} column`}
              onDragOver={(event) => {
                if (!droppable) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOverColumn(column.key);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setOverColumn((current) => (current === column.key ? null : current));
                }
              }}
              onDrop={(event) => {
                if (!droppable) return;
                event.preventDefault();
                const id = event.dataTransfer.getData("text/document-id") || draggingId;
                setOverColumn(null);
                setDraggingId(null);
                if (id && onMove) onMove(id, column.key);
              }}
              style={{ animationDelay: `${Math.min(columnIndex, 8) * 0.04}s` }}
              className={cn(
                "hub-board-column flex w-[272px] shrink-0 snap-start flex-col border border-border bg-paper/50 transition-colors duration-200",
                active && "border-[#33CC7A] bg-[#33CC7A]/[0.06]",
              )}
            >
              <header className="flex items-start justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-display text-[0.7rem] font-semibold text-deep-navy">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: column.color }} />
                    <span className="truncate">{column.label}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[0.56rem] text-muted-foreground/80">{column.hint}</p>
                </div>
                <span className="shrink-0 border border-border bg-paper px-1.5 py-0.5 font-mono text-[0.58rem] tabular-nums text-navy">
                  {column.rows.length}
                </span>
              </header>
              <div className="flex min-h-[120px] flex-col gap-2 p-2">
                {column.rows.map((doc, index) => (
                  <BoardCard
                    key={doc._id}
                    doc={doc}
                    index={index}
                    favourite={favouriteIds?.has(doc._id) ?? false}
                    onFavourite={onFavourite ? () => onFavourite(doc._id) : undefined}
                    canDrag={droppable}
                    showStatus={groupBy === "category"}
                    dragging={draggingId === doc._id}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/document-id", doc._id);
                      event.dataTransfer.effectAllowed = "move";
                      setDraggingId(doc._id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOverColumn(null);
                    }}
                  />
                ))}
                {column.rows.length === 0 && (
                  <div
                    className={cn(
                      "flex flex-1 flex-col items-center justify-center gap-1 border border-dashed border-border/80 px-3 py-6 text-center",
                      active && "border-[#33CC7A]/60",
                    )}
                  >
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: column.color, opacity: 0.35 }} />
                    <p className="text-[0.6rem] text-muted-foreground/70">
                      {droppable ? "Drop a record here" : "No records"}
                    </p>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {groupBy === "status" && (
        <p className="mt-2 px-1 text-[0.6rem] text-muted-foreground/80">
          {canMove
            ? "Drag a card to another column to change its status. Every move is written to the audit trail."
            : "Columns follow the record's status. Ask an administrator to move a record."}
        </p>
      )}
    </div>
  );
}
