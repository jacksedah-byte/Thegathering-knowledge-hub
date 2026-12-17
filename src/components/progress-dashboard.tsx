/**
 * Live progress board, shaped by role. Leaders see every member: how much they
 * reviewed, signed and acknowledged, with a weekly heat map and recent activity.
 * Members see their own progress ring, next steps and how they compare with the team.
 * Every number comes from real Hub records (approvals, acknowledgements, signers, audit).
 */
import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Flame,
  Loader2,
  Mail,
  PenLine,
  ScrollText,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/taxonomy";
import { NumberTicker } from "@/components/velora/number-ticker";
import { EASE_OUT } from "@/lib/motion";

const STATUS_LABEL: Record<string, string> = {
  attention: "Needs attention",
  in_progress: "In progress",
  on_track: "On track",
};

const STATUS_CLASS: Record<string, string> = {
  attention: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200",
  in_progress: "bg-navy/10 text-navy dark:bg-paper/10 dark:text-paper",
  on_track: "bg-[#33CC7A]/15 text-[#13643A] dark:bg-[#33CC7A]/15 dark:text-[#6FF0A8]",
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "GC";
}

/** A small circular progress ring with the number inside. */
function Ring({ percent, size = 68, dark = false }: { percent: number; size?: number; dark?: boolean }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.min(100, Math.max(0, percent));
  const offset = circumference - (safe / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="size-full -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" stroke={dark ? "rgba(250,245,240,0.18)" : "var(--muted)"} strokeWidth="6" />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#33CC7A"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: EASE_OUT, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("font-display text-[0.82rem] font-bold leading-none", dark ? "text-[#FAF5F0]" : "text-deep-navy")}>
          <NumberTicker value={percent} suffix="%" />
        </span>
      </div>
    </div>
  );
}

function HeatCell({ count, max, label }: { count: number; max: number; label: string }) {
  const ratio = max > 0 ? count / max : 0;
  const tone =
    count === 0
      ? "bg-muted/70"
      : ratio <= 0.25
        ? "bg-[#33CC7A]/20"
        : ratio <= 0.5
          ? "bg-[#33CC7A]/40"
          : ratio <= 0.75
            ? "bg-[#33CC7A]/65"
            : "bg-[#33CC7A]";
  return (
    <span
      title={label}
      className={cn("block h-5 min-w-5 flex-1 border border-transparent transition-transform duration-150 hover:scale-105 hover:border-navy/20", tone)}
    />
  );
}

function KpiCard({
  title,
  value,
  suffix,
  hint,
  icon: Icon,
  percent,
  tone = "light",
}: {
  title: string;
  value: number | string;
  suffix?: string;
  hint: string;
  icon: typeof Activity;
  percent?: number;
  tone?: "primary" | "light";
}) {
  const dark = tone === "primary";
  return (
    <div
      className={cn(
        "relative overflow-hidden border px-4 py-3.5",
        dark
          ? "border-transparent bg-[linear-gradient(150deg,#112236_0%,#182f45_60%,#1f3954_100%)] text-[#FAF5F0]"
          : "border-border bg-card",
      )}
    >
      {dark && (
        <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-9 -top-10 w-32 select-none opacity-40" />
      )}
      <div className="relative flex items-start justify-between gap-2">
        <p className={cn("eyebrow", dark ? "text-[#33CC7A]" : "text-navy/60 dark:text-green")}>{title}</p>
        <span className={cn("flex size-8 shrink-0 items-center justify-center border", dark ? "border-[#FAF5F0]/20 bg-[#FAF5F0]/10 text-[#33CC7A]" : "border-border bg-paper text-navy")}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className={cn("relative mt-1.5 font-display text-2xl font-bold leading-none", dark ? "text-[#FAF5F0]" : "text-deep-navy")}>
        {typeof value === "number" ? <NumberTicker value={value} suffix={suffix} /> : <>{value}{suffix}</>}
      </p>
      <p className={cn("relative mt-1.5 text-[0.62rem] leading-4", dark ? "text-[#FAF5F0]/65" : "text-muted-foreground")}>{hint}</p>
      {typeof percent === "number" && (
        <div className={cn("relative mt-2 h-1.5 w-full overflow-hidden", dark ? "bg-[#FAF5F0]/15" : "bg-muted")}>
          <motion.span
            className="block h-full origin-left bg-[#33CC7A]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.min(1, Math.max(0, percent / 100)) }}
            transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.2 }}
          />
        </div>
      )}
    </div>
  );
}

