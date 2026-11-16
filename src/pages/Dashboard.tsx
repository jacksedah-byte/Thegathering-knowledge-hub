import { MyActions, Shelves, SignedReturned } from "@/components/work-queue";
import { FirstLoginDialog, RoleHome } from "@/components/role-home";
import { Link, Navigate } from "react-router";
import { motion } from "framer-motion";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { CreateDocumentDialog } from "@/components/create-document-dialog";
import { ClassificationBadge, DemoBadge, EmptyState, FileTypeMark, PageHeader, SectionLabel, Stat, StatusBadge, OpenChip, linkButtonClass } from "@/components/institutional";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  BellRing,
  BookOpen,
  CalendarClock,
  CheckSquare,
  FileStack,
  FolderArchive,
  FolderKanban,
  LayoutTemplate,
  Landmark,
  Library,
  Megaphone,
  ScrollText,
  Sparkles,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import {
  activityLabel,
  categoryLabel,
  formatDate,
  relativeTime,
  roleLabel,
} from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

const fade = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

const quickAccess = [
  { label: "My documents", href: "/documents?view=mine", icon: FileStack, desc: "Records you own or created" },
  { label: "Institutional library", href: "/documents", icon: Library, desc: "The full authorised register" },
  { label: "Registers & compliance", href: "/registers", icon: Landmark, desc: "Funding, IP, brand, finance and retention" },
  { label: "Policies & governance", href: "/policies", icon: ScrollText, desc: "Controlled policy versions" },
  { label: "Contracts & agreements", href: "/contracts", icon: CalendarClock, desc: "Obligations and expiry alerts" },
  { label: "Event archives", href: "/projects", icon: FolderKanban, desc: "Project and edition records" },
  { label: "Templates & resources", href: "/templates", icon: LayoutTemplate, desc: "Approved organisational templates" },
  { label: "Knowledge base", href: "/knowledge", icon: BookOpen, desc: "How the organisation works" },
  { label: "Archived records", href: "/archives", icon: FolderArchive, desc: "Retained institutional memory" },
  { label: "People & engagement", href: "/people", icon: Users, desc: "Collaborator and volunteer records" },
  { label: "Finance & procurement", href: "/finance", icon: Wallet, desc: "Restricted financial documentation" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useQuery(api.documents.stats);
  const recent = useQuery(api.documents.recent, { limit: 5 });
  const tasks = useQuery(api.documents.myTasks);
  const activity = useQuery(api.documents.activity);
  const announcements = useQuery(api.knowledge.announcements);
  const pack = useQuery(api.onboarding.pack);

  const firstName = user?.name?.split(" ")[0];
  const canSeeContracts = ["admin", "ceo", "ops", "lead", "manager"].includes(
    user?.role ?? "",
  );

  if (user?.role === "partner") return <Navigate to="/portal" replace />;

  return (
    <AppShell>
      <PageHeader
        eyebrow={`Institutional overview · ${new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`}
        title={firstName ? `Good to see you, ${firstName}.` : "Institutional overview"}
        description={`${roleLabel(user?.role)}${
          user?.department ? ` · ${user.department}` : ""
        }. This view reflects only the records and actions available to your role.`}
        actions={
          <>
            <Button asChild variant="outline" className="rounded-none border-border">
              <Link to="/assistant">
                <Sparkles className="mr-2 size-4" /> Ask the repository
              </Link>
            </Button>
            <CreateDocumentDialog />
          </>
        }
      />

      <FirstLoginDialog />
      <MyActions />
      <SignedReturned />
      <RoleHome role={user?.role ?? "volunteer"} />
      <Shelves />

      {pack && pack.total > 0 && pack.completed < pack.total && (
        <motion.div {...fade} className="relative mt-8 overflow-hidden border-t-[3px] border-green bg-navy px-5 py-4 text-paper">
          <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-10 -top-16 w-56 select-none opacity-70" />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow text-green">Your onboarding pack</p>
              <p className="mt-1 font-display text-sm font-bold">
                {pack.completed} of {pack.total} documents complete
              </p>
            </div>
            <Button asChild size="sm" className="cursor-pointer rounded-none bg-green text-navy hover:bg-green/90">
              <Link to="/onboarding">Continue onboarding</Link>
            </Button>
          </div>
        </motion.div>
      )}

      {/* Statistics */}
      <motion.section {...fade} className="mt-8">
        {!stats ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse border-t border-border bg-muted/40" />
            ))}
          </div>
        ) : (
          <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Authorised records" value={stats.total} hint="Visible to your role" tone="navy" />
            <Stat label="Published" value={stats.published} hint="Approved and released" />
            <Stat
              label="Awaiting approval"
              value={stats.awaitingApproval}
              hint={stats.reviewTasks ? `${stats.reviewTasks} assigned to review` : "No review tasks"}
              tone="green"
            />
            <Stat label="Archived records" value={stats.archived} hint="Retained and searchable" />
            <Stat label="Active policies" value={stats.activePolicies} hint="Published policy records" />
            <Stat
              label="Pending acknowledgements"
              value={stats.pendingAcknowledgements}
              hint="Require your confirmation"
            />
            <Stat
              label="Expiring agreements"
              value={canSeeContracts ? stats.expiringContracts : "—"}
              hint={canSeeContracts ? "Within the next 90 days" : "Restricted to officers"}
            />
            <Stat
              label="Requires attention"
              value={stats.attention}
              hint="Overdue review or revision requested"
            />
          </div>
        )}
      </motion.section>

      {/* Quick access */}
      <section className="mt-11">
        <SectionLabel>Quick access</SectionLabel>
        <div className="mt-4 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {quickAccess.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              className="group flex items-start gap-3 bg-card px-4 py-4 transition-colors hover:bg-paper"
            >
              <item.icon className="mt-0.5 size-4 shrink-0 text-navy/50 group-hover:text-green" />
              <span className="min-w-0">
                <span className="block font-display text-[0.76rem] font-semibold leading-5 text-deep-navy">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-[0.68rem] leading-5 text-muted-foreground">
                  {item.desc}
                </span>
              </span>
              <OpenChip className="ml-auto" />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-11 grid gap-10 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-10">
          {/* Recent documents */}
          <section>
            <SectionLabel
              action={
                <Link
                  to="/documents"
                  className={linkButtonClass}
                >
                  View library
                </Link>
              }
            >
              Recently added or modified
            </SectionLabel>
            <div className="mt-4 border-t border-border">
              {!recent ? (
                <p className="py-8 text-xs text-muted-foreground">Loading records…</p>
              ) : recent.length === 0 ? (
                <EmptyState
                  title="No records yet"
                  description="The institutional library is empty. If you are an administrator, initialising the workspace will populate the foundational corpus."
                  action={<CreateDocumentDialog />}
                />
              ) : (
                recent.map((doc) => (
                  <Link
                    key={doc._id}
                    to={`/documents/${doc._id}`}
                    className="group flex gap-4 border-b border-border py-4 transition-colors hover:bg-card/60"
                  >
                    <FileTypeMark format={doc.fileFormat} className="mt-0.5 hidden sm:flex" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-[0.82rem] font-semibold leading-5 text-deep-navy group-hover:text-navy">
                          {doc.title}
                        </p>
                        {doc.demo && <DemoBadge />}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.66rem] text-muted-foreground">
                        <span className="font-mono">{doc.ref}</span>
                        <span>·</span>
                        <span>{categoryLabel(doc.category, true)}</span>
                        <span>·</span>
                        <span>v{doc.version}</span>
                        <span>·</span>
                        <span>{relativeTime(doc.lastModifiedAt)}</span>
                      </p>
                    </div>
                    <div className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
                      <StatusBadge status={doc.status} />
                      <ClassificationBadge classification={doc.classification} />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Tasks */}
          <section>
            <SectionLabel
              action={
                <Link
                  to="/workspace"
                  className={linkButtonClass}
                >
                  My workspace
                </Link>
              }
            >
              Tasks &amp; notifications
            </SectionLabel>
            <div className="mt-4 space-y-2">
              {!tasks ? (
                <p className="py-6 text-xs text-muted-foreground">Loading tasks…</p>
              ) : tasks.length === 0 ? (
                <div className="flex items-center gap-3 border border-border bg-card px-4 py-5">
                  <CheckSquare className="size-4 text-green" />
                  <p className="text-xs text-muted-foreground">
                    No outstanding review, acknowledgement or draft tasks
                    assigned to you.
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <Link
                    key={`${task.kind}-${task.link}-${task.title}`}
                    to={task.link}
                    className="flex items-start gap-3 border border-border bg-card px-4 py-3.5 transition-colors hover:border-navy/25"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 items-center justify-center border",
                        task.kind === "Review"
                          ? "border-navy/20 bg-navy/5 text-navy"
                          : task.kind === "Acknowledge"
                            ? "border-green/40 bg-green/10 text-navy"
                            : task.kind === "Contract"
                              ? "border-chart-3/40 bg-chart-3/10 text-ink"
                              : "border-border bg-paper text-muted-foreground",
                      )}
                    >
                      {task.kind === "Review" ? (
                        <FileStack className="size-3" />
                      ) : task.kind === "Acknowledge" ? (
                        <BellRing className="size-3" />
                      ) : task.kind === "Contract" ? (
                        <CalendarClock className="size-3" />
                      ) : (
                        <Upload className="size-3" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-navy/60">
                          {task.kind}
                        </span>
                      </span>
                      <span className="mt-0.5 block font-display text-[0.78rem] font-medium leading-5 text-deep-navy">
                        {task.title}
                      </span>
                      <span className="mt-0.5 block text-[0.66rem] text-muted-foreground">
                        {task.meta}
                      </span>
                    </span>
                    <OpenChip />
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right rail */}
        <div className="space-y-10">
          <section>
            <SectionLabel>
              <span className="inline-flex items-center gap-2">
                <Megaphone className="size-3.5" /> Organisational announcements
              </span>
            </SectionLabel>
            <div className="mt-4 border-t border-border">
              {!announcements ? (
                <p className="py-6 text-xs text-muted-foreground">Loading notices…</p>
              ) : (
                announcements.slice(0, 3).map((a) => (
                  <article key={a._id} className="border-b border-border py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-navy/60">
                        {a.category}
                      </span>
                      <span className="text-[0.6rem] text-muted-foreground">
                        {formatDate(a.publishedAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-[0.8rem] font-semibold leading-5 text-deep-navy">
                      {a.title}
                    </h3>
                    <p className="mt-1.5 text-[0.72rem] leading-6 text-muted-foreground">
                      {a.body}
                    </p>
                    <p className="mt-2 text-[0.6rem] uppercase tracking-[0.08em] text-muted-foreground/70">
                      {a.author}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>

          <section>
            <SectionLabel>Recent activity</SectionLabel>
            <div className="mt-4 border-t border-border">
              {!activity ? (
                <p className="py-6 text-xs text-muted-foreground">Loading activity…</p>
              ) : activity.length === 0 ? (
                <p className="py-6 text-xs text-muted-foreground">
                  No recorded activity yet.
                </p>
              ) : (
                activity.slice(0, 8).map((entry) => (
                  <div key={`${entry._id}-${entry.createdAt}`} className="border-b border-border py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-display text-[0.7rem] font-medium text-deep-navy">
                        {activityLabel(entry.action)}
                      </p>
                      <span className="shrink-0 text-[0.6rem] text-muted-foreground">
                        {relativeTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[0.68rem] leading-5 text-muted-foreground">
                      {entry.detail || entry.targetId}
                    </p>
                    <p className="mt-1 text-[0.6rem] text-muted-foreground/70">
                      {entry.actor}
                      {entry.targetId ? ` · ${entry.targetId}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
            <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
              Audit entries are append-only. Ordinary users cannot edit or
              delete them.
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
