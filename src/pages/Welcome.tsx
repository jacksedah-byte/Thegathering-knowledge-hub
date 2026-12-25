import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { AnimatePresence, motion } from "motion/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { holidayLogo } from "@/lib/holiday";
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2, Loader2, Lock, PenLine, ScrollText, ShieldCheck, X } from "lucide-react";

/**
 * The welcome deck: the first thing a new member sees until their documents are signed.
 * It explains what to read and sign, why each matters, and the deadline, one slide at a time.
 */

export const DECK_SEEN_KEY = "tgc.welcomeDeckSeen";

type SignItem = { ref: string; title: string; about: string; why: string; status: "signed" | "to-sign" | "not-sent"; signedAt: number | null; url: string | null };
type ReadItem = { ref: string; title: string; about: string; why: string; url: string };

const dateLong = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });

function markSeen() {
  try { sessionStorage.setItem(DECK_SEEN_KEY, "1"); } catch { /* private mode */ }
}

export default function Welcome() {
  const deck = useQuery(api.joining.deck);
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);

  const slides = useMemo(() => (deck ? buildSlides(deck) : []), [deck]);
  const last = slides.length - 1;
  const go = useCallback((n: number) => {
    setDir(n > i ? 1 : -1);
    setI(Math.max(0, Math.min(last, n)));
    if (n >= last) markSeen();
  }, [i, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") go(i + 1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, i]);

  if (deck === undefined) {
    return <main className="flex min-h-screen items-center justify-center bg-deep-navy"><Loader2 className="size-6 animate-spin text-paper/70" /></main>;
  }
  if (deck === null) {
    return <main className="flex min-h-screen items-center justify-center bg-deep-navy p-6 text-paper">Sign in to see your welcome guide.</main>;
  }

  const slide = slides[i];
  const close = () => { markSeen(); navigate(deck.onHold ? "/my-documents" : "/"); };

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-deep-navy text-paper">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-green/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 size-[30rem] rounded-full bg-navy blur-3xl" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <img src={holidayLogo("/brand/logo-horizontal-white-green.svg")} alt="The Gathering & Co." className="h-8 w-auto" />
        <div className="flex items-center gap-3">
          {deck.dueAt && !deck.complete && (
            <span className={cn("hidden items-center gap-1.5 border px-2.5 py-1 font-display text-[0.62rem] font-semibold uppercase tracking-[0.08em] sm:inline-flex", deck.onHold ? "border-red-300/50 bg-red-500/15 text-red-100" : "border-green/40 bg-green/10 text-green")}>
              {deck.onHold ? <Lock className="size-3" /> : <CalendarClock className="size-3" />}
              {deck.onHold ? "Access paused" : `Sign by ${new Date(deck.dueAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" })}`}
            </span>
          )}
          <button type="button" onClick={close} className="inline-flex items-center gap-1 px-2 py-1 text-[0.72rem] text-paper/70 hover:text-paper" aria-label="Close the guide">
            <X className="size-4" /> Close
          </button>
        </div>
      </header>

      <section className="relative z-10 flex flex-1 items-center justify-center px-6 pb-6 sm:px-10" aria-live="polite">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            className="w-full max-w-4xl"
          >
            {slide}
          </motion.div>
        </AnimatePresence>
      </section>

      <footer className="relative z-10 flex items-center justify-between gap-4 px-6 pb-7 sm:px-10">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="inline-flex items-center gap-1.5 px-3 py-2 font-display text-[0.72rem] font-semibold text-paper/80 hover:text-paper disabled:opacity-30">
          <ArrowLeft className="size-4" /> Back
        </button>
        <div className="flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Slides">
          {slides.map((_, n) => (
            <button key={n} type="button" role="tab" aria-selected={n === i} aria-label={`Slide ${n + 1} of ${slides.length}`} onClick={() => go(n)}
              className={cn("h-1.5 rounded-full transition-all", n === i ? "w-7 bg-green" : "w-1.5 bg-paper/30 hover:bg-paper/60")} />
          ))}
        </div>
        {i < last ? (
          <button type="button" onClick={() => go(i + 1)} className="inline-flex items-center gap-1.5 bg-green px-4 py-2 font-display text-[0.72rem] font-semibold text-deep-navy hover:bg-green/90">
            Next <ArrowRight className="size-4" />
          </button>
        ) : (
          <Link to="/my-documents" onClick={markSeen} className="inline-flex items-center gap-1.5 bg-green px-4 py-2 font-display text-[0.72rem] font-semibold text-deep-navy hover:bg-green/90">
            My documents <ArrowRight className="size-4" />
          </Link>
        )}
      </footer>
    </main>
  );
}

/* ---------------- slides ---------------- */

