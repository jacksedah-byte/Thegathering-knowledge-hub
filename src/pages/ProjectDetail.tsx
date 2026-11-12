import { useState } from "react";
import { Link, useParams } from "react-router";
import type { Id } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  DemoBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  FolderKanban,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import { LIFECYCLES, categoryLabel, formatDate } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = id as Id<"projects">;
  const project = useQuery(api.projects.get, { projectId });
  const updateLifecycle = useMutation(api.projects.updateLifecycle);
  const toggleItem = useMutation(api.projects.toggleArchiveItem);
  const [busyIndex, setBusyIndex] = useState<number | null>(null);

  if (project === undefined) {
    return (
      <AppShell>
        <div className="flex min-h-[50vh] items-center justify-center text-xs uppercase tracking-[0.14em] text-muted-foreground">
          Retrieving project archive…
        </div>
      </AppShell>
    );
  }

  if (project === null) {
    return (
      <AppShell>
        <div className="py-16 text-center">
          <h1 className="text-2xl font-semibold text-deep-navy">
            Project archive not found
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The archive may have been removed or its address has changed.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-none">
            <Link to="/projects">Back to projects</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const complete = project.archiveChecklist.filter((i) => i.complete).length;
  const progress = Math.round((complete / project.archiveChecklist.length) * 100);

  const grouped = project.documents.reduce<Record<string, typeof project.documents>>(
    (acc, doc) => {
      acc[doc.category] = acc[doc.category] ?? [];
      acc[doc.category].push(doc);
      return acc;
    },
    {},
  );

  return (
    <AppShell>
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 font-display text-[0.68rem] font-medium text-navy hover:text-green"
      >
        <ArrowLeft className="size-3.5" /> Projects &amp; events
      </Link>

      <PageHeader
        className="mt-5"
        eyebrow={`${project.programmeType}${project.year ? ` · ${project.year}` : ""}`}
        title={project.name}
        description={project.description}
        actions={
          <>
            <div className="flex items-center gap-2">
              <label
                htmlFor="project-lifecycle"
                className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-muted-foreground"
              >
                Lifecycle
              </label>
              <select
                id="project-lifecycle"
                value={project.lifecycle}
                onChange={async (e) => {
                  try {
                    await updateLifecycle({ projectId, lifecycle: e.target.value });
                    toast.success(`Lifecycle updated to ${e.target.value}.`);
                  } catch (error) {
                    toast.error(
                      error instanceof Error ? error.message : "Update failed.",
                    );
                  }
                }}
                className="h-9 rounded-none border border-border bg-card px-2 font-display text-xs font-medium text-navy"
              >
                {LIFECYCLES.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <Button asChild className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
              <Link to="/documents">
                <Plus className="mr-2 size-3.5" /> Add documentation
              </Link>
            </Button>
          </>
        }
      />

      <div className="mt-7 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Project lead", project.lead],
          ["Location", project.location || "To be confirmed"],
          ["Record count", `${project.documents.length} documents`],
          ["Archive completion", `${progress}% (${complete}/${project.archiveChecklist.length})`],
        ].map(([label, value]) => (
          <div key={label} className="bg-card px-5 py-4">
            <p className="eyebrow text-muted-foreground">{label}</p>
            <p className="mt-1.5 font-display text-[0.8rem] font-medium text-deep-navy">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-9 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionLabel
            action={
              <span className="text-[0.64rem] text-muted-foreground">
                {Object.keys(grouped).length} collections in this archive
              </span>
            }
          >
            Documentation
          </SectionLabel>

          {project.documents.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No documents in this archive yet"
                description="Begin with the concept note, project brief and work plan. Each record is filed against this project and inherits its association."
                icon={<FolderKanban className="size-5" />}
                action={
                  <Button asChild variant="outline" className="rounded-none">
                    <Link to="/documents">Go to the library</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="mt-2">
              {Object.entries(grouped)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([category, docs]) => (
                  <section key={category} className="mt-6">
                    <h3 className="eyebrow border-b border-border pb-2 text-navy/60">
                      {categoryLabel(category)}
                    </h3>
                    <ul>
                      {docs.map((doc) => (
                        <li key={doc._id}>
                          <Link
                            to={`/documents/${doc._id}`}
                            className="group flex flex-col gap-2 border-b border-border py-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[0.6rem] text-muted-foreground">
                                  {doc.ref}
                                </span>
                                {doc.demo && <DemoBadge />}
                              </div>
                              <p className="mt-0.5 font-display text-[0.8rem] font-medium leading-5 text-deep-navy group-hover:text-navy">
                                {doc.title}
                              </p>
                              <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                                v{doc.version} · {doc.owner} ·{" "}
                                {formatDate(doc.lastModifiedAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={doc.status} />
                              <ArrowRight className="size-3.5 text-border" />
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
            </div>
          )}
        </div>

        <aside className="space-y-8">
          <section className="border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="eyebrow text-navy/60">Archive checklist</h2>
              <span className="font-display text-xs font-semibold text-navy">
                {progress}%
              </span>
            </div>
            <div className="mt-2 h-1 w-full bg-border">
              <div className="h-1 bg-green" style={{ width: `${progress}%` }} />
            </div>
            <ul className="mt-4 space-y-2.5">
              {project.archiveChecklist.map((item, index) => (
                <li key={item.label} className="flex items-start gap-2.5">
                  <Checkbox
                    checked={item.complete}
                    disabled={busyIndex === index}
                    onCheckedChange={async (checked) => {
                      setBusyIndex(index);
                      try {
                        await toggleItem({
                          projectId,
                          index,
                          complete: checked === true,
                        });
                      } catch (error) {
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Archive update failed.",
                        );
                      } finally {
                        setBusyIndex(null);
                      }
                    }}
                    className="mt-0.5"
                    aria-label={item.label}
                  />
                  <span
                    className={cn(
                      "text-[0.7rem] leading-5",
                      item.complete
                        ? "text-muted-foreground line-through"
                        : "text-navy",
                    )}
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-border pt-3 text-[0.62rem] leading-5 text-muted-foreground">
              Only operations administrators can confirm archive completion.
              Confirmation is audit logged.
            </p>
          </section>

          <section>
            <h2 className="eyebrow text-navy/60">Project details</h2>
            <dl className="mt-3 divide-y divide-border border-y border-border text-[0.7rem]">
              {[
                ["Lifecycle", project.lifecycle],
                ["Classification", project.programmeType],
                ["Year / edition", project.year || "Undated"],
                ["Audience", project.audience || "Not recorded"],
                ["Partners", project.partners.join(", ") || "None recorded"],
                ["Demo archive", project.demo ? "Yes" : "No"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="max-w-[60%] text-right text-navy">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="border border-border bg-paper p-5">
            <Users className="size-4 text-navy/50" />
            <p className="mt-2 font-display text-xs font-semibold text-deep-navy">
              Access follows the project
            </p>
            <p className="mt-1 text-[0.68rem] leading-5 text-muted-foreground">
              Being associated with a project does not grant access to every
              record. Individual documents remain governed by classification and
              role, and restricted records stay restricted inside a project.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