function Card({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon: typeof Activity;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col border border-border bg-card", className)}>
      <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Icon className="size-3.5 text-navy dark:text-green" aria-hidden="true" />
        <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">{title}</h2>
        <span className="ml-auto">{action}</span>
      </header>
      {children}
    </section>
  );
}

const FEED_ICON: Record<string, typeof Activity> = {
  "approval.approved": CheckCircle2,
  "approval.rejected": AlertTriangle,
  "approval.revision_requested": AlertTriangle,
  "approval.review_started": FileCheck2,
  "document.pack_sent": Mail,
  "document.pack_forwarded": Mail,
  "document.submitted": FileCheck2,
  "document.published": CheckCircle2,
  "policy.acknowledged": ScrollText,
  "onboarding.submitted": Sparkles,
  "onboarding.approved": CheckCircle2,
};

export function ProgressBoard() {
  const data = useQuery(api.dashboard.pulse);
  const remindMember = useMutation(api.followUp.remind);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [reminding, setReminding] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  if (data === undefined) {
    return (
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading progress">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[104px] animate-pulse border border-border bg-card" />
        ))}
      </div>
    );
  }
  if (data === null) return null;

  const { rows, totals, library, viewer, meRow, teamWeekly, weekLabels, feed } = data;
  const canSeeAll = viewer.canSeeAll;
  const maxWeekly = Math.max(1, ...rows.flatMap((r) => r.weekly), 1);
  const maxTeamWeek = Math.max(1, ...teamWeekly);
  const shown = showAll ? rows : rows.slice(0, 6);
  const chartData = weekLabels.map((label, i) => ({ label, actions: teamWeekly[i] ?? 0 }));
  const actionsForMe = meRow ? meRow.pendingForAck + meRow.signaturesPending + Math.max(0, meRow.onboardingTotal - meRow.onboardingDone) : 0;

  async function sendReminder(userId: string, name: string) {
    setReminding(userId);
    try {
      const note = (notes[userId] ?? "").trim();
      await remindMember({ userId: userId as Id<"users">, note: note || undefined });
      toast.success(`Reminder sent to ${name}.`);
      setNotes((n) => ({ ...n, [userId]: "" }));
    } catch (e) {
      const message = e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Could not send the reminder.";
      toast.error(message);
    } finally {
      setReminding(null);
    }
  }

  return (
    <div className="mt-7 space-y-5">
      {/* 1. Key numbers for this person or the whole team */}
      {canSeeAll ? (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          aria-label="Team numbers"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <KpiCard
            title="Documents reviewed"
            value={totals.reviewsDone}
            icon={FileCheck2}
            tone="primary"
            hint={`${totals.reviews30} decisions in the last 30 days · ${totals.reviewsThisWeek} actions this week`}
          />
          <KpiCard
            title="Waiting in review"
            value={library.inReview}
            icon={CalendarClock}
            hint={library.overdueReview ? `${library.overdueReview} records are past their review date` : "Nothing is past its review date"}
            percent={library.total ? (library.inReview / library.total) * 100 : 0}
          />
          <KpiCard
            title="Team follow-through"
            value={totals.avgPercent}
            suffix="%"
            icon={TrendingUp}
            hint={`${totals.openAcks} acknowledgements and ${totals.pendingSignatures} signatures still open`}
            percent={totals.avgPercent}
          />
          <KpiCard
            title="Members active this week"
            value={totals.activeThisWeek}
            suffix={totals.members ? ` / ${totals.members}` : ""}
            icon={Users}
            hint={totals.needingAttention ? `${totals.needingAttention} members need attention` : "Everyone is moving on their work"}
            percent={totals.members ? (totals.activeThisWeek / totals.members) * 100 : 0}
          />
        </motion.section>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
          aria-label="Your numbers"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <KpiCard
            title="Your progress"
            value={meRow?.percent ?? 0}
            suffix="%"
            icon={TrendingUp}
            tone="primary"
            hint={meRow?.status === "attention" ? "Something needs you today" : "Your documents, signatures and policies"}
            percent={meRow?.percent ?? 0}
          />
          <KpiCard
            title="Documents you reviewed"
            value={meRow?.reviewsDone ?? 0}
            icon={FileCheck2}
            hint={`${meRow?.reviews30 ?? 0} in the last 30 days`}
          />
          <KpiCard
            title="Waiting for you"
            value={actionsForMe}
            icon={CalendarClock}
            hint={`${meRow?.pendingForAck ?? 0} to acknowledge · ${meRow?.signaturesPending ?? 0} to sign · ${Math.max(0, (meRow?.onboardingTotal ?? 0) - (meRow?.onboardingDone ?? 0))} onboarding`}
          />
          <KpiCard
            title="Your actions this week"
            value={meRow?.weekly[meRow.weekly.length - 1] ?? 0}
            icon={Activity}
            hint={`Team average: ${totals.avgPercent}% complete`}
          />
        </motion.section>
      )}

      {/* 2. Members' live progress */}
      {canSeeAll ? (
        <Card
          title="Member progress"
          icon={Users}
          action={
            <span className="font-display text-[0.56rem] uppercase tracking-[0.08em] text-muted-foreground">
              {rows.length} {rows.length === 1 ? "member" : "members"} · open one for follow-up steps
            </span>
          }
        >
          <div className="divide-y divide-border">
            {shown.map((r, i) => {
              const open = openId === r.id;
              const firstName = r.name.split(/\s+/)[0] || r.name;
              const onboardingLeft = Math.max(0, r.onboardingTotal - r.onboardingDone);
              const steps: { text: string; href: string; action: string }[] = [];
              if (r.signaturesPending > 0) steps.push({ text: `${r.signaturesPending} ${r.signaturesPending === 1 ? "document is" : "documents are"} still waiting for ${firstName}'s signature.`, href: "/signatures?tab=emails", action: "Open sent emails" });
              if (r.pendingForAck > 0) steps.push({ text: `${r.pendingForAck} ${r.pendingForAck === 1 ? "policy is" : "policies are"} waiting to be acknowledged.`, href: "/policies", action: "Open policies" });
              if (onboardingLeft > 0) steps.push({ text: `${onboardingLeft} onboarding ${onboardingLeft === 1 ? "document is" : "documents are"} not finished.`, href: "/library", action: "Send a pack" });
              if (r.reviewsChanges > 0) steps.push({ text: `${r.reviewsChanges} ${r.reviewsChanges === 1 ? "review came" : "reviews came"} back with changes.`, href: "/documents", action: "Open documents" });
              if (!r.activeThisWeek) steps.push({ text: "No recorded activity in the last 7 days.", href: "/calendar", action: "Book a check-in" });
              if (steps.length === 0) steps.push({ text: `${firstName} has nothing outstanding. Check their work at your next team review.`, href: "/workspace", action: "Open your workspace" });
              return (
                <div key={r.id} className={cn("transition-colors", open && "bg-paper/60 dark:bg-muted/20")}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : r.id)}
                    aria-expanded={open}
                    className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-paper/70 dark:hover:bg-muted/30 sm:grid-cols-[auto_minmax(0,1.15fr)_minmax(0,1fr)_auto_auto]"
                  >
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full font-display text-[0.64rem] font-bold", r.status === "attention" ? "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200" : "bg-deep-navy text-[#FAF5F0]")}>
                      {initials(r.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-display text-[0.8rem] font-semibold text-deep-navy">{r.name}</span>
                        {r.id === data.me && <span className="bg-[#33CC7A]/15 px-1.5 py-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.08em] text-[#13643A] dark:text-[#6FF0A8]">You</span>}
                      </span>
                      <span className="block truncate text-[0.62rem] text-muted-foreground">
                        {r.roleLabel}{r.department ? ` · ${r.department}` : ""}
                      </span>
                    </span>
                    <span className="hidden min-w-0 sm:block">
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden bg-muted">
                          <motion.span
                            className={cn("block h-full origin-left", r.status === "attention" ? "bg-amber-500" : "bg-[#33CC7A]")}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: r.percent / 100 }}
                            transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.05 + Math.min(i, 8) * 0.03 }}
                          />
                        </span>
                        <span className="w-9 shrink-0 text-right font-display text-[0.66rem] font-bold text-deep-navy">{r.percent}%</span>
                      </span>
                      <span className="mt-1 block truncate text-[0.58rem] text-muted-foreground">
                        {r.reviewsDone} reviewed · {r.acksDone}/{r.acksRequired} acknowledged · {r.signedCount} signed · {r.onboardingDone}/{r.onboardingTotal} onboarding
                      </span>
                    </span>
                    <span className={cn("hidden shrink-0 px-2 py-0.5 text-[0.54rem] font-semibold uppercase tracking-[0.06em] sm:inline-block", STATUS_CLASS[r.status])}>
                      {STATUS_LABEL[r.status]}
                    </span>
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
                  </button>

                  {open && (
                    <div className="border-t border-dashed border-border px-4 py-3">
                    <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
                      <div>
                        <p className="eyebrow text-navy/55">Last 8 weeks of activity</p>
                        <div className="mt-2 flex items-end gap-1">
                          {r.weekly.map((count, w) => (
                            <span key={w} className="flex flex-1 flex-col items-center gap-1">
                              <span className="flex h-14 w-full items-end justify-center bg-muted/50" title={`${weekLabels[w]}: ${count} actions`}>
                                <motion.span
                                  className="block w-full bg-[#33CC7A]"
                                  initial={{ height: 0 }}
                                  animate={{ height: `${Math.max(count ? 12 : 0, (count / Math.max(1, ...r.weekly)) * 100)}%` }}
                                  transition={{ duration: 0.45, ease: EASE_OUT, delay: w * 0.03 }}
                                />
                              </span>
                              <span className="font-mono text-[0.48rem] text-muted-foreground">{weekLabels[w]?.split(" ")[0]}</span>
                            </span>
                          ))}
                        </div>
                        <p className="mt-2 text-[0.6rem] text-muted-foreground">
                          {r.lastActive ? `Last active ${relativeTime(r.lastActive)}` : "No recorded activity yet"}
                          {r.reviewsChanges ? ` · ${r.reviewsChanges} review ${r.reviewsChanges === 1 ? "change" : "changes"} requested` : ""}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[0.64rem]">
                        {[
                          ["Reviewed", `${r.reviewsApproved}/${r.reviewsDone} approved`],
                          ["Approvals in 30 days", String(r.reviews30)],
                          ["Policies", `${r.acksDone}/${r.acksRequired}`],
                          ["Signatures", `${r.signedCount} signed${r.signaturesPending ? `, ${r.signaturesPending} pending` : ""}`],
                          ["Onboarding", `${r.onboardingDone}/${r.onboardingTotal}`],
                          ["Status", STATUS_LABEL[r.status]],
                        ].map(([k, v]) => (
                          <div key={k} className="border border-border bg-card px-2.5 py-2">
                            <p className="text-[0.54rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{k}</p>
                            <p className="mt-0.5 font-display font-semibold text-deep-navy">{v}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-border pt-3">
                      <p className="eyebrow text-navy/55">Follow-up steps for {firstName}</p>
                      <ol className="mt-2 space-y-1.5">
                        {steps.map((s, idx) => (
                          <li key={s.text} className="flex items-start gap-2 text-[0.68rem] leading-5">
                            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center bg-deep-navy font-mono text-[0.54rem] text-[#FAF5F0]">{idx + 1}</span>
                            <span className="min-w-0 flex-1 text-deep-navy">
                              {s.text}{" "}
                              <Link to={s.href} className="font-semibold text-navy underline underline-offset-2 hover:text-green-dark dark:text-green">
                                {s.action}
                              </Link>
                            </span>
                          </li>
                        ))}
                      </ol>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <label htmlFor={`note-${r.id}`} className="sr-only">Note for {firstName}</label>
                        <Input
                          id={`note-${r.id}`}
                          value={notes[r.id] ?? ""}
                          onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                          placeholder="Add a short note (optional)"
                          className="h-8 flex-1 rounded-none text-[0.7rem]"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={reminding === r.id}
                          onClick={() => void sendReminder(r.id, firstName)}
                          className="rounded-none bg-deep-navy font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-paper hover:bg-navy"
                        >
                          {reminding === r.id ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <BellRing className="mr-1.5 size-3.5" />}
                          Send reminder
                        </Button>
                      </div>
                      <p className="mt-1.5 text-[0.58rem] text-muted-foreground">
                        Sends {firstName} a Hub notification and an email that points to their open work.
                      </p>
                    </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {rows.length > 6 && (
            <div className="border-t border-border px-4 py-2 text-center">
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                className="inline-flex cursor-pointer items-center gap-1 font-display text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green"
              >
                {showAll ? "Show fewer members" : `Show all ${rows.length} members`} <ChevronDown className={cn("size-3 transition-transform", showAll && "rotate-180")} />
              </button>
            </div>
          )}
        </Card>
      ) : (
        <Card title="Your progress" icon={TrendingUp}>
          <div className="grid gap-4 p-4 md:grid-cols-[auto_1fr_1fr]">
            <div className="flex items-center gap-4">
              <Ring percent={meRow?.percent ?? 0} size={84} />
              <div>
                <p className="font-display text-sm font-bold text-deep-navy">{viewer.name}</p>
                <p className="text-[0.66rem] text-muted-foreground">
                  {viewer.roleLabel}{viewer.department ? ` · ${viewer.department}` : ""}
                </p>
                <span className={cn("mt-1.5 inline-block px-2 py-0.5 text-[0.54rem] font-semibold uppercase tracking-[0.06em]", STATUS_CLASS[meRow?.status ?? "in_progress"])}>
                  {STATUS_LABEL[meRow?.status ?? "in_progress"]}
                </span>
              </div>
            </div>
            <div className="space-y-2.5">
              {[
                ["Onboarding documents", meRow ? `${meRow.onboardingDone} of ${meRow.onboardingTotal}` : "0 of 0", meRow?.onboardingTotal ? (meRow.onboardingDone / meRow.onboardingTotal) * 100 : 0],
                ["Policies acknowledged", meRow ? `${meRow.acksDone} of ${meRow.acksRequired}` : "0 of 0", meRow?.acksRequired ? (meRow.acksDone / meRow.acksRequired) * 100 : 100],
                ["Documents signed", meRow ? `${meRow.signedCount} signed${meRow.signaturesPending ? `, ${meRow.signaturesPending} pending` : ""}` : "0", meRow && meRow.signedCount + meRow.signaturesPending ? (meRow.signedCount / (meRow.signedCount + meRow.signaturesPending)) * 100 : 100],
              ].map(([label, value, pct]) => (
                <div key={label as string}>
                  <div className="flex items-center justify-between text-[0.66rem]">
                    <span className="font-semibold text-deep-navy">{label as string}</span>
                    <span className="text-muted-foreground">{value as string}</span>
                  </div>
                  <span className="mt-1 block h-1.5 overflow-hidden bg-muted">
                    <motion.span
                      className="block h-full origin-left bg-[#33CC7A]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Math.min(1, Math.max(0, (pct as number) / 100)) }}
                      transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
                    />
                  </span>
                </div>
              ))}
            </div>
            <div>
              <p className="eyebrow text-navy/55">Next steps</p>
              <ul className="mt-2 space-y-1.5 text-[0.68rem]">
                {(meRow?.pendingForAck ?? 0) > 0 && (
                  <li><Link to="/policies" className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-2 hover:text-green-dark"><ScrollText className="size-3.5" /> Read and acknowledge {meRow?.pendingForAck} policies</Link></li>
                )}
                {(meRow?.signaturesPending ?? 0) > 0 && (
                  <li><Link to="/signatures" className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-2 hover:text-green-dark"><PenLine className="size-3.5" /> Sign {meRow?.signaturesPending} documents</Link></li>
                )}
                {meRow && meRow.onboardingTotal - meRow.onboardingDone > 0 && (
                  <li><Link to="/onboarding" className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-2 hover:text-green-dark"><Sparkles className="size-3.5" /> Finish {meRow.onboardingTotal - meRow.onboardingDone} onboarding documents</Link></li>
                )}
                {actionsForMe === 0 && (
                  <li className="flex items-center gap-1.5 text-muted-foreground"><CheckCircle2 className="size-3.5 text-green-dark" /> Nothing is waiting for you today.</li>
                )}
                <li className="pt-1 text-[0.6rem] text-muted-foreground">
                  {meRow?.reviewsDone ? `You have reviewed ${meRow.reviewsDone} ${meRow.reviewsDone === 1 ? "document" : "documents"}.` : "Documents you review appear here as soon as you decide on them."}
                </li>
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* 3. Activity heat map, weekly chart and recent activity */}
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Card
          title={canSeeAll ? "Team activity heat map" : "Your activity"}
          icon={Flame}
          action={
            <span className="inline-flex items-center gap-1 text-[0.54rem] text-muted-foreground">
              Less <span className="inline-flex gap-0.5"><span className="size-2 bg-muted/70" /><span className="size-2 bg-[#33CC7A]/40" /><span className="size-2 bg-[#33CC7A]" /></span> More
            </span>
          }
        >
          <div className="overflow-x-auto p-4">
            <div className="min-w-[420px]">
              <div className="mb-1.5 flex items-center gap-2 pl-[7.5rem]">
                {weekLabels.map((l) => (
                  <span key={l} className="flex-1 text-center font-mono text-[0.5rem] uppercase text-muted-foreground">{l.split(" ")[0]}</span>
                ))}
              </div>
              <div className="space-y-1">
                {(canSeeAll ? rows : rows).slice(0, canSeeAll ? 10 : 1).map((r) => (
                  <div key={r.id} className="flex items-center gap-2">
                    <span className="w-[7.25rem] shrink-0 truncate text-[0.64rem] font-semibold text-deep-navy" title={`${r.name} · ${r.roleLabel}`}>{r.name}</span>
                    {r.weekly.map((count, w) => (
                      <HeatCell key={w} count={count} max={maxWeekly} label={`${r.name}, week of ${weekLabels[w]}: ${count} ${count === 1 ? "action" : "actions"}`} />
                    ))}
                    <span className="w-7 shrink-0 text-right font-mono text-[0.55rem] text-muted-foreground">{r.weekly.reduce((a, b) => a + b, 0)}</span>
                  </div>
                ))}
              </div>
              {!canSeeAll && (
                <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
                  This is your activity over the last 8 weeks: approvals, submissions, signatures and acknowledgements recorded in the Hub.
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card title="Recent activity" icon={Activity}>
          <ul className="max-h-[19.5rem] divide-y divide-border overflow-y-auto">
            {feed.length === 0 ? (
              <li className="px-4 py-8 text-center text-[0.68rem] text-muted-foreground">
                No recorded activity yet. Actions appear here as people review, sign and publish.
              </li>
            ) : (
              feed.slice(0, 8).map((f) => {
                const Icon = FEED_ICON[f.action] ?? Activity;
                return (
                  <li key={f.id} className="flex items-start gap-2.5 px-4 py-2.5">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center border border-border bg-paper text-navy">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.72rem] font-semibold text-deep-navy">{f.actor}</span>
                      <span className="block truncate text-[0.64rem] text-muted-foreground">
                        {f.label}{f.targetId ? ` · ${f.targetId}` : ""}
                      </span>
                      {f.detail && <span className="mt-0.5 block truncate text-[0.58rem] text-muted-foreground/80">{f.detail}</span>}
                    </span>
                    <span className="shrink-0 font-mono text-[0.52rem] uppercase text-muted-foreground/70">{relativeTime(f.at)}</span>
                  </li>
                );
              })
            )}
          </ul>
        </Card>
      </div>

      {canSeeAll && (
        <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <Card
            title="Weekly team activity"
            icon={BarChart3}
            action={<span className="font-display text-[0.56rem] uppercase tracking-[0.08em] text-muted-foreground">Last 8 weeks</span>}
          >
            <div className="h-44 px-2 py-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 10, bottom: 0, left: -18 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 3" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} />
                  <Tooltip
                    cursor={{ fill: "color-mix(in oklab, var(--navy) 6%, transparent)" }}
                    contentStyle={{ borderRadius: 0, border: "1px solid var(--border)", background: "var(--card)", fontSize: 11 }}
                    formatter={(value) => [`${value} actions`, "Team"]}
                  />
                  <Bar dataKey="actions" fill="#33CC7A" radius={[1, 1, 0, 0]} animationBegin={120} animationDuration={650} animationEasing="ease-out" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="border-t border-border px-4 py-2 text-[0.58rem] text-muted-foreground">
              {teamWeekly[teamWeekly.length - 1] ?? 0} actions this week against a peak of {maxTeamWeek}.
            </p>
          </Card>

          <Card title="Library pulse" icon={ShieldCheck}>
            <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
              {[
                ["Published", library.published, "Live records"],
                ["In review", library.inReview, "Waiting for a decision"],
                ["Past review date", library.overdueReview, "Needs a refresh"],
                ["Policies to sign", library.requiringAck, "Need acknowledgement"],
              ].map(([label, value, hint]) => (
                <div key={label as string} className="bg-card px-4 py-3">
                  <p className="font-display text-xl font-bold leading-none text-deep-navy"><NumberTicker value={value as number} /></p>
                  <p className="mt-1.5 text-[0.56rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label as string}</p>
                  <p className="text-[0.56rem] text-muted-foreground/80">{hint as string}</p>
                </div>
              ))}
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[0.62rem]">
              <span className="text-muted-foreground">{library.total} live records in the library.</span>
              <Link to="/progress" className="inline-flex items-center gap-1 font-display font-semibold uppercase tracking-[0.08em] text-navy hover:text-green-dark dark:text-green">
                Full progress view <ArrowRight className="size-3" />
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