type Deck = NonNullable<FunctionReturnType<typeof api.joining.deck>>;

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 font-display text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-green">{children}</p>;
}
function Title({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-3xl font-bold leading-[1.1] text-paper sm:text-5xl">{children}</h1>;
}
function Lead({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 max-w-2xl text-base leading-7 text-paper/80 sm:text-lg">{children}</p>;
}

function buildSlides(deck: Deck) {
  const sign = deck.sign as SignItem[];
  const read = deck.read as ReadItem[];
  const due = deck.dueAt ? dateLong(deck.dueAt) : null;
  const slides: React.ReactNode[] = [];

  slides.push(
    <div key="hello">
      <Kicker>Welcome to The Gathering &amp; Co.</Kicker>
      <Title>{deck.name ? `${deck.name}, we're glad you're here.` : "We're glad you're here."}</Title>
      <Lead>You are joining us as <strong className="text-paper">{deck.role}</strong>. Before you start, there are a few documents to read and sign. This short guide explains each one and why it matters.</Lead>
      <p className="mt-10 font-display text-sm italic text-paper/60">Good things happen when people come together.</p>
    </div>,
  );

  slides.push(
    <div key="todo">
      <Kicker>What you need to do</Kicker>
      <Title>{deck.complete ? "You have signed everything." : `${deck.left} to sign, ${read.length} to read.`}</Title>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat icon={PenLine} value={String(sign.length)} label="Documents to sign" />
        <Stat icon={ScrollText} value={String(read.length)} label="Documents to read" />
        <Stat icon={CalendarClock} value={deck.complete ? "Done" : due ? due.split(",")[0] : `${deck.days} days`} label={deck.complete ? "All signed" : due ? due.replace(/^[^,]+, /, "") : "to sign them"} />
      </div>
      <Lead>Each document opens in your browser. Read it, then sign it online with your saved signature, a drawing or your typed name.</Lead>
    </div>,
  );

  slides.push(
    <div key="why">
      <Kicker>Why this matters</Kicker>
      <Title>Signed documents are how we can work together.</Title>
      <ul className="mt-8 space-y-4">
        {[
          ["They protect people.", "The communities, partners and guests we work with trust us with their stories and plans."],
          ["They protect you.", "Your appointment, your role and what you can expect from us are written down and agreed."],
          ["They let us proceed.", "Until they are signed we cannot confirm your appointment or share confidential work with you."],
        ].map(([a, b], n) => (
          <motion.li key={a} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + n * 0.1 }} className="flex gap-3">
            <ShieldCheck className="mt-1 size-5 shrink-0 text-green" />
            <p className="text-base leading-7 text-paper/85 sm:text-lg"><strong className="text-paper">{a}</strong> {b}</p>
          </motion.li>
        ))}
      </ul>
    </div>,
  );

  sign.forEach((d, n) => {
    slides.push(
      <div key={`s-${d.ref}`}>
        <Kicker>To sign · {n + 1} of {sign.length}</Kicker>
        <p className="mb-2 font-mono text-xs text-paper/50">{d.ref}</p>
        <Title>{d.title}</Title>
        {d.about && <Lead>{d.about}</Lead>}
        <div className="mt-6 border-l-2 border-green bg-paper/5 px-5 py-4">
          <p className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-green">Why it matters</p>
          <p className="mt-1 text-base leading-7 text-paper/90">{d.why}</p>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          {d.status === "signed" ? (
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-green"><CheckCircle2 className="size-5" /> Signed</span>
          ) : d.url ? (
            <Link to={d.url} onClick={markSeen} className="inline-flex items-center gap-1.5 bg-paper px-4 py-2.5 font-display text-[0.78rem] font-semibold text-deep-navy hover:bg-sand">
              <PenLine className="size-4" /> Review and sign
            </Link>
          ) : (
            <span className="text-sm text-paper/60">Not sent to you yet. Your administrator will send it.</span>
          )}
          {due && d.status !== "signed" && <span className="text-sm text-paper/60">Sign by {due}</span>}
        </div>
      </div>,
    );
  });

  if (read.length) {
    slides.push(
      <div key="read">
        <Kicker>To read before you start</Kicker>
        <Title>How we work.</Title>
        <Lead>{read[0].why}</Lead>
        <ul className="mt-6 grid max-h-[42vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {read.map((d) => (
            <li key={d.ref}>
              <a href={d.url} target={d.url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" onClick={markSeen} className="block border border-paper/15 bg-paper/5 px-3 py-2.5 hover:border-green/60 hover:bg-paper/10">
                <span className="block font-mono text-[0.6rem] text-paper/50">{d.ref}</span>
                <span className="block text-[0.86rem] font-semibold leading-5 text-paper">{d.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>,
    );
  }

  slides.push(
    <div key="deadline">
      <Kicker>{deck.onHold ? "Your access is paused" : "Your deadline"}</Kicker>
      <Title>{deck.complete ? "Thank you. You're all set." : due ? `Sign everything by ${due}.` : `Sign everything within ${deck.days} days.`}</Title>
      {!deck.complete && (
        <>
          <Lead>
            {deck.onHold
              ? "The deadline has passed with documents still unsigned, so the Hub is paused for you apart from your own documents. Sign them now and your access comes back straight away."
              : "If anything is still unsigned on that day, your access to the Hub pauses and we cannot continue with your appointment until it is signed. We'll remind you three days before and on the last day."}
          </Lead>
          <p className="mt-6 text-sm text-paper/60">Need more time or have a question? Write to hello@thegatheringandco.online.</p>
        </>
      )}
    </div>,
  );

  return slides;
}

function Stat({ icon: Icon, value, label }: { icon: typeof PenLine; value: string; label: string }) {
  return (
    <div className="border border-paper/15 bg-paper/5 px-4 py-4">
      <Icon className="size-5 text-green" />
      <p className="mt-3 font-display text-2xl font-bold text-paper">{value}</p>
      <p className="text-[0.78rem] text-paper/70">{label}</p>
    </div>
  );
}
