/** Your profile: details, avatar colour, reading and calendar choices, notices, and role duties. */
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { SavedSignatureCard } from "@/components/saved-signature-card";
import { PageHeader, SectionLabel } from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { roleLabel } from "@/lib/taxonomy";
import { AREA_LABEL, areaFor } from "@/lib/role-tasks";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Palette,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

const COLORS = ["#112236", "#1f3954", "#1a8f52", "#33cc7a", "#b8722c", "#7a3e9d", "#a33a3a", "#2b6f8f"];

const KINDS: [string, string, string][] = [
  ["approval", "Approvals and decisions", "Records waiting for a decision."],
  ["reminder", "Due dates and reminders", "Review dates, renewals and retention."],
  ["calendar", "Late calendar items", "Work that passes its date on your calendar."],
  ["signature", "Signature requests", "Documents sent to you to sign."],
  ["onboarding", "Onboarding updates", "Pack progress and approval."],
  ["share", "Shared documents", "Records another person shares with you."],
  ["document", "Document changes", "New versions and status changes."],
  ["system", "System notices", "Library updates and maintenance."],
];

const READER_SIZES: [string, string][] = [
  ["normal", "Normal"],
  ["large", "Large"],
  ["xlarge", "Extra large"],
];

const CALENDAR_VIEWS: [string, string][] = [
  ["month", "Month"],
  ["week", "Week"],
  ["agenda", "Agenda list"],
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "GC";
}

