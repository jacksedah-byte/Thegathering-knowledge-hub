/** Compact insight cards: onboarding progress ring, update activity and the shape of the library. */
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { api } from "@/convex/_generated/api";
import { categoryLabel } from "@/lib/taxonomy";
import { ArrowRight, CheckCircle2, Clock3, PieChart as PieIcon, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { NumberTicker } from "@/components/velora/number-ticker";

const STATUS_COLOR: Record<string, string> = {
  published: "#33cc7a",
  approved: "#1a8f52",
  under_review: "#c9a227",
  submitted: "#b8722c",
  draft: "#1f3954",
  revision_requested: "#b45309",
};

const STATUS_LABEL: Record<string, string> = {
  published: "Published",
  approved: "Approved",
  under_review: "Under review",
  submitted: "Submitted",
  draft: "Draft",
  revision_requested: "Revision asked",
};

const safePercent = (value: number) => Math.min(1, Math.max(0, value / 100));

function Ring({ percent }: { percent: number }) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.min(100, Math.max(0, percent));
  const offset = circumference - (safe / 100) * circumference;
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgba(250,245,240,0.18)" strokeWidth="6" />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#33cc7a"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: EASE_OUT, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-sm font-bold leading-none text-paper">
          <NumberTicker value={percent} suffix="%" />
        </span>
      </div>
    </div>
  );
}

