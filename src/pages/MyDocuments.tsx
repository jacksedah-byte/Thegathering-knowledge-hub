import { Link } from "react-router";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { BookOpenCheck, CalendarClock, CheckCircle2, Circle, Clock3, FileSignature, Loader2, Lock, PenLine, ScrollText, ShieldCheck } from "lucide-react";

type Status = "signed" | "to-sign" | "acknowledged" | "to-acknowledge" | "to-read" | "not-sent" | "closed";

const STATUS: Record<Status, { label: string; tone: string; icon: typeof Circle }> = {
  "to-sign": { label: "Waiting for your signature", tone: "bg-amber-50 text-amber-800 border-amber-200", icon: PenLine },
  signed: { label: "Signed", tone: "bg-green/10 text-[#167A47] border-green/30", icon: CheckCircle2 },
  "to-acknowledge": { label: "Read and confirm", tone: "bg-sky-50 text-sky-800 border-sky-200", icon: BookOpenCheck },
  acknowledged: { label: "Read and confirmed", tone: "bg-green/10 text-[#167A47] border-green/30", icon: CheckCircle2 },
  "to-read": { label: "To read", tone: "bg-muted text-navy border-border", icon: ScrollText },
  "not-sent": { label: "Not sent to you yet", tone: "bg-muted text-muted-foreground border-border", icon: Clock3 },
  closed: { label: "Closed", tone: "bg-muted text-muted-foreground border-border", icon: Circle },
};

function Pill({ status }: { status: Status }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 border px-2 py-0.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.06em]", s.tone)}>
      <Icon className="size-3" /> {s.label}
    </span>
  );
}

type Item = {
  ref: string;
  title: string;
  description?: string;
  documentId?: string | null;
  status: Status;
  signUrl: string | null;
  signedAt: number | null;
};

function Row({ item, index }: { item: Item; index: number }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.03, 0.4), duration: 0.25, ease: "easeOut" }}
      className="flex flex-wrap items-center gap-3 bg-card px-4 py-3"
    >
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[0.58rem] text-muted-foreground">{item.ref}</p>
        <p className="text-[0.8rem] font-semibold leading-5 text-deep-navy">{item.title}</p>
        {item.signedAt && <p className="text-[0.64rem] text-muted-foreground">Signed {formatDateTime(item.signedAt)}</p>}
      </div>
      <Pill status={item.status} />
      {item.signUrl ? (
        <Link to={item.signUrl} className="bg-navy px-3 py-1.5 font-display text-[0.66rem] font-semibold text-paper hover:bg-deep-navy">
          Review and sign
        </Link>
      ) : item.documentId ? (
        <Link to={`/documents/${item.documentId}`} className="border border-border px-3 py-1.5 font-display text-[0.66rem] font-semibold text-navy hover:bg-muted">
          Open
        </Link>
      ) : null}
    </motion.li>
  );
}

