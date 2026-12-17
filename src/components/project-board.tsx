/**
 * The project archive as a working board: one column per lifecycle stage.
 * A member with contribute rights can drag a card to its next stage.
 */
import { useState } from "react";
import { Link } from "react-router";
import { CalendarDays, FolderKanban, GripVertical, MapPin } from "lucide-react";
import { OpenChip } from "@/components/institutional";
import { LIFECYCLES } from "@/lib/taxonomy";
import type { ProjectItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const STAGE_COLOUR: Record<string, string> = {
  Concept: "#8A8478",
  Proposed: "#C08A1E",
  Approved: "#2E9E63",
  Planning: "#3E6B8A",
  Active: "#1A8F52",
  Completed: "#1F3954",
  "On Hold": "#A8761C",
  Cancelled: "#B0563A",
};

const STAGE_HINT: Record<string, string> = {
  Concept: "An idea taking shape",
  Proposed: "Waiting for a decision",
  Approved: "Cleared to plan",
  Planning: "Being prepared",
  Active: "Running now",
  Completed: "Delivered and closed",
  "On Hold": "Paused for now",
  Cancelled: "Stopped",
};

export function ProjectBoard({
  projects,
  canMove,
  onMove,
}: {
  projects: ProjectItem[];
  canMove: boolean;
  onMove: (projectId: string, lifecycle: string) => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  return (
    <div className="hub-board-scroll -mx-1 mt-6 overflow-x-auto px-1 pb-4">
      <div className="flex min-w-max snap-x snap-mandatory items-start gap-3">
        {LIFECYCLES.map((stage, stageIndex) => {
          const rows = projects.filter((p) => p.lifecycle === stage);
          const active = overColumn === stage;
          const colour = STAGE_COLOUR[stage] ?? "#1F3954";
          return (
            <section
              key={stage}
              aria-label={`${stage} projects`}
              onDragOver={(event) => {
                if (!canMove) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOverColumn(stage);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setOverColumn((current) => (current === stage ? null : current));
                }
              }}
              onDrop={(event) => {
                if (!canMove) return;
                event.preventDefault();
                const id = event.dataTransfer.getData("text/project-id") || draggingId;
                setOverColumn(null);
                setDraggingId(null);
                if (id) onMove(id, stage);
              }}
              style={{ animationDelay: `${Math.min(stageIndex, 8) * 0.04}s` }}
              className={cn(
                "hub-board-column flex w-[272px] shrink-0 snap-start flex-col border border-border bg-paper/50 transition-colors duration-200",
                active && "border-[#33CC7A] bg-[#33CC7A]/[0.06]",
              )}
            >
              <header className="flex items-start justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-display text-[0.7rem] font-semibold text-deep-navy">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: colour }} />
                    <span className="truncate">{stage}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[0.56rem] text-muted-foreground/80">{STAGE_HINT[stage]}</p>
                </div>
                <span className="shrink-0 border border-border bg-paper px-1.5 py-0.5 font-mono text-[0.58rem] tabular-nums text-navy">
                  {rows.length}
                </span>
              </header>
              <div className="flex min-h-[120px] flex-col gap-2 p-2">
                {rows.map((project, index) => (
                  <article
                    key={project._id}
                    draggable={canMove}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/project-id", project._id);
                      event.dataTransfer.effectAllowed = "move";
                      setDraggingId(project._id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOverColumn(null);
                    }}
                    style={{ animationDelay: `${Math.min(index, 10) * 0.03}s`, ["--cat" as string]: colour }}
                    className={cn(
                      "hub-card hub-board-card group relative border border-border bg-card p-3",
                      canMove && "cursor-grab active:cursor-grabbing",
                      draggingId === project._id && "opacity-40",
                    )}
                  >
                    <span aria-hidden className="absolute inset-y-0 left-0 w-[2px] bg-[var(--cat)] opacity-70 transition-opacity group-hover:opacity-100" />
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/projects/${project._id}`} className="min-w-0 flex-1">
                        <span className="block font-display text-[0.76rem] font-semibold leading-5 text-deep-navy group-hover:text-navy">
                          {project.name}
                        </span>
                        <span className="mt-0.5 block font-display text-[0.54rem] uppercase tracking-[0.1em] text-navy/50">
                          {project.programmeType}
                        </span>
                      </Link>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <OpenChip />
                        {canMove && <GripVertical className="size-3.5 text-muted-foreground/25 group-hover:text-muted-foreground/60" />}
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 border-t border-border/70 pt-2 text-[0.56rem] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="size-2.5" /> {project.year || "Undated"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FolderKanban className="size-2.5" /> {project.documentCount}
                      </span>
                      {project.location && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin className="size-2.5 shrink-0" />
                          <span className="truncate">{project.location}</span>
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1 flex-1 bg-border">
                        <div
                          className={cn("h-1 transition-all duration-500", project.archiveComplete ? "bg-green" : "bg-navy")}
                          style={{ width: `${project.archiveProgress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[0.52rem] tabular-nums text-muted-foreground">
                        {project.archiveProgress}%
                      </span>
                    </div>
                  </article>
                ))}
                {rows.length === 0 && (
                  <div
                    className={cn(
                      "flex flex-1 flex-col items-center justify-center gap-1 border border-dashed border-border/80 px-3 py-6 text-center",
                      active && "border-[#33CC7A]/60",
                    )}
                  >
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: colour, opacity: 0.35 }} />
                    <p className="text-[0.6rem] text-muted-foreground/70">
                      {canMove ? "Drop a project here" : "No projects"}
                    </p>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-[0.6rem] text-muted-foreground/80">
        {canMove
          ? "Drag a project card to move it through its lifecycle. Every change is written to the audit trail."
          : "Columns follow each project's lifecycle stage."}
      </p>
    </div>
  );
}