export function DashboardInsights() {
  const pack = useQuery(api.onboarding.pack);
  const overview = useQuery(api.documents.overview);

  const percent = pack?.total ? Math.round((pack.completed / pack.total) * 100) : 0;
  const statusData =
    overview?.byStatus.map((row) => ({
      name: STATUS_LABEL[row.key] ?? row.key,
      value: row.count,
      fill: STATUS_COLOR[row.key] ?? "#8a8f98",
    })) ?? [];
  const topCategory = overview?.byCategory[0]?.count ?? 1;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.03, ease: [0.23, 1, 0.32, 1] }}
      className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {/* Onboarding progress */}
      <div className="relative overflow-hidden border-t-[3px] border-green bg-[linear-gradient(150deg,#112236_0%,#182f45_65%,#1f3954_100%)] px-4 py-3 text-paper">
        <img
          aria-hidden="true"
          alt=""
          src="/brand/watermark-circle-on-dark.svg"
          className="pointer-events-none absolute -right-8 -top-10 w-32 select-none opacity-50"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-green">Your onboarding</p>
            <p className="mt-1 font-display text-base font-bold leading-tight">
              {pack ? (
                <>
                  <NumberTicker value={pack.completed} /> of <NumberTicker value={pack.total} /> complete
                </>
              ) : (
                "Loading your pack…"
              )}
            </p>
            <p className="mt-0.5 truncate text-[0.62rem] leading-4 text-paper/60">
              {pack?.roleLabel ? `Prepared for ${pack.roleLabel}` : "Your role decides the pack"}
              {pack?.department ? ` · ${pack.department}` : ""}
            </p>
          </div>
          <Ring percent={percent} />
        </div>
        <div className="relative mt-2 h-1 w-full overflow-hidden bg-paper/15">
          <motion.div
            className="h-full origin-left bg-green"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: safePercent(percent) }}
            transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.2 }}
          />
        </div>
        <div className="relative mt-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[0.6rem] text-paper/70">
            {pack?.approvedAt ? (
              <>
                <CheckCircle2 className="size-3 text-green" /> Approved by {pack.approvedBy ?? "an administrator"}
              </>
            ) : pack?.awaitingApproval ? (
              <>
                <Clock3 className="size-3 text-green" /> Waiting for approval
              </>
            ) : (
              <>
                <Clock3 className="size-3 text-green" /> {pack ? pack.total - pack.completed : 0} documents left
              </>
            )}
          </span>
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-1 border border-paper/25 px-2 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.1em] text-paper transition-colors hover:border-green hover:bg-green hover:text-[#112236]"
          >
            {pack?.awaitingApproval || pack?.approvedAt ? "Open pack" : "Continue"} <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* Update activity */}
      <div className="border border-border bg-card px-4 py-3">
        <div className="flex items-center justify-between">
          <p className="eyebrow flex items-center gap-1.5 text-navy/60 dark:text-green">
            <TrendingUp className="size-3.5 text-green-dark" /> Records updated
          </p>
          <span className="font-display text-[0.55rem] uppercase tracking-[0.1em] text-muted-foreground">
            Last 8 weeks
          </span>
        </div>
        <p className="mt-1 font-display text-base font-bold text-deep-navy">
          {overview ? <NumberTicker value={overview.recent} /> : "—"}
          <span className="ml-1.5 text-[0.58rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            this week
          </span>
        </p>
        <div className="mt-2 h-16">
          {overview ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.weeks} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  tick={{ fontSize: 8, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
                  cursor={{ fill: "color-mix(in oklab, var(--navy) 8%, transparent)" }}
                  contentStyle={{
                    borderRadius: 0,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    fontSize: 10,
                  }}
                  labelStyle={{ fontSize: 9, color: "var(--muted-foreground)" }}
                />
                <Bar
                  dataKey="count"
                  fill="#33cc7a"
                  radius={[1, 1, 0, 0]}
                  animationBegin={150}
                  animationDuration={700}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="size-full animate-pulse bg-muted/50" />
          )}
        </div>
        <p className="mt-1 text-[0.6rem] leading-4 text-muted-foreground">
          {overview ? (
            <>
              <NumberTicker value={overview.dueReview} /> records are past their review date.
            </>
          ) : (
            "Loading…"
          )}
        </p>
        <Link
          to="/documents"
          className="mt-1 inline-flex items-center gap-1 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green"
        >
          Open records <ArrowRight className="size-3" />
        </Link>
      </div>

      {/* Shape of the library */}
      <div className="border border-border bg-card px-4 py-3">
        <p className="eyebrow flex items-center gap-1.5 text-navy/60 dark:text-green">
          <PieIcon className="size-3.5 text-green-dark" /> Shape of the library
        </p>
        <div className="mt-1 flex items-center gap-3">
          <div className="size-20 shrink-0">
            {overview ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={20}
                    outerRadius={36}
                    paddingAngle={1}
                    stroke="none"
                    animationBegin={150}
                    animationDuration={750}
                    animationEasing="ease-out"
                  >
                    {statusData.map((row) => (
                      <Cell key={row.name} fill={row.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 0,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 10,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="size-full animate-pulse rounded-full bg-muted/50" />
            )}
          </div>
          <ul className="min-w-0 flex-1 space-y-0.5">
            {statusData.slice(0, 5).map((row) => (
              <li key={row.name} className="flex items-center justify-between gap-2 text-[0.62rem]">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                  <span className="size-1.5 shrink-0 rounded-full" style={{ background: row.fill }} />
                  <span className="truncate">{row.name}</span>
                </span>
                <span className="font-display font-semibold text-deep-navy">
                  <NumberTicker value={row.value} />
                </span>
              </li>
            ))}
            {overview && statusData.length === 0 && (
              <li className="text-[0.62rem] text-muted-foreground">No records yet.</li>
            )}
          </ul>
        </div>
        <div className="mt-2 space-y-1 border-t border-border pt-2">
          {overview?.byCategory.slice(0, 3).map((row, i) => (
            <div key={row.key} className="flex items-center gap-2">
              <span className="w-[5.5rem] shrink-0 truncate text-[0.58rem] text-muted-foreground">
                {categoryLabel(row.key, true)}
              </span>
              <span className="h-1 flex-1 overflow-hidden bg-muted">
                <motion.span
                  className={cn("block h-full origin-left bg-navy/70 dark:bg-green/70")}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: row.count / Math.max(1, topCategory) }}
                  transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.2 + i * 0.06 }}
                />
              </span>
              <span className="w-5 text-right font-display text-[0.58rem] text-deep-navy">
                <NumberTicker value={row.count} />
              </span>
            </div>
          ))}
        </div>
        <Link
          to="/documents"
          className="mt-1 inline-flex items-center gap-1 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green"
        >
          Browse library <ArrowRight className="size-3" />
        </Link>
      </div>
    </motion.section>
  );
}