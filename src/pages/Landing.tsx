import { Link } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  FileCheck2,
  FolderArchive,
  FolderKanban,
  Gauge,
  Handshake,
  Images,
  Landmark,
  LayoutTemplate,
  Lock,
  ScrollText,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { LogoBadge, LogoHorizontal, LogoMark } from "@/components/brand";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

const collections = [
  {
    icon: Landmark,
    title: "Governance & Administration",
    body: "Institutional identity, structure, resolutions and administrative foundation.",
  },
  {
    icon: ScrollText,
    title: "Policies & Compliance",
    body: "Controlled policies, proposed procedures, acknowledgements and review dates.",
  },
  {
    icon: Handshake,
    title: "Contracts & Legal",
    body: "A register of agreements, obligations, signature status and renewal alerts.",
  },
  {
    icon: FolderKanban,
    title: "Events, Experiences & Projects",
    body: "A dedicated archive for every platform, edition and commissioned experience.",
  },
  {
    icon: Wallet,
    title: "Finance & Procurement",
    body: "Restricted documentation of budgets, quotations, funding and close-out.",
  },
  {
    icon: Building2,
    title: "Partnerships & Funding",
    body: "Institutional relations, funding opportunities and reusable capability material.",
  },
  {
    icon: Users,
    title: "People & Engagement",
    body: "Engagement records, briefings, role descriptions and handover documentation.",
  },
  {
    icon: Images,
    title: "Communications & Brand",
    body: "Approved identity, messaging, media guidance and the organisation's own assets.",
  },
  {
    icon: Lock,
    title: "Intellectual Property",
    body: "Ownership, licensing and permission records for creative and knowledge products.",
  },
  {
    icon: LayoutTemplate,
    title: "Templates & Resources",
    body: "The practical library: approved templates with placeholders and instructions.",
  },
];

const principles = [
  {
    number: "01",
    title: "Institutional continuity",
    body: "Knowledge stays with the organisation when individual engagements end. Project close-out is a requirement, not a courtesy.",
  },
  {
    number: "02",
    title: "Controlled access",
    body: "Not everyone needs everything. Role, project assignment and record classification determine what can be read, downloaded or approved.",
  },
  {
    number: "03",
    title: "Document integrity",
    body: "Every record carries an owner, a version, an approval trail and a retention category. Approved documents are not silently rewritten.",
  },
  {
    number: "04",
    title: "Proportionate systems",
    body: "Sophisticated where it matters, economical everywhere else. Built for a bootstrapped organisation that intends to grow.",
  },
];