export default function ProfilePage() {
  const me = useQuery(api.profile.me);
  const save = useMutation(api.profile.save);
  const setMute = useMutation(api.profile.setMute);
  const setEmailMute = useMutation(api.profile.setEmailMute);
  const toggle = useMutation(api.profile.toggleTask);
  const reset = useMutation(api.profile.resetTasks);

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [about, setAbout] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [readerSize, setReaderSize] = useState("normal");
  const [focus, setFocus] = useState(false);
  const [calendarView, setCalendarView] = useState("month");
  const [digest, setDigest] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me || loaded) return;
    setName(me.name);
    setTitle(me.title);
    setDepartment(me.department);
    setAbout(me.about);
    setColor(me.avatarColor || COLORS[0]);
    setReaderSize(me.prefs.readerSize ?? "normal");
    setFocus(Boolean(me.prefs.focus));
    setCalendarView(me.prefs.calendarView ?? "month");
    setDigest(me.prefs.digest !== false);
    setLoaded(true);
  }, [me, loaded]);

  if (!me) {
    return (
      <AppShell>
        <div className="flex justify-center py-24">
          <Loader2 className="size-5 animate-spin text-navy" />
        </div>
      </AppShell>
    );
  }

  const done = me.tasks.filter((t) => t.done).length;
  const percent = me.tasks.length ? Math.round((done / me.tasks.length) * 100) : 0;
  const muted = new Set(me.mutes);
  const emailMuted = new Set(me.emailMutes ?? []);

  async function submit() {
    setBusy(true);
    try {
      await save({
        name,
        title,
        department,
        about,
        avatarColor: color,
        prefs: { readerSize, focus, calendarView, digest },
      });
      toast.success("Your profile is saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Your profile"
        title={me.name || "Your profile"}
        description={`${roleLabel(me.role)}${me.department ? ` · ${me.department}` : ""}. Set how the Hub looks and behaves for you.`}
        actions={
          <Button asChild variant="outline" className="rounded-none border-border">
            <Link to="/workspace">
              My workspace <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.05fr_1fr]">
        {/* Identity */}
        <section className="border border-border bg-card">
          <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
            <UserRound className="size-3.5 text-navy dark:text-green" />
            <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">
              Your details
            </h2>
            <span className="ml-auto font-mono text-[0.55rem] text-muted-foreground">{me.email}</span>
          </header>
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-4">
              <span
                className="flex size-14 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold text-paper"
                style={{ background: color }}
              >
                {initials(name || me.name)}
              </span>
              <div className="min-w-0">
                <p className="font-display text-[0.82rem] font-semibold text-deep-navy">{name || me.name}</p>
                <p className="text-[0.66rem] text-muted-foreground">
                  {title || "No title yet"} · {roleLabel(me.role)}
                </p>
                {me.onboardingApproved ? (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[0.58rem] text-green-dark dark:text-green">
                    <CheckCircle2 className="size-3" /> Onboarding approved
                    {me.approvedBy ? ` by ${me.approvedBy}` : ""}
                  </p>
                ) : (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[0.58rem] text-amber-700 dark:text-amber-300">
                    <ShieldCheck className="size-3" /> Onboarding still open
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="p-name" className="eyebrow text-navy/60">Name</Label>
                <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-none" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="p-title" className="eyebrow text-navy/60">Role or title</Label>
                <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 rounded-none" placeholder="e.g. Event lead" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="p-dept" className="eyebrow text-navy/60">Team</Label>
                <Input id="p-dept" value={department} onChange={(e) => setDepartment(e.target.value)} className="h-9 rounded-none" placeholder="e.g. Operations" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="p-about" className="eyebrow text-navy/60">About you (optional)</Label>
                <Textarea
                  id="p-about"
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  rows={2}
                  maxLength={600}
                  placeholder="What you look after, and how to reach you."
                  className="rounded-none text-[0.74rem]"
                />
              </div>
            </div>

            <div>
              <p className="eyebrow mb-1.5 flex items-center gap-1.5 text-navy/60">
                <Palette className="size-3" /> Avatar colour
              </p>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Use colour ${c}`}
                    onClick={() => setColor(c)}
                    className={cn(
                      "size-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110",
                      color === c ? "border-deep-navy dark:border-green" : "border-transparent",
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-border pt-3">
              {[
                ["Records added", me.stats.created],
                ["Favourites", me.stats.favourites],
                ["Policies read", me.stats.acknowledged],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <p className="font-display text-base font-bold leading-none text-deep-navy">{value as number}</p>
                  <p className="mt-1 text-[0.56rem] uppercase tracking-[0.06em] text-muted-foreground">{label as string}</p>
                </div>
              ))}
            </div>

            <Button
              onClick={() => void submit()}
              disabled={busy || !name.trim()}
              className="w-full cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy sm:w-auto"
            >
              {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : null} Save profile
            </Button>
          </div>
        </section>

        <div className="space-y-4">
          {/* How the Hub reads for you */}
          <section className="border border-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <BookOpen className="size-3.5 text-navy dark:text-green" />
              <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">
                Reading and calendar
              </h2>
            </header>
            <div className="space-y-3 p-4">
              <div>
                <p className="mb-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">Text size in long documents</p>
                <div className="flex border border-border">
                  {READER_SIZES.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setReaderSize(value)}
                      className={cn(
                        "flex-1 cursor-pointer px-2 py-1.5 text-[0.68rem] font-semibold",
                        readerSize === value ? "bg-navy text-paper" : "bg-card text-navy hover:bg-paper dark:text-paper",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  <CalendarDays className="size-3" /> Calendar opens in
                </p>
                <div className="flex border border-border">
                  {CALENDAR_VIEWS.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCalendarView(value)}
                      className={cn(
                        "flex-1 cursor-pointer px-2 py-1.5 text-[0.68rem] font-semibold",
                        calendarView === value ? "bg-navy text-paper" : "bg-card text-navy hover:bg-paper dark:text-paper",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-[0.7rem]">
                <input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} className="mt-0.5 size-3.5 accent-[#33cc7a]" />
                <span>
                  Start long documents in focus mode
                  <span className="block text-[0.6rem] text-muted-foreground">One column, quiet edges, reader controls still on.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-[0.7rem]">
                <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} className="mt-0.5 size-3.5 accent-[#33cc7a]" />
                <span>
                  Send my morning summary
                  <span className="block text-[0.6rem] text-muted-foreground">One email each morning with the day ahead.</span>
                </span>
              </label>
              <p className="text-[0.58rem] text-muted-foreground">Press Save profile to keep these choices.</p>
            </div>
          </section>

          {/* Notices */}
          <section className="border border-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <BellRing className="size-3.5 text-navy dark:text-green" />
              <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">
                Notices you receive
              </h2>
            </header>
            <ul className="divide-y divide-border">
              {KINDS.map(([kind, label, hint]) => (
                <li key={kind} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-2">
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block text-[0.7rem] font-semibold text-deep-navy">{label}</span>
                    <span className="block text-[0.58rem] text-muted-foreground">{hint}</span>
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[0.6rem] text-muted-foreground">
                    <input
                      type="checkbox"
                      aria-label={`Show ${label} in the Hub`}
                      checked={!muted.has(kind)}
                      onChange={(e) =>
                        void setMute({ kind, muted: !e.target.checked }).catch(() =>
                          toast.error("Could not change that notice."),
                        )
                      }
                      className="size-3.5 cursor-pointer accent-[#33cc7a]"
                    />
                    Hub
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[0.6rem] text-muted-foreground">
                    <input
                      type="checkbox"
                      aria-label={`Receive ${label} by email`}
                      checked={!emailMuted.has(kind)}
                      onChange={(e) =>
                        void setEmailMute({ kind, muted: !e.target.checked }).catch(() =>
                          toast.error("Could not change that email setting."),
                        )
                      }
                      className="size-3.5 cursor-pointer accent-[#33cc7a]"
                    />
                    Email
                  </label>
                </li>
              ))}
            </ul>
            <p className="border-t border-border px-4 py-2 text-[0.56rem] text-muted-foreground">
              First box: show the notice in the Hub and as a device alert. Second box: send it by email.
              The morning summary email follows the second box for "Due dates and reminders". Turn device alerts on from the bell in the top bar.
            </p>
          </section>
        </div>
      </div>

      <SavedSignatureCard name={me.name} />

      {/* Duties */}
      <section className="mt-5 border border-border bg-card">
        <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2.5">
          <Sparkles className="size-3.5 text-navy dark:text-green" />
          <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">
            Duties for {AREA_LABEL[areaFor(me.role, me.department)]}
          </h2>
          <span className="ml-auto flex items-center gap-3">
            <span className="font-mono text-[0.56rem] text-muted-foreground">{done}/{me.tasks.length} done</span>
            <button
              type="button"
              onClick={() => void reset()}
              className="cursor-pointer font-display text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground hover:text-navy dark:hover:text-green"
            >
              Clear ticks
            </button>
          </span>
        </header>
        <div className="h-1 w-full bg-muted">
          <div className="h-full bg-green transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
        <ul className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
          {me.tasks.map((task) => (
            <li key={task.id} className="bg-card">
              <label className="flex cursor-pointer items-start gap-2.5 px-4 py-2.5 hover:bg-paper dark:hover:bg-muted/40">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => void toggle({ taskId: task.id })}
                  className="mt-0.5 size-3.5 shrink-0 accent-[#33cc7a]"
                />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[0.7rem] leading-5 text-deep-navy", task.done && "line-through opacity-55")}>
                    {task.title}
                  </span>
                  <span className="text-[0.55rem] uppercase tracking-[0.06em] text-muted-foreground">{task.cadence}</span>
                </span>
                {task.href && (
                  <Link to={task.href} className="mt-0.5 text-navy/40 hover:text-navy dark:text-paper/40" aria-label={`Open ${task.title}`}>
                    <ExternalLink className="size-3" />
                  </Link>
                )}
              </label>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
