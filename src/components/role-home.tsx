/** Role-specific home panel, guided first login, and links to documents by reference. */
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BookOpen, CalendarCheck, ClipboardList, FileSignature, Landmark, LifeBuoy, ShieldCheck, Smartphone, Users, Wallet, Megaphone, Handshake } from "lucide-react";

/** /ref/TGC-POL-026 opens that document. */
export function RefRedirect() {
  const { ref = "" } = useParams();
  const id = useQuery(api.personal.idByRef, { ref });
  if (id === undefined) return <div className="p-10 text-sm text-muted-foreground">Opening {ref}…</div>;
  if (!id) return <Navigate to={`/documents?q=${encodeURIComponent(ref)}`} replace />;
  return <Navigate to={`/documents/${id}`} replace />;
}

type Tile = { icon: typeof BookOpen; title: string; text: string; to: string };
const TILES: Record<string, Tile[]> = {
  volunteer: [
    { icon: BookOpen, title: "Volunteer Induction Guide", text: "How volunteering works, in plain words", to: "/ref/TGC-PPL-009" },
    { icon: ClipboardList, title: "Event Personnel Briefing Pack", text: "Read before every event", to: "/ref/TGC-EVT-007" },
    { icon: Smartphone, title: "Event-day mode", text: "Contacts and emergency steps, offline on your phone", to: "/event-day" },
    { icon: Wallet, title: "Claim expenses", text: "Transport and meals: limits and the form", to: "/ref/TGC-POL-031" },
  ],
  finance: [
    { icon: Landmark, title: "Income & expenditure", text: "The live transaction register", to: "/registers?tab=ledger" },
    { icon: Wallet, title: "Expense claims", text: "Claims waiting to be approved and paid", to: "/registers?tab=expenseClaims" },
    { icon: CalendarCheck, title: "Renewals", text: "Licences, insurance and filings due", to: "/registers?tab=renewals" },
    { icon: ClipboardList, title: "Budget workbook", text: "Annual budget, cash flow and registers", to: "/ref/TGC-FIN-006" },
  ],
  partnerships: [
    { icon: Handshake, title: "Sponsorship register", text: "Pipeline, values and benefits delivery", to: "/registers?tab=sponsorships" },
    { icon: Megaphone, title: "Partner and Sponsor Pitch Deck", text: "The deck to send prospects", to: "/ref/TGC-PAR-006" },
    { icon: FileSignature, title: "Sponsorship Agreement", text: "Fill in and send for signature", to: "/ref/TGC-CON-008" },
    { icon: ClipboardList, title: "Sponsorship prospectus", text: "Template for each event", to: "/ref/TGC-PAR-007" },
  ],
  comms: [
    { icon: Megaphone, title: "Social Media Content Plan", text: "Pillars, post types and the weekly rhythm", to: "/ref/TGC-COM-004" },
    { icon: ClipboardList, title: "Social Media Template Kit", text: "Twelve branded templates", to: "/ref/TGC-COM-005" },
    { icon: BookOpen, title: "Media and Press Kit", text: "Boilerplate, facts and press release template", to: "/ref/TGC-COM-006" },
    { icon: ShieldCheck, title: "Social Media Policy", text: "Accounts, approvals and consent", to: "/ref/TGC-POL-027" },
  ],
  ops: [
    { icon: ClipboardList, title: "Run sheet template", text: "Minute-by-minute run of show", to: "/ref/TGC-EVT-011" },
    { icon: ShieldCheck, title: "Event risk assessment", text: "Complete before every event", to: "/ref/TGC-EVT-010" },
    { icon: LifeBuoy, title: "Business continuity", text: "What to do when something fails", to: "/ref/TGC-OPS-020" },
    { icon: CalendarCheck, title: "Risk register", text: "Live risks and owners", to: "/registers?tab=risks" },
  ],
  admin: [
    { icon: ShieldCheck, title: "Risk register", text: "Live risks; critical ones appear above", to: "/registers?tab=risks" },
    { icon: ClipboardList, title: "Decision log", text: "Record significant decisions", to: "/registers?tab=decisions" },
    { icon: CalendarCheck, title: "Renewals", text: "Licences and insurance due", to: "/registers?tab=renewals" },
    { icon: Users, title: "Administration", text: "People, access levels, library update", to: "/admin" },
  ],
};
TILES.ceo = TILES.admin;
TILES.lead = TILES.ops;
TILES.manager = TILES.ops;
TILES.collaborator = TILES.volunteer;