const platforms = [
  { name: "Fuckup Nights Nairobi", kind: "Professional platform", status: "Active" },
  { name: "TEDx Countdown", kind: "Intellectual convening", status: "Active" },
  { name: "Gathering Summit", kind: "Proposed flagship", status: "Concept" },
  { name: "Generation Mental Health Conference", kind: "Conference experience", status: "Concept" },
  { name: "Africa Childcare Forum 2026", kind: "Partner-led experience", status: "Planning" },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const destination = isAuthenticated ? "/dashboard" : "/auth?returnTo=%2Fdashboard";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-[78px] max-w-[1320px] items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="The Gathering & Co. home">
            <LogoHorizontal compact />
          </Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Landing navigation">
            {[
              { label: "The platform", href: "#platform" },
              { label: "Collections", href: "#collections" },
              { label: "Governance", href: "#governance" },
              { label: "Principles", href: "#principles" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-display text-[0.74rem] font-medium text-navy/70 transition-colors hover:text-navy"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to={destination}
              className="hidden font-display text-[0.74rem] font-medium text-navy sm:block"
            >
              {isAuthenticated ? "Dashboard" : "Sign in"}
            </Link>
            <Button
              asChild
              className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold tracking-[0.04em] text-paper hover:bg-navy"
            >
              <Link to={destination}>
                Enter the hub <ArrowUpRight className="ml-2 size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-deep-navy text-paper">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-32 -top-40 size-[540px] rounded-full border border-green/20"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 top-10 size-[300px] rounded-full border border-green/25"
          />
          <div className="relative mx-auto grid max-w-[1320px] gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
            <div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6 }}
                className="eyebrow flex items-center gap-3 text-green"
              >
                <span className="inline-block h-px w-8 bg-green" />
                Institutional infrastructure
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 max-w-3xl text-[2.6rem] leading-[1.02] font-medium tracking-tight sm:text-[3.6rem] lg:text-[4.25rem]"
              >
                The institutional memory of{" "}
                <em className="font-script text-green not-italic">
                  The Gathering &amp; Co.
                </em>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="mt-7 max-w-xl text-[0.95rem] leading-7 text-paper/75"
              >
                A central repository for the documents, records and knowledge
                that hold an events, experiences and partnerships company
                together. Not a shared drive — an institutional system for
                governance, continuity and accountable delivery.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.25 }}
                className="mt-9 flex flex-wrap items-center gap-3"
              >
                <Button
                  asChild
                  size="lg"
                  className="rounded-none bg-green px-6 font-display text-[0.74rem] font-semibold tracking-[0.05em] text-deep-navy hover:bg-green/90"
                >
                  <Link to={destination}>
                    Enter the Knowledge Hub <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-none border-paper/25 bg-transparent px-6 font-display text-[0.74rem] font-medium text-paper hover:bg-paper/10 hover:text-paper"
                >
                  <Link to="/auth?returnTo=%2Fknowledge">Read the Knowledge Base</Link>
                </Button>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.45, duration: 0.8 }}
                className="mt-12 grid max-w-xl grid-cols-2 gap-x-6 gap-y-4 border-t border-paper/15 pt-6 sm:grid-cols-4"
              >
                {[
                  ["10", "collections"],
                  ["60+", "institutional records"],
                  ["19", "operating procedures"],
                  ["8", "event archives"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <p className="font-display text-2xl font-medium text-green">{value}</p>
                    <p className="mt-1 font-display text-[0.6rem] uppercase tracking-[0.14em] text-paper/50">
                      {label}
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative flex items-center justify-center"
            >
              <div className="relative w-full max-w-[420px] border border-paper/15 bg-navy/60 p-7 sm:p-9">
                <div className="flex items-start justify-between">
                  <LogoMark className="size-9" tone="green" />
                  <span className="border border-paper/20 px-2 py-0.5 font-display text-[0.55rem] uppercase tracking-[0.16em] text-paper/60">
                    Internal system
                  </span>
                </div>
                <div className="mt-8 flex justify-center">
                  <LogoBadge className="w-[210px]" />
                </div>
                <div className="mt-8 border-t border-paper/15 pt-5">
                  <p className="eyebrow text-green">Records governance</p>
                  <dl className="mt-4 space-y-3 text-[0.72rem]">
                    {[
                      ["Classification", "Internal · Confidential · Restricted"],
                      ["Approval", "Recorded against every version"],
                      ["Retention", "Configurable, with legal hold"],
                      ["Audit", "Uploads, decisions and access logged"],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4">
                        <dt className="text-paper/45">{label}</dt>
                        <dd className="text-right text-paper/80">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Platform statement */}
        <section id="platform" className="border-b border-border">
          <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
            <motion.div {...fadeUp}>
              <p className="eyebrow text-navy/55">A repository, not a folder</p>
              <h2 className="mt-4 text-3xl leading-[1.15] font-medium tracking-tight text-deep-navy sm:text-[2.5rem]">
                An organisation is only as durable as what it can remember.
              </h2>
            </motion.div>
            <motion.div {...fadeUp} className="space-y-6 text-[0.93rem] leading-7 text-muted-foreground">
              <p>
                The Gathering &amp; Co. delivers convenings, conferences,
                commissioned experiences and partnership-led events. Each one
                produces a record: a concept, a budget, an agreement, a run of
                show, a report, a lesson. Without a system, that record leaves
                with the people who made it.
              </p>
              <p>
                The Knowledge Hub is the organisation's own infrastructure for
                keeping it. Formal documents live alongside the knowledge base,
                the contract register, the event archives and the template
                library — connected by metadata, search and a controlled
                approval workflow.
              </p>
              <div className="grid gap-px border border-border bg-border sm:grid-cols-3">
                {[
                  { icon: FileCheck2, title: "Controlled", body: "Versioned, approved, attributable." },
                  { icon: FolderArchive, title: "Preserved", body: "Archived with provenance intact." },
                  { icon: ShieldCheck, title: "Protected", body: "Least privilege, enforced server-side." },
                ].map((item) => (
                  <div key={item.title} className="bg-card p-5">
                    <item.icon className="size-4 text-navy" />
                    <p className="mt-3 font-display text-xs font-semibold text-deep-navy">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[0.7rem] leading-5 text-muted-foreground">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Collections */}
        <section id="collections" className="border-b border-border bg-card/50">
          <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="flex flex-col gap-4 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow text-navy/55">Institutional collections</p>
                <h2 className="mt-3 max-w-2xl text-3xl leading-tight font-medium tracking-tight text-deep-navy sm:text-[2.4rem]">
                  Ten collections. One coherent institutional record.
                </h2>
              </div>
              <p className="max-w-sm text-[0.8rem] leading-6 text-muted-foreground">
                Categories are not folders. A document is discoverable through
                its metadata, relationships, project and reference — whatever
                drawer it was originally placed in.
              </p>
            </div>
            <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-5">
              {collections.map((c, index) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: (index % 5) * 0.05 }}
                  className="group border-b border-border px-0 py-7 sm:border-r sm:px-5 sm:[&:nth-child(2n)]:border-r-0 lg:[&:nth-child(2n)]:border-r lg:[&:nth-child(5n)]:border-r-0"
                >
                  <c.icon className="size-5 text-navy/60 transition-colors group-hover:text-green" />
                  <h3 className="mt-4 font-display text-[0.82rem] font-semibold leading-5 text-deep-navy">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-[0.72rem] leading-5 text-muted-foreground">
                    {c.body}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Governance */}
        <section id="governance" className="border-b border-border">
          <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
              <motion.div {...fadeUp}>
                <p className="eyebrow text-navy/55">Governance, built in</p>
                <h2 className="mt-3 text-3xl leading-tight font-medium tracking-tight text-deep-navy sm:text-[2.4rem]">
                  The record of how a decision was made.
                </h2>
                <p className="mt-5 max-w-md text-[0.88rem] leading-7 text-muted-foreground">
                  Every document moves through a lifecycle. Reviewer identity,
                  comments, version and timestamp are recorded. A superseded
                  policy cannot masquerade as the current one, and an unsigned
                  agreement is never presented as executed.
                </p>
                <div className="mt-7 flex flex-wrap gap-2">
                  {["Internal", "Confidential", "Restricted"].map((level, i) => (
                    <span
                      key={level}
                      className={
                        i === 0
                          ? "border border-border bg-muted px-2.5 py-1 font-display text-[0.62rem] uppercase tracking-[0.1em] text-ink"
                          : i === 1
                            ? "border border-navy/25 bg-navy/10 px-2.5 py-1 font-display text-[0.62rem] uppercase tracking-[0.1em] text-navy"
                            : "border border-destructive/30 bg-destructive/10 px-2.5 py-1 font-display text-[0.62rem] uppercase tracking-[0.1em] text-destructive"
                      }
                    >
                      {level}
                    </span>
                  ))}
                </div>
              </motion.div>
              <motion.div {...fadeUp} className="border border-border bg-card p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <p className="eyebrow text-navy/55">Document lifecycle</p>
                  <Gauge className="size-4 text-navy/40" />
                </div>
                <ol className="mt-5 grid gap-px bg-border sm:grid-cols-2">
                  {[
                    ["Draft", "Working document, attributed to an owner."],
                    ["Submitted", "Routed for review with a recorded version."],
                    ["Under review", "A reviewer is accountable for a decision."],
                    ["Revision requested", "Comments and a required reapproval."],
                    ["Approved", "Decision, reviewer and timestamp preserved."],
                    ["Published", "Released to the institutional library."],
                    ["Superseded", "Replaced, but never erased."],
                    ["Archived", "Retained with metadata and provenance."],
                  ].map(([title, body], index) => (
                    <li key={title} className="bg-card px-4 py-4">
                      <p className="font-display text-[0.62rem] font-semibold text-navy">
                        {String(index + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-1 font-display text-xs font-semibold text-deep-navy">
                        {title}
                      </p>
                      <p className="mt-1 text-[0.68rem] leading-5 text-muted-foreground">
                        {body}
                      </p>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 border-t border-border pt-4 text-[0.66rem] leading-5 text-muted-foreground">
                  Approval records are administrative. They are not represented
                  as legally binding electronic signatures; signed agreements
                  are uploaded with the signed copy on file.
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Platforms */}
        <section className="border-b border-border bg-card/50">
          <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-20">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow text-navy/55">Institutional platforms</p>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-deep-navy sm:text-3xl">
                  Event memory, edition by edition.
                </h2>
              </div>
              <p className="max-w-sm text-[0.78rem] leading-6 text-muted-foreground">
                Each platform has its own archive: concept, partnerships,
                finance, production, communications and close-out. Future
                editions are separate records, not overwritten drafts.
              </p>
            </div>
            <div className="mt-9 divide-y divide-border border-y border-border">
              {platforms.map((p) => (
                <div
                  key={p.name}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="hidden font-mono text-[0.62rem] text-muted-foreground sm:block">
                      ARCHIVE
                    </span>
                    <p className="font-display text-sm font-semibold text-deep-navy">
                      {p.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-5 pl-0 sm:pl-4">
                    <span className="text-[0.72rem] text-muted-foreground">{p.kind}</span>
                    <span className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-navy/70">
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Principles */}
        <section id="principles" className="border-b border-border">
          <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-24">
            <div className="flex flex-col gap-4 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow text-navy/55">Design principles</p>
                <h2 className="mt-3 text-3xl font-medium tracking-tight text-deep-navy sm:text-[2.4rem]">
                  Built for a small organisation with long intentions.
                </h2>
              </div>
              <BookOpen className="hidden size-8 text-navy/20 md:block" />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4">
              {principles.map((p, index) => (
                <motion.div
                  key={p.number}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.06 }}
                  className="border-b border-border px-0 py-7 sm:px-6 sm:first:pl-0 lg:border-r lg:last:border-r-0"
                >
                  <p className="font-display text-[0.62rem] font-semibold tracking-[0.14em] text-navy">
                    {p.number}
                  </p>
                  <h3 className="mt-3 font-display text-sm font-semibold text-deep-navy">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-[0.74rem] leading-6 text-muted-foreground">
                    {p.body}
                  </p>
                </motion.div>
              ))}
            </div>
            <p className="mt-8 max-w-3xl text-[0.7rem] leading-6 text-muted-foreground">
              This initial environment contains the organisation's existing
              source material and clearly labelled draft policy. Proposed
              policies and procedures carry the status{" "}
              <span className="font-display font-semibold text-navy">
                DRAFT | PENDING MANAGEMENT APPROVAL
              </span>{" "}
              and do not constitute adopted policy. Demonstration records are
              marked as such.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-navy text-paper">
          <div className="mx-auto grid max-w-[1320px] items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="eyebrow text-green">Institutional access</p>
              <h2 className="mt-3 max-w-2xl text-2xl font-medium leading-tight tracking-tight sm:text-3xl">
                The record begins where informal memory ends.
              </h2>
              <p className="mt-3 max-w-xl text-[0.82rem] leading-6 text-paper/65">
                Access is granted according to role and engagement. Sign in with
                the email associated with your work with The Gathering &amp; Co.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="w-fit rounded-none bg-green px-6 font-display text-[0.74rem] font-semibold tracking-[0.05em] text-deep-navy hover:bg-green/90"
            >
              <Link to={destination}>
                Enter the Knowledge Hub <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between">
          <LogoHorizontal compact />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.66rem] text-muted-foreground">
            <a
              href="https://thegatheringandco.online"
              target="_blank"
              rel="noreferrer"
              className="hover:text-navy"
            >
              thegatheringandco.online
            </a>
            <a href="mailto:info@thegatheringandco.online" className="hover:text-navy">
              info@thegatheringandco.online
            </a>
            <span>Events · Experiences · Partnerships</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