/** Every member's own documents, by role and level: what to sign, what to read, and what they have signed. */
export default function MyDocumentsPage() {
  const data = useQuery(api.myDocuments.mine);
  const joining = useQuery(api.joining.status);

  if (data === undefined) {
    return (
      <AppShell>
        <div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-navy" /></div>
      </AppShell>
    );
  }
  if (data === null) return <AppShell><p className="p-8 text-sm">Sign in to see your documents.</p></AppShell>;

  const total = data.steps.reduce((n, s) => n + s.items.length, 0);
  const done = data.steps.reduce((n, s) => n + s.items.filter((i) => i.status === "signed" || i.status === "acknowledged").length, 0);
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <AppShell>
      <PageHeader
        eyebrow="My documents"
        title={`Documents for ${data.role.label}`}
        description={`What you need to sign and read for your role, in order. ${data.role.from === "signed" ? "Your role comes from the appointment you signed." : data.role.from === "profile" ? "Your role comes from your profile. It is confirmed when you sign your appointment." : "Your role hasn't been set yet, so you see the documents every team member needs."}`}
      />

      {joining?.open ? (
        <div className={cn("mb-4 flex flex-wrap items-center gap-3 border px-4 py-3", joining.onHold ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50")}>
          {joining.onHold ? <Lock className="size-4 text-red-700" /> : <CalendarClock className="size-4 text-amber-800" />}
          <p className={cn("min-w-0 flex-1 text-[0.8rem] leading-5", joining.onHold ? "text-red-900" : "text-amber-900")}>
            {joining.onHold
              ? <><strong>Your Hub access is paused.</strong> {joining.left} document{joining.left === 1 ? " is" : "s are"} past the deadline. Sign them below and access comes back straight away.</>
              : <><strong>{joining.left} of {joining.total} to sign</strong>{joining.dueAt ? <> by {new Date(joining.dueAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" })}</> : null}. After that, Hub access pauses until they are signed.</>}
          </p>
          <Link to="/welcome" className="bg-navy px-3 py-1.5 font-display text-[0.66rem] font-semibold text-paper hover:bg-deep-navy">Why these matter</Link>
        </div>
      ) : (
        <p className="mb-3 text-right text-[0.7rem]"><Link to="/welcome" className="text-navy underline underline-offset-2 hover:text-deep-navy">Open the welcome guide</Link></p>
      )}

      {/* Summary */}
      <div className="grid gap-px border border-border bg-border sm:grid-cols-4">
        {[
          ["Level", data.role.level],
          ["Your reference", data.code || "—"],
          ["NDA signed", data.ndaSignedAt ? formatDateTime(data.ndaSignedAt) : "Not yet"],
          ["Waiting for you", String(data.counts.toSign)],
        ].map(([label, value]) => (
          <div key={label} className="bg-card px-4 py-3">
            <p className="text-[0.56rem] uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-[0.9rem] font-bold text-deep-navy">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-px h-1.5 w-full bg-muted" aria-label={`${percent}% complete`}>
        <motion.div className="h-full bg-green" initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 0.8, ease: "easeOut" }} />
      </div>
      <p className="mt-1.5 text-[0.66rem] text-muted-foreground">{done} of {total} complete. Dates, your name and your reference are filled in on your documents automatically from your NDA.</p>

      {/* Rules of engagement */}
      <section className="mt-6 border-l-[3px] border-green bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck className="size-5 text-[#1A8F52]" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-[#1A8F52]">Start here</p>
            <h2 className="font-display text-[1rem] font-bold text-deep-navy">Rules of Engagement</h2>
            <p className="text-[0.74rem] text-muted-foreground">How we work together. Everyone who works with The Gathering &amp; Co. agrees to these.</p>
          </div>
          <Pill status={data.rules.status as Status} />
          {data.rules.documentId && (
            <Link to={`/documents/${data.rules.documentId}`} className="bg-navy px-3 py-1.5 font-display text-[0.66rem] font-semibold text-paper hover:bg-deep-navy">Read</Link>
          )}
        </div>
      </section>

      {/* Role steps */}
      {data.steps.map((step) => (
        <section key={step.key} className="mt-6">
          <div className="mb-2 flex flex-wrap items-end gap-2">
            <h2 className="font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">{step.label}</h2>
            <span className="text-[0.66rem] text-muted-foreground">{step.hint}</span>
          </div>
          <p className="mb-2 max-w-3xl text-[0.7rem] leading-5 text-muted-foreground">{step.description}</p>
          <ul className="grid gap-px border border-border bg-border">
            {step.items.map((item, i) => <Row key={item.ref} item={item as Item} index={i} />)}
          </ul>
        </section>
      ))}

      {data.other.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Other documents sent to you</h2>
          <ul className="grid gap-px border border-border bg-border">
            {data.other.map((o, i) => (
              <Row key={o.ref} index={i} item={{ ref: o.ref, title: o.title, status: o.status as Status, signUrl: o.signUrl, signedAt: o.signedAt }} />
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 flex items-center gap-1.5 text-[0.66rem] text-muted-foreground">
        <FileSignature className="size-3.5" /> Something missing or wrong? Write to hello@thegatheringandco.online.
      </p>
    </AppShell>
  );
}