export function RoleHome({ role }: { role: string }) {
  const tiles = TILES[role] ?? TILES.volunteer;
  return (
    <section className="mt-8" aria-label="Shortcuts for your role">
      <p className="eyebrow text-green-dark">For your role</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t, index) => (
          <Link
            key={t.title}
            to={t.to}
            className="hub-surface group flex flex-col gap-2.5 p-4"
          >
            <span className="flex items-start justify-between">
              <span className="inline-flex size-9 items-center justify-center border border-navy/15 bg-deep-navy text-green transition-colors duration-300 group-hover:bg-green group-hover:text-deep-navy">
                <t.icon className="size-4" aria-hidden="true" />
              </span>
              <span className="font-mono text-[0.55rem] text-muted-foreground/50">
                {String(index + 1).padStart(2, "0")}
              </span>
            </span>
            <span className="font-display text-[0.8rem] font-bold text-deep-navy">{t.title}</span>
            <span className="text-[0.7rem] leading-5 text-muted-foreground">{t.text}</span>
            <span className="mt-auto self-start border border-navy/70 px-2.5 py-1 font-display text-[0.6rem] font-semibold text-navy transition-colors group-hover:border-navy group-hover:bg-navy group-hover:text-paper">Open</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Shown once, at a member's first sign-in: profile, then what to read and sign. */
export function FirstLoginDialog() {
  const info = useQuery(api.personal.firstLogin);
  const actions = useQuery(api.work.myActions);
  const complete = useMutation(api.personal.completeFirstLogin);
  const [step, setStep] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [dept, setDept] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!info?.show) return null;
  const steps = ["Your profile", "Read these", "Sign these"];
  const finish = async () => {
    setBusy(true);
    try {
      await complete({ name: name ?? info.name, title: title ?? info.title, department: dept ?? info.department });
      toast.success("Welcome to the Knowledge Hub.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open>
      <DialogContent className="max-w-lg gap-0 border-border bg-card p-0 [&>button]:hidden">
        <div className="relative overflow-hidden border-b-[3px] border-green bg-navy px-6 py-5 text-paper">
          <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-10 -top-10 w-40 opacity-70" />
          <p className="eyebrow relative text-green">Welcome · step {step + 1} of 3</p>
          <DialogTitle className="relative mt-1 text-lg font-semibold">{steps[step]}</DialogTitle>
          <DialogDescription className="relative mt-1 text-xs text-paper/75">Good things happen when people come together. Let's get you set up.</DialogDescription>
        </div>
        <div className="px-6 py-5">
          {step === 0 && (
            <div className="space-y-3">
              <div className="space-y-1"><Label htmlFor="fl-name" className="eyebrow text-navy/60">Your name</Label><Input id="fl-name" value={name ?? info.name} onChange={(e) => setName(e.target.value)} className="rounded-none" /></div>
              <div className="space-y-1"><Label htmlFor="fl-title" className="eyebrow text-navy/60">Role or title</Label><Input id="fl-title" value={title ?? info.title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Registration volunteer" className="rounded-none" /></div>
              <div className="space-y-1"><Label htmlFor="fl-dept" className="eyebrow text-navy/60">Team</Label><Input id="fl-dept" value={dept ?? info.department} onChange={(e) => setDept(e.target.value)} placeholder="e.g. Operations" className="rounded-none" /></div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-2 text-[0.76rem] text-navy">
              {actions?.acknowledgements.length ? (
                <>
                  <p>Please read and acknowledge these. You can do it now or from your work queue.</p>
                  <ul className="max-h-56 space-y-1 overflow-y-auto">
                    {actions.acknowledgements.map((d) => <li key={d.id}><Link to={`/documents/${d.id}`} target="_blank" className="font-semibold underline">{d.title}</Link> <span className="text-muted-foreground">({d.ref})</span></li>)}
                  </ul>
                </>
              ) : (
                <p>Start with the <Link to="/ref/TGC-PPL-009" target="_blank" className="font-semibold underline">Volunteer Induction Guide</Link> and the <Link to="/onboarding" target="_blank" className="font-semibold underline">onboarding pack</Link>.</p>
              )}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-2 text-[0.76rem] text-navy">
              {actions?.signatures.length ? (
                <>
                  <p>These are waiting for your signature:</p>
                  <ul className="space-y-1">{actions.signatures.map((s) => <li key={s.token}><Link to={`/sign/${s.token}`} target="_blank" className="font-semibold underline">{s.title}</Link></li>)}</ul>
                </>
              ) : (
                <p>Nothing is waiting for your signature right now. Your agreements will arrive by email and appear in your work queue.</p>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-between gap-2 border-t border-border px-6 py-4">
          <Button variant="outline" className="cursor-pointer rounded-none" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Back</Button>
          {step < 2 ? (
            <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" disabled={step === 0 && !(name ?? info.name).trim()} onClick={() => setStep((s) => s + 1)}>Next</Button>
          ) : (
            <Button className="cursor-pointer rounded-none bg-green text-navy hover:bg-green/90" disabled={busy} onClick={finish}>Finish</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
