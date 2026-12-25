import { Link } from "react-router";
import type { Id } from "@/convex/_generated/dataModel";
import { useDownloadChecker, useRecordDownload } from "@/components/download-access";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatusBadge } from "@/components/institutional";
import { LogoMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { FilePreviewDialog, type PreviewFile } from "@/components/file-preview";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock3,
  Download,
  Eye,
  FileSignature,
  LayoutTemplate,
  Loader2,
  Lock,
  ScrollText,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const FOLDER_META: Record<string, { icon: typeof BookOpen; note: string; dark?: boolean }> = {
  "Read first": { icon: BookOpen, note: "Get to know us: who we are, how we work and how to use our systems." },
  Policies: { icon: ScrollText, note: "Read and acknowledge. Each policy is completed when you acknowledge its current version." },
  "Sign and return": { icon: FileSignature, note: "Complete and return before you start. Your lead tells you which apply to your role.", dark: true },
  Templates: { icon: LayoutTemplate, note: "For use when needed." },
};

function Ring({ percent }: { percent: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, percent) / 100) * circumference;
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 96 96" className="size-28 -rotate-90">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="rgba(250,245,240,0.15)" strokeWidth="8" />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="#33cc7a"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-bold leading-none text-paper">{percent}%</span>
        <span className="mt-1 font-display text-[0.5rem] uppercase tracking-[0.14em] text-paper/55">complete</span>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const { user } = useAuth();
  const data = useQuery(api.onboarding.pack);
  const team = useQuery(api.onboarding.team);
  const pending = useQuery(api.onboarding.pending);
  const setDone = useMutation(api.onboarding.setDone);
  const acknowledge = useMutation(api.documents.acknowledge);
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Id<"documents"> | undefined>(undefined);
  const canDownload = useDownloadChecker();
  const recordFile = useRecordDownload();
  const [memberDetail, setMemberDetail] = useState<any>(null);
  const submit = useMutation(api.onboarding.submit);
  const approve = useMutation(api.onboarding.approve);

  const percent = data?.percent ?? 0;
  const isApprover = user?.role === "admin" || user?.role === "ceo" || user?.role === "ops";

  async function sendForApproval() {
    try {
      await submit({});
      toast.success("Pack sent. An administrator will check it and open the rest of the library.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send the pack.");
    }
  }

  async function approveMember(userId: string, name: string) {
    try {
      await approve({ userId: userId as never });
      toast.success(`${name} approved. Other department records are now open to them.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not approve this person.");
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Joining The Gathering & Co."
        title="Onboarding pack"
        description="Your pack follows your role and department. Tick each document off as you read or return it; policies are completed when you acknowledge them."
      />

      {/* Progress band */}
      <section className="relative mt-8 overflow-hidden border-t-[3px] border-green bg-[linear-gradient(150deg,#112236_0%,#182f45_60%,#1f3954_100%)] px-6 py-7 text-paper sm:px-9">
        <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-16 -top-24 w-[380px] select-none opacity-70" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <Ring percent={percent} />
            <div>
              <p className="eyebrow text-green">{data?.roleLabel ? `Pack for ${data.roleLabel}` : "Your progress"}</p>
              <p className="mt-1 font-display text-3xl font-bold">
                {data ? `${data.completed} of ${data.total}` : "—"}
                <span className="ml-2 text-base font-medium text-paper/70">documents complete</span>
              </p>
              {data?.department && <p className="mt-1 text-[0.7rem] text-paper/60">Department · {data.department}</p>}
            </div>
          </div>
          <div className="w-full max-w-sm">
            <Progress value={percent} className="h-2 bg-paper/15 [&>div]:bg-green" />
            <p className="mt-2 text-[0.7rem] leading-5 text-paper/70">
              Questions? Ask your lead or email <a className="font-semibold text-green" href="mailto:hello@thegatheringandco.online">hello@thegatheringandco.online</a>.
            </p>
            {data?.canSubmit && (
              <Button size="sm" onClick={() => void sendForApproval()} className="mt-3 cursor-pointer rounded-none bg-green font-display text-[0.66rem] uppercase tracking-[0.1em] text-[#112236] hover:bg-green/90">
                <Send className="mr-1.5 size-3.5" /> Send for approval
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Approval state */}
      {data?.approvedAt && (
        <div className="mt-5 flex items-start gap-3 border-l-[3px] border-green bg-card px-4 py-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green-dark" />
          <p className="text-[0.74rem] leading-6 text-muted-foreground">
            <b className="font-display text-deep-navy">Pack approved.</b> {data.approvedBy ?? "An administrator"} approved it. Records from other departments are now open to you.
          </p>
        </div>
      )}
      {data?.awaitingApproval && (
        <div className="mt-5 flex items-start gap-3 border-l-[3px] border-chart-3 bg-card px-4 py-3">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-chart-3" />
          <p className="text-[0.74rem] leading-6 text-muted-foreground">
            <b className="font-display text-deep-navy">With the team.</b> Your pack was sent for approval. Records from other departments open when it is approved.
          </p>
        </div>
      )}
      {data && data.requiresApproval && !data.awaitingApproval && !data.approvedAt && (
        <div className="mt-5 flex items-start gap-3 border border-border bg-card px-4 py-3">
          <Lock className="mt-0.5 size-4 shrink-0 text-navy/60" />
          <p className="text-[0.74rem] leading-6 text-muted-foreground">
            Until your pack is approved you can read this pack, policies, knowledge and templates. Records held by other departments stay closed.
          </p>
        </div>
      )}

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
            const folderDone = folder.items.filter((i) => i.done).length;
            const folderPercent = Math.round((folderDone / folder.items.length) * 100);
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
                  <div className="hidden w-28 sm:block">
                    <Progress value={folderPercent} className={cn("h-1.5", meta.dark ? "bg-paper/15 [&>div]:bg-green" : "[&>div]:bg-green")} />
                  </div>
                  <span className={cn("font-display text-[0.7rem] font-semibold", meta.dark ? "text-green" : "text-[#1A8F52]")}>
                    {folderDone}/{folder.items.length}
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
                          {item.requiresAck && <span className="border border-border px-1.5 py-0.5 font-display text-[0.52rem] uppercase tracking-[0.08em] text-muted-foreground">Acknowledge</span>}
                        </div>
                        <p className="mt-1 text-[0.72rem] leading-5 text-muted-foreground">{item.description}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {item.files.map((f) => (
                          <span key={f.url} className="inline-flex">
                            {["PDF", "PPTX", "DOCX", "XLSX"].includes(f.format) && (
                              <Button size="sm" variant="outline" className={`h-8 cursor-pointer rounded-none px-2 text-[0.66rem] ${canDownload(String(item._id)) ? "border-r-0" : ""}`} onClick={() => { setPreviewDoc(item._id as Id<"documents">); setPreview({ url: f.url, format: f.format, label: f.label || item.title, siblings: item.files }); }}>
                                <Eye className="size-3" />{!canDownload(String(item._id)) && <span className="ml-1">{f.format}</span>}
                              </Button>
                            )}
                            {canDownload(String(item._id)) && (
                              <Button asChild size="sm" variant="outline" className="h-8 cursor-pointer rounded-none px-2.5 text-[0.66rem]">
                                <a href={f.url} download onClick={() => void recordFile(`${f.format} file`, item._id as Id<"documents">)}><Download className="mr-1 size-3" /> {f.format}</a>
                              </Button>
                            )}
                          </span>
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
                          <Link to={`/documents/${item._id}`}>Open</Link>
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

      {/* Approval queue for administrators and the operations lead */}
      {isApprover && pending && pending.length > 0 && (
        <section className="mt-12">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-[#1A8F52]">Waiting for you</p>
              <h2 className="mt-1 font-display text-xl font-bold text-deep-navy">Approve finished packs</h2>
            </div>
            <span className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-muted-foreground">
              {pending.length} waiting
            </span>
          </div>
          <div className="mt-4 divide-y divide-border border border-border bg-card">
            {pending.map((row) => (
              <div key={row.userId} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-display text-[0.86rem] font-semibold text-deep-navy">{row.name}</p>
                  <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                    {row.roleLabel}
                    {row.department ? ` · ${row.department}` : ""} · {row.read} read · {row.acknowledged} acknowledged
                  </p>
                  <p className="mt-0.5 text-[0.62rem] text-muted-foreground/80">
                    Sent {new Date(row.submittedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => void approveMember(row.userId, row.name)}
                  className="cursor-pointer rounded-none bg-navy font-display text-[0.66rem] uppercase tracking-[0.08em] text-paper hover:bg-deep-navy"
                >
                  <ShieldCheck className="mr-1.5 size-3.5" /> Approve
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {preview && <FilePreviewDialog file={preview} documentId={previewDoc} onClose={() => setPreview(null)} />}

      {memberDetail && (
        <Dialog open onOpenChange={(open) => !open && setMemberDetail(null)}>
          <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
            <div className="border-b border-border px-6 py-5">
              <p className="eyebrow text-navy/55">Progress report</p>
              <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
                {memberDetail.name}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                {memberDetail.roleLabel ?? memberDetail.role} · {memberDetail.department || "No department"} · {memberDetail.completed}/{memberDetail.total} documents complete
              </DialogDescription>
            </div>
            <div className="px-6 py-5">
              <div className="mb-4 flex items-center gap-3">
                <Progress value={memberDetail.total ? Math.round((memberDetail.completed / memberDetail.total) * 100) : 0} className="h-2 flex-1 [&>div]:bg-green" />
                <span className="font-display text-sm font-bold text-deep-navy">{memberDetail.total ? Math.round((memberDetail.completed / memberDetail.total) * 100) : 0}%</span>
              </div>
              <ul className="divide-y divide-border border border-border bg-card">
                {(memberDetail.documents ?? []).map((doc: any) => (
                  <li key={doc._id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[0.6rem] text-muted-foreground">{doc.ref}</p>
                      <p className="font-display text-[0.78rem] font-medium text-deep-navy">{doc.title}</p>
                      {doc.completedAt && (
                        <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                          {doc.acknowledged ? "Acknowledged" : "Read"} {new Date(doc.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      )}
                    </div>
                    <span className={cn("inline-flex items-center gap-1 border px-1.5 py-0.5 font-display text-[0.56rem] uppercase tracking-[0.08em]", doc.done ? "border-green/40 bg-green/10 text-deep-navy" : "border-border bg-muted/40 text-muted-foreground")}>
                      {doc.done ? (doc.acknowledged ? "Acknowledged" : "Done") : "Not started"}
                    </span>
                  </li>
                ))}
              </ul>
              {memberDetail.submittedAt && (
                <p className="mt-3 text-[0.62rem] text-muted-foreground">
                  Pack sent {new Date(memberDetail.submittedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  {memberDetail.approvedAt ? ` · approved ${new Date(memberDetail.approvedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                </p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {team && team.length > 0 && (
        <section className="mt-12">
          <p className="eyebrow text-[#1A8F52] flex items-center gap-1.5"><Users className="size-3.5" /> For leads</p>
          <h2 className="mt-1 font-display text-xl font-bold text-deep-navy">Team onboarding</h2>
          <div className="mt-4 overflow-x-auto border border-border bg-card">
            <table className="w-full text-left text-[0.74rem]">
              <thead className="bg-navy text-paper">
                <tr>
                  <th className="px-4 py-2.5 font-display font-semibold">Name</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Pack</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Policies acknowledged</th>
                  <th className="px-4 py-2.5 font-display font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-display font-semibold text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {team.map((row) => {
                  const rowPercent = row.total ? Math.round((row.completed / row.total) * 100) : 0;
                  return (
                    <tr key={row.userId}>
                      <td className="px-4 py-2.5 font-semibold text-deep-navy">{row.name}</td>
                      <td className="px-4 py-2.5 capitalize text-muted-foreground">{row.role.replace(/_/g, " ")}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Progress value={rowPercent} className="h-1.5 w-24 [&>div]:bg-green" />
                          <span className="text-muted-foreground">{row.completed}/{row.total}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{row.policiesAcknowledged}/{row.policies}</td>
                      <td className="px-4 py-2.5">
                        {row.approvedAt ? (
                          <span className="inline-flex items-center gap-1 border border-green/40 bg-green/10 px-1.5 py-0.5 font-display text-[0.56rem] uppercase tracking-[0.08em] text-deep-navy">
                            <CheckCircle2 className="size-2.5" /> Approved
                          </span>
                        ) : row.submittedAt ? (
                          <span className="inline-flex items-center gap-1 border border-chart-3/50 bg-chart-3/10 px-1.5 py-0.5 font-display text-[0.56rem] uppercase tracking-[0.08em] text-ink">
                            <Clock3 className="size-2.5" /> To approve
                          </span>
                        ) : (
                          <span className="text-[0.66rem] text-muted-foreground">In progress</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2 text-[0.6rem]" onClick={() => setMemberDetail(row)}>
                          View progress
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppShell>
  );
}
