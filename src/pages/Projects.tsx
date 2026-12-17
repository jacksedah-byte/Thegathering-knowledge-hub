import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader, SectionLabel, OpenChip } from "@/components/institutional";
import { ProjectBoard } from "@/components/project-board";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CalendarDays,
  Columns3,
  FolderKanban,
  LayoutGrid,
  Loader2,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import { LIFECYCLES } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

const lifecycleStyle: Record<string, string> = {
  Active: "border-green/50 bg-green/10 text-navy",
  Planning: "border-navy/25 bg-navy/10 text-navy",
  Concept: "border-border bg-muted text-muted-foreground",
  Proposed: "border-chart-3/40 bg-chart-3/10 text-ink",
  Approved: "border-green/40 bg-green/5 text-navy",
  Completed: "border-border bg-secondary text-navy",
  "On Hold": "border-chart-3/40 bg-chart-3/5 text-ink",
  Cancelled: "border-destructive/30 bg-destructive/5 text-destructive",
};

const CONTRIBUTOR_ROLES = ["admin", "ceo", "ops", "lead", "manager", "collaborator", "finance", "comms", "partnerships"];

export default function ProjectsPage() {
  const projects = useQuery(api.projects.list);
  const [filter, setFilter] = useState("All");
  const [view, setView] = useState<"grid" | "board">(() => {
    try {
      return window.localStorage.getItem("hub:projects-view") === "board" ? "board" : "grid";
    } catch {
      return "grid";
    }
  });
  const { user } = useAuth();
  const canMove = CONTRIBUTOR_ROLES.includes(user?.role ?? "");
  const updateLifecycle = useMutation(api.projects.updateLifecycle);

  function chooseView(next: "grid" | "board") {
    setView(next);
    try {
      window.localStorage.setItem("hub:projects-view", next);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
  }

  async function moveProject(projectId: string, lifecycle: string) {
    try {
      await updateLifecycle({ projectId: projectId as never, lifecycle });
      toast.success(`Moved to ${lifecycle}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not move the project.");
    }
  }

  const filtered = (projects ?? []).filter(
    (p) => filter === "All" || p.lifecycle === filter,
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Collection 4.5 · Events, experiences & project archives"
        title="Projects and event archives"
        description="Each platform, edition and commissioned experience has its own documentation space: concept and planning, partnerships, finance, production, communications and post-event material. Future editions are separate records."
        actions={<CreateProjectDialog />}
      />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by lifecycle">
          {["All", ...LIFECYCLES].map((lifecycle) => (
            <button
              key={lifecycle}
              type="button"
              onClick={() => setFilter(lifecycle)}
              className={cn(
                "border px-2.5 py-1.5 font-display text-[0.64rem] font-medium transition-colors",
                filter === lifecycle
                  ? "border-deep-navy bg-deep-navy text-paper"
                  : "border-border bg-card text-muted-foreground hover:text-navy",
              )}
            >
              {lifecycle}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <p className="text-[0.68rem] text-muted-foreground">
            {filtered.length} archive{filtered.length === 1 ? "" : "s"} ·{" "}
            {filtered.filter((p) => p.archiveComplete).length} complete
          </p>
          <div className="flex border border-border" role="group" aria-label="Choose a view">
            {([
              ["grid", "Cards", LayoutGrid],
              ["board", "Board", Columns3],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => chooseView(key)}
                aria-label={`${label} view`}
                aria-pressed={view === key}
                title={`${label} view`}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 font-display text-[0.62rem] font-semibold transition-colors",
                  view === key ? "bg-deep-navy text-paper" : "bg-card text-navy hover:bg-paper",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!projects ? (
        <div className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse bg-card" />
          ))}
        </div>
      ) : view === "board" ? (
        <ProjectBoard projects={filtered} canMove={canMove} onMove={moveProject} />
      ) : (
        <div className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <Link
              key={project._id}
              to={`/projects/${project._id}`}
              className="hub-card group flex flex-col justify-between bg-card p-6 transition-colors hover:bg-paper"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "border px-2 py-0.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.1em]",
                      lifecycleStyle[project.lifecycle] ??
                        "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {project.lifecycle}
                  </span>
                  <OpenChip />
                </div>
                <h2 className="mt-4 font-display text-[1.05rem] font-semibold leading-6 text-deep-navy">
                  {project.name}
                </h2>
                <p className="mt-1 font-display text-[0.62rem] uppercase tracking-[0.1em] text-navy/50">
                  {project.programmeType}
                </p>
                <p className="mt-3 line-clamp-3 text-[0.74rem] leading-6 text-muted-foreground">
                  {project.description}
                </p>
              </div>

              <div className="mt-5">
                <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-[0.64rem] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3" /> {project.year || "Undated"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FolderKanban className="size-3" /> {project.documentCount} records
                  </span>
                  {project.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3" /> {project.location}
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[0.6rem] text-muted-foreground">
                    <span>Archive completion</span>
                    <span className="font-display font-medium text-navy">
                      {project.archiveProgress}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full bg-border">
                    <div
                      className={cn(
                        "h-1 transition-all",
                        project.archiveComplete ? "bg-green" : "bg-navy",
                      )}
                      style={{ width: `${project.archiveProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <section className="mt-10 border border-border bg-card p-6">
        <SectionLabel>About the event archive</SectionLabel>
        <div className="mt-4 grid gap-6 text-[0.72rem] leading-6 text-muted-foreground sm:grid-cols-3">
          <p>
            <strong className="font-display text-navy">Editions stay separate.</strong>{" "}
            Fuckup Nights Nairobi 2027 is its own record. Earlier editions are not
            overwritten when a new one is planned.
          </p>
          <p>
            <strong className="font-display text-navy">Close-out is a condition.</strong>{" "}
            An archive is complete only when the report, financial reference,
            lessons, assets and outstanding obligations are lodged.
          </p>
          <p>
            <strong className="font-display text-navy">Provenance is preserved.</strong>{" "}
            Completed projects remain searchable and can be reactivated without
            losing their history.
          </p>
        </div>
      </section>
    </AppShell>
  );
}

function CreateProjectDialog() {
  const create = useMutation(api.projects.create);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    programmeType: "Intellectual convening",
    lifecycle: "Concept",
    year: "",
    description: "",
    lead: "",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
          <Plus className="mr-2 size-3.5" /> New project archive
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Project archives</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
            Create a project archive
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            A dedicated documentation space is created with the standard archive
            checklist. This is a record structure, not a confirmation that the
            event has been approved or has taken place.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await create(form);
              toast.success("Project archive created.");
              setOpen(false);
              setForm({
                name: "",
                programmeType: "Intellectual convening",
                lifecycle: "Concept",
                year: "",
                description: "",
                lead: "",
              });
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "The archive could not be created.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="project-name" className="eyebrow text-navy/60">
              Project or event name
            </Label>
            <Input
              id="project-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Gathering Summit 2028"
              className="rounded-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="project-type" className="eyebrow text-navy/60">
                Classification
              </Label>
              <select
                id="project-type"
                value={form.programmeType}
                onChange={(e) => setForm({ ...form, programmeType: e.target.value })}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {[
                  "Intellectual convening",
                  "Conference",
                  "Summit & flagship convening",
                  "Public forum",
                  "Professional networking & entrepreneurship",
                  "Youth-focused event",
                  "Technology and innovation event",
                  "Policy dialogue",
                  "Workshop and training",
                  "Client event",
                  "Partner-led conference",
                  "Community initiative",
                  "Public-interest event",
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-lifecycle" className="eyebrow text-navy/60">
                Lifecycle status
              </Label>
              <select
                id="project-lifecycle"
                value={form.lifecycle}
                onChange={(e) => setForm({ ...form, lifecycle: e.target.value })}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {LIFECYCLES.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-year" className="eyebrow text-navy/60">
                Year or edition
              </Label>
              <Input
                id="project-year"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                placeholder="e.g. 2027"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-lead" className="eyebrow text-navy/60">
                Project lead (functional role)
              </Label>
              <Input
                id="project-lead"
                required
                value={form.lead}
                onChange={(e) => setForm({ ...form, lead: e.target.value })}
                placeholder="e.g. Programme Lead"
                className="rounded-none"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-description" className="eyebrow text-navy/60">
              Description
            </Label>
            <Textarea
              id="project-description"
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="The purpose, audience and current status of the project."
              className="rounded-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" className="rounded-none" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Create archive"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
