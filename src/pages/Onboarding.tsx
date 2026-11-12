import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatusBadge } from "@/components/institutional";
import { LogoMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, BookOpen, CheckCircle2, Circle, Download, FileSignature, LayoutTemplate, Loader2, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";

const FOLDER_META: Record<string, { icon: typeof BookOpen; note: string; dark?: boolean }> = {
  "Read first": { icon: BookOpen, note: "Get to know us: who we are, how we work and how to use our systems." },
  Policies: { icon: ScrollText, note: "Read and acknowledge. Each policy is completed when you acknowledge its current version." },
  "Sign and return": { icon: FileSignature, note: "Complete and return before you start. Your lead tells you which apply to your role.", dark: true },
  Templates: { icon: LayoutTemplate, note: "For use when needed." },
};

export default function OnboardingPage() {
  const data = useQuery(api.onboarding.pack);
  const team = useQuery(api.onboarding.team);
  const setDone = useMutation(api.onboarding.setDone);
  const acknowledge = useMutation(api.documents.acknowledge);

  const percent = data && data.total ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Joining The Gathering & Co."
        title="Onboarding pack"
        description="Everything we send to people joining us in any capacity, with the original files to download. Tick each document off as you read or return it; policies are completed when you acknowledge them."
      />

      <section className="relative mt-8 overflow-hidden border-t-[3px] border-green bg-navy px-6 py-7 text-paper sm:px-9">
        <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-16 -top-24 w-[380px] select-none opacity-70" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <LogoMark tone="paper" className="size-20" />
            <div>
              <p className="eyebrow text-green">Your progress</p>
              <p className="mt-1 font-display text-3xl font-bold">
                {data ? `${data.completed} of ${data.total}` : "—"}
                <span className="ml-2 text-base font-medium text-paper/70">documents complete</span>
              </p>
            </div>
          </div>
          <div className="w-full max-w-sm">
            <Progress value={percent} className="h-2 bg-paper/15 [&>div]:bg-green" />
            <p className="mt-2 text-[0.7rem] text-paper/70">
              Questions? Ask your lead or email <a className="font-semibold text-green" href="mailto:info@thegatheringandco.online">info@thegatheringandco.online</a>.
            </p>
          </div>
        </div>
      </section>

      {data === undefined ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-navy" /></div>
      ) : data === null || data.total === 0 ? (
        <div className="mt-8 border border-border bg-card px-6 py-10 text-center">
          <p className="font-display text-sm font-semibold text-deep-navy">The information pack has not been added yet</p>
          <p className="mt-2 text-xs text-muted-foreground">An administrator can add it from Administration → Library update.</p>
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {data.folders.filter((f) => f.items.length).map((folder, fi) => {
            const meta = FOLDER_META[folder.name] ?? FOLDER_META["Read first"];
            const Icon = meta.icon;
            return (
              <motion.section key={folder.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: fi * 0.06 }}>
                <div className={cn("flex items-center gap-3 px-4 py-3", meta.dark ? "bg-navy text-paper" : "bg-secondary text-navy")}>
                  <span className={cn("flex size-8 items-center justify-center rounded-full", meta.dark ? "bg-green text-navy" : "bg-navy text-green")}>
                    <span className="font-display text-xs font-bold">{fi + 1}</span>
                  </span>
                  <div className="flex-1">
                    <h2 className="flex items-center gap-2 font-display text-[0.95rem] font-bold"><Icon className="size-4" /> {folder.name}</h2>
                    <p className={cn("text-[0.68rem]", meta.dark ? "text-paper/70" : "text-muted-foreground")}>{meta.note}</p>
                  </div>
                  <span className={cn("font-display text-[0.7rem] font-semibold", meta.dark ? "text-green" : "text-[#1A8F52]")}>
                    {folder.items.filter((i) => i.done).length}/{folder.items.length}
                  </span>
                </div>
                <ul className="divide-y divide-border border-x border-b border-border bg-card">
                  {folder.items.map((item) => (
                    <li key={item._id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        aria-label={item.done ? `Mark ${item.title} as not done` : `Mark ${item.title} as done`}
                        disabled={item.requiresAck}
                        title={item.requiresAck ? "Completed by acknowledging the policy" : undefined}
                        onClick={async () => {
                          try { await setDone({ ref: item.ref, done: !item.done }); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update."); }
                        }}
                        className="shrink-0 cursor-pointer self-start text-navy disabled:cursor-default sm:self-center"
                      >
                        {item.done ? <CheckCircle2 className="size-5 text-[#1A8F52]" /> : <Circle className="size-5 text-navy/40" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[0.6rem] text-muted-foreground">{item.ref}</span>
                          <Link to={`/documents/${item._id}`} className="font-display text-[0.84rem] font-semibold text-deep-navy hover:text-[#1A8F52]">{item.title}</Link>
                          {item.status !== "published" && <StatusBadge status={item.status} />}
                        </div>
                        <p className="mt-1 text-[0.72rem] leading-5 text-muted-foreground">{item.description}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {item.files.map((f) => (
                          <Button key={f.url} asChild size="sm" variant="outline" className="h-8 cursor-pointer rounded-none px-2.5 text-[0.66rem]">
                            <a href={f.url} download><Download className="mr-1 size-3" /> {f.format}</a>
                          </Button>
                        ))}
                        {item.requiresAck && !item.acknowledged && (
                          <Button size="sm" className="h-8 cursor-pointer rounded-none bg-navy px-3 text-[0.66rem] text-paper hover:bg-deep-navy"
                            onClick={async () => {
                              try { await acknowledge({ documentId: item._id }); toast.success(`${item.title} acknowledged (v${item.version}).`); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not acknowledge."); }
                            }}>
                            Acknowledge
                          </Button>
                        )}
                        <Button asChild size="sm" variant="ghost" className="h-8 cursor-pointer rounded-none px-2 text-[0.66rem]">
                          <Link to={`/documents/${item._id}`}>Open <ArrowRight className="ml-1 size-3" /></Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </motion.section>
            );
          })}
        </div>
      )}

      {team && team.length > 0 && (
        <section className="mt-12">
          <p className="eyebrow text-[#1A8F52]">For leads</p>
          <h2 className="mt-1 font-display text-xl font-bold text-deep-navy">Team onboarding</h2>
          <div className="mt-4 overflow-x-auto border border-border bg-card">
            <table className="w-full text-left text-[0.74rem]">
              <thead className="bg-navy text-paper">
                <tr>
                  <th className="px-4 py-2.5 font-display font-semibold">Name</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Pack</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Policies acknowledged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {team.map((row) => (
                  <tr key={row.userId}>
                    <td className="px-4 py-2.5 font-semibold text-deep-navy">{row.name}</td>
                    <td className="px-4 py-2.5 capitalize text-muted-foreground">{row.role}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Progress value={row.total ? (row.completed / row.total) * 100 : 0} className="h-1.5 w-28 [&>div]:bg-green" />
                        <span className="text-muted-foreground">{row.completed}/{row.total}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{row.policiesAcknowledged}/{row.policies}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppShell>
  );
}
