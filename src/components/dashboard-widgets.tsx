/**
 * Small dashboard widgets: the fortnight ahead, department progress, role duties,
 * a compact launch pad and the key numbers. Each one stays short, so the first
 * screen does not become a long list.
 */
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/convex/_generated/api";
import { AREA_LABEL } from "@/lib/role-tasks";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { NumberTicker } from "@/components/velora/number-ticker";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  Clock3,
  ExternalLink,
  FileStack,
  FolderArchive,
  FolderKanban,
  Landmark,
  LayoutTemplate,
  Library,
  Megaphone,
  ScrollText,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

function Card({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon: typeof CalendarDays;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col border border-border bg-card", className)}>
      <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Icon className="size-3.5 text-navy dark:text-green" aria-hidden="true" />
        <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">
          {title}
        </h2>
        <span className="ml-auto">{action}</span>
      </header>
      {children}
    </section>
  );
}

const dayLabel = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
const timeLabel = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The next two weeks at a glance, with anything that is late. */
export function CalendarWidget() {
  const data = useQuery(api.calendar.upcoming, { days: 14 });
  const today = new Date().toISOString().slice(0, 10);
  const peak = Math.max(1, ...(data?.perDay ?? []).map((d) => d.count));

  return (
    <Card
      title="The next two weeks"
      icon={CalendarDays}
      action={
        <Link
          to="/calendar"
          className="inline-flex items-center gap-1 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green"
        >
          Calendar <ArrowRight className="size-3" />
        </Link>
      }
    >
      <div className="px-4 pt-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[0.68rem] leading-5 text-muted-foreground">
            {data ? (
              <>
                <NumberTicker value={data.total} /> items in this period
              </>
            ) : (
              "Loading your calendar…"
            )}
          </p>
          {Boolean(data?.lateCount) && (
            <Link
              to="/calendar"
              className="inline-flex shrink-0 items-center gap-1 bg-red-50 px-2 py-0.5 text-[0.6rem] font-semibold text-red-800 dark:bg-red-500/15 dark:text-red-200"
            >
              <AlertTriangle className="size-3" /> <NumberTicker value={data?.lateCount ?? 0} /> late
            </Link>
          )}
        </div>

        <div className="mt-2 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" aria-hidden="true">
          {(data?.perDay ?? Array.from({ length: 14 }, (_, i) => ({ day: "", count: 0 }))).map((d, i) => {
            const date = d.day ? new Date(`${d.day}T09:00:00`) : null;
            return (
              <div key={d.day || i} className="flex flex-col items-center gap-1">
                <span className="font-display text-[0.52rem] uppercase text-muted-foreground">
                  {date ? date.toLocaleDateString("en-GB", { weekday: "narrow" }) : "·"}
                </span>
                <span
                  className={cn(
                    "relative flex h-8 w-full items-end justify-center overflow-hidden border-b-2 pb-0.5 font-mono text-[0.55rem]",
                    d.day === today
                      ? "border-green bg-green/10 text-deep-navy dark:text-paper"
                      : d.count
                        ? "border-navy/40 bg-navy/5 text-navy dark:text-paper"
                        : "border-border text-muted-foreground/60",
                  )}
                  title={d.count ? `${d.count} items` : "Nothing planned"}
                >
                  {d.count > 0 && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 bg-green/25"
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(18, (d.count / peak) * 100)}%` }}
                      transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.15 + i * 0.025 }}
                    />
                  )}
                  <span className="relative">{date ? date.getDate() : ""}</span>
                </span>
                <span className={cn("size-1 rounded-full", d.count ? "bg-green" : "bg-transparent")} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex-1">
        {!data ? (
          <div className="mx-4 mb-3 h-24 animate-pulse bg-muted/40" />
        ) : data.items.length === 0 ? (
          <p className="px-4 py-6 text-center text-[0.68rem] text-muted-foreground">
            Nothing scheduled. Add a meeting or a deadline in the calendar.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {data.items.slice(0, 4).map((item) => (
              <li key={item.id}>
                <Link
                  to={item.href && !item.href.startsWith("http") ? item.href : "/calendar"}
                  className="flex items-center gap-2.5 px-4 py-2 transition-colors hover:bg-paper dark:hover:bg-muted/40"
                >
                  <span className="w-[4.3rem] shrink-0 font-mono text-[0.56rem] uppercase text-muted-foreground">
                    {new Date(item.start).toDateString() === new Date().toDateString() ? "Today" : dayLabel(item.start).split(" ").slice(0, 2).join(" ")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.72rem] font-semibold text-deep-navy">{item.title}</span>
                    <span className="block text-[0.58rem] text-muted-foreground">
                      {item.kind}
                      {item.allDay ? " · all day" : ` · ${timeLabel(item.start)}`}
                    </span>
                  </span>
                  <ArrowRight className="size-3 shrink-0 text-navy/30" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="border-t border-border px-4 py-2 text-[0.58rem] text-muted-foreground">
        Late items and approvals that wait too long send a notice to your bell.
      </p>
    </Card>
  );
}

/** How each department's library is doing, with a small chart and short rows. */
export function TeamProgress() {
  const data = useQuery(api.teams.progress);
  if (!data || data.rows.length === 0) return null;
  const top = data.rows.slice(0, 6);
  const chart = top.map((r) => ({
    name: r.name.length > 18 ? `${r.name.slice(0, 17)}…` : r.name,
    published: r.published,
    inReview: r.inReview,
    other: Math.max(0, r.documents - r.published - r.inReview),
  }));

  return (
    <Card
      title="Department progress"
      icon={BarChart3}
      action={
        <span className="font-display text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground">
          {data.canSeeAll ? `${data.totals.departments} teams` : "Your team"}
        </span>
      }
    >
      <div className="grid gap-3 border-b border-border px-4 py-2.5 sm:grid-cols-3">
        {[
          ["In review", data.totals.openReviews, "Awaiting a decision"],
          ["Past review date", data.totals.overdue, "Needs a refresh"],
          ["Need acknowledgement", data.totals.waitingAcks, "Published policies"],
        ].map(([label, value, hint]) => (
          <div key={label as string} className="min-w-0">
            <p className="font-display text-base font-bold leading-none text-deep-navy">
              <NumberTicker value={value as number} />
            </p>
            <p className="mt-1 truncate text-[0.6rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label as string}</p>
            <p className="truncate text-[0.58rem] text-muted-foreground/80">{hint as string}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="hidden h-[8.5rem] md:block">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} layout="vertical" margin={{ top: 0, right: 4, bottom: 0, left: 0 }} barSize={9}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={104}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
              />
              <Tooltip
                cursor={{ fill: "color-mix(in oklab, var(--navy) 6%, transparent)" }}
                contentStyle={{ borderRadius: 0, border: "1px solid var(--border)", background: "var(--card)", fontSize: 11 }}
              />
              <Bar dataKey="published" stackId="a" fill="#33cc7a" animationBegin={150} animationDuration={700} animationEasing="ease-out" />
              <Bar dataKey="inReview" stackId="a" fill="#c9a227" animationBegin={150} animationDuration={700} animationEasing="ease-out" />
              <Bar dataKey="other" stackId="a" fill="color-mix(in oklab, var(--navy) 25%, transparent)" radius={[0, 1, 1, 0]} animationBegin={150} animationDuration={700} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <ul className="space-y-1.5">
          {top.map((row, i) => (
            <li key={row.name} className="flex items-center gap-2">
              <span className="w-[7.5rem] shrink-0 truncate text-[0.64rem] font-semibold text-deep-navy" title={row.name}>
                {row.name}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden bg-muted">
                <motion.span
                  className="block h-full origin-left bg-green"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: row.health / 100 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.1 + i * 0.05 }}
                />
              </span>
              <span className="w-9 shrink-0 text-right font-mono text-[0.56rem] text-muted-foreground">
                {row.health}%
              </span>
              {row.overdueReview > 0 ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 bg-amber-100 px-1 py-0.5 text-[0.52rem] font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                  <AlertTriangle className="size-2.5" /> {row.overdueReview}
                </span>
              ) : (
                <span className="w-[2.4rem] shrink-0" />
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-[0.58rem] text-muted-foreground">
        <span>
          Green: published. Amber: in review.{" "}
          {data.rows[0] ? `${data.rows[0].name} covers ${AREA_LABEL[data.rows[0].area]}.` : ""}
        </span>
        <Link to="/workspace" className="font-display font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green">
          Team view
        </Link>
      </div>
    </Card>
  );
}

/** The standing duties for the person's role, as a short checklist. */
export function RoleTasks() {
  const me = useQuery(api.profile.me);
  const toggle = useMutation(api.profile.toggleTask);
  const reset = useMutation(api.profile.resetTasks);
  if (!me) return null;
  const done = me.tasks.filter((t) => t.done).length;
  const percent = me.tasks.length ? Math.round((done / me.tasks.length) * 100) : 0;

  return (
    <Card
      title="Your role duties"
      icon={CheckSquare}
      action={
        <Link
          to="/profile"
          className="inline-flex items-center gap-1 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green"
        >
          Profile <ArrowRight className="size-3" />
        </Link>
      }
    >
      <div className="flex items-center gap-3 px-4 pt-3">
        <span className="h-1 flex-1 overflow-hidden bg-muted">
          <motion.span
            className="block h-full origin-left bg-green"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.min(1, Math.max(0, percent / 100)) }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
          />
        </span>
        <span className="font-mono text-[0.58rem] text-muted-foreground">
          <NumberTicker value={done} />/<NumberTicker value={me.tasks.length} />
        </span>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {me.tasks.map((task) => (
          <li key={task.id}>
            <label className="flex cursor-pointer items-start gap-2.5 px-4 py-2 hover:bg-paper dark:hover:bg-muted/40">
              <input
                type="checkbox"
                checked={task.done}
                onChange={() =>
                  void toggle({ taskId: task.id }).catch((e) =>
                    toast.error(e instanceof Error ? e.message : "Could not save that."),
                  )
                }
                className="mt-0.5 size-3.5 shrink-0 accent-[#33cc7a]"
              />
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[0.7rem] leading-5 text-deep-navy", task.done && "line-through opacity-55")}>
                  {task.title}
                </span>
                <span className="text-[0.55rem] uppercase tracking-[0.06em] text-muted-foreground">{task.cadence}</span>
              </span>
              {task.href && (
                <Link
                  to={task.href}
                  className="mt-0.5 shrink-0 text-navy/40 hover:text-navy dark:text-paper/40"
                  aria-label={`Open ${task.title}`}
                >
                  <ExternalLink className="size-3" />
                </Link>
              )}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between border-t border-border px-4 py-2">
        <span className="text-[0.56rem] text-muted-foreground">Ticks are per period. Clear them when a new period starts.</span>
        <button
          type="button"
          onClick={() => void reset()}
          className="cursor-pointer font-display text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground hover:text-navy dark:hover:text-green"
        >
          Clear
        </button>
      </div>
    </Card>
  );
}

const LAUNCH = [
  { label: "My documents", href: "/documents?view=mine", icon: FileStack },
  { label: "Library", href: "/documents", icon: Library },
  { label: "Registers", href: "/registers", icon: Landmark },
  { label: "Policies", href: "/policies", icon: ScrollText },
  { label: "Contracts", href: "/contracts", icon: CalendarClock },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Templates", href: "/templates", icon: LayoutTemplate },
  { label: "Knowledge", href: "/knowledge", icon: BookOpen },
  { label: "Archives", href: "/archives", icon: FolderArchive },
  { label: "People", href: "/people", icon: Users },
  { label: "Finance", href: "/finance", icon: Wallet },
  { label: "Announcements", href: "/knowledge?tab=announcements", icon: Megaphone },
];

/** A short launch pad: one row per destination, no long descriptions. */
export function QuickLaunch() {
  return (
    <Card
      title="Quick access"
      icon={Sparkles}
      action={<span className="font-mono text-[0.55rem] text-muted-foreground">12</span>}
    >
      <div className="grid gap-px bg-border sm:grid-cols-2">
        {LAUNCH.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className="group flex items-center gap-2 bg-card px-3 py-2 transition-colors hover:bg-paper dark:hover:bg-muted/40"
          >
            <item.icon className="size-3.5 shrink-0 text-navy/70 group-hover:text-green-dark dark:text-paper/70" />
            <span className="truncate text-[0.68rem] font-medium text-deep-navy">{item.label}</span>
            <ArrowRight className="ml-auto size-3 shrink-0 -translate-x-1 text-navy/30 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
          </Link>
        ))}
      </div>
    </Card>
  );
}

/** Four numbers, one line each: the rest lives on the pages that own it. */
export function MiniStats() {
  const stats = useQuery(api.documents.stats);
  const rows = stats
    ? [
        { label: "Authorised records", value: stats.total, hint: "Visible to your role" },
        { label: "In review", value: stats.awaitingApproval, hint: `${stats.reviewTasks} with reviewers` },
        { label: "Need acknowledgement", value: stats.pendingAcknowledgements, hint: "From you" },
        { label: "Needs attention", value: stats.attention, hint: "Overdue or revision asked" },
      ]
    : [];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(stats ? rows : Array.from({ length: 4 }, () => null)).map((row, i) =>
        row ? (
          <div
            key={row.label}
            className="group relative overflow-hidden border border-border bg-card px-4 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-green/40 hover:shadow-[0_14px_28px_-20px_rgba(17,34,54,0.5)]"
          >
            <motion.span
              aria-hidden
              className="absolute inset-x-0 top-0 h-[2px] origin-left bg-green"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.1 + i * 0.06 }}
            />
            <p className="font-display text-2xl font-bold leading-none text-deep-navy">
              <NumberTicker value={row.value as number} />
            </p>
            <p className="mt-1.5 truncate text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-navy/70">{row.label}</p>
            <p className="truncate text-[0.58rem] text-muted-foreground">{row.hint}</p>
          </div>
        ) : (
          <div key={i} className="h-10 animate-pulse bg-muted/40" />
        ),
      )}
    </div>
  );
}

/** Small clock line used by the compact queue cards. */
export function WaitingLine({ days }: { days: number }) {
  if (!days) return null;
  return (
    <span className={cn("inline-flex items-center gap-1", days >= 5 ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
      <Clock3 className="size-3" /> {days}d
    </span>
  );
}
