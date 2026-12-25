/** Two-step sign-in (authenticator app) and the idle time-out. */
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { KeyRound, ShieldCheck } from "lucide-react";

const MEMBER_IDLE_MS = 30 * 60 * 1000;
/** The owner accounts do long working sessions in the Hub: an hour before they are signed out. */
const OWNER_IDLE_MS = 60 * 60 * 1000;
const OWNER_EMAILS = ["admin@thegatheringandco.online", "jack@thegatheringandco.online"];
const WARN_MS = 2 * 60 * 1000;

/** Signs people out after a period without activity (30 minutes; an hour for the owner accounts), with a two-minute warning. */
export function IdleTimeout() {
  const { isAuthenticated, signOut, user } = useAuth();
  const IDLE_MS = OWNER_EMAILS.includes(String(user?.email ?? "").toLowerCase()) ? OWNER_IDLE_MS : MEMBER_IDLE_MS;
  const [warning, setWarning] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    if (!isAuthenticated) return;
    last.current = Date.now();
    const bump = () => {
      last.current = Date.now();
      try { localStorage.setItem("tgc-last-active", String(last.current)); } catch { /* ignore */ }
    };
    // Moving the mouse counts as activity too (at most every 20 seconds), so reading a long document keeps you signed in.
    let lastMove = 0;
    const move = () => { if (Date.now() - lastMove > 20_000) { lastMove = Date.now(); bump(); } };
    const events = ["mousedown", "keydown", "touchstart", "scroll", "wheel"];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    window.addEventListener("mousemove", move, { passive: true });
    const timer = window.setInterval(() => {
      let shared = last.current;
      try { shared = Math.max(shared, Number(localStorage.getItem("tgc-last-active") ?? 0)); } catch { /* ignore */ }
      const idle = Date.now() - shared;
      if (idle >= IDLE_MS) {
        window.clearInterval(timer);
        void signOut().then(() => toast.message(`You were signed out after ${Math.round(IDLE_MS / 60_000)} minutes without activity.`));
      } else setWarning(idle >= IDLE_MS - WARN_MS);
    }, 15_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      window.removeEventListener("mousemove", move);
      window.clearInterval(timer);
    };
  }, [isAuthenticated, signOut, IDLE_MS]);
  if (!warning) return null;
  return (
    <div role="alertdialog" aria-live="assertive" className="fixed bottom-4 left-1/2 z-[60] w-[min(92vw,440px)] -translate-x-1/2 border-t-[3px] border-green bg-navy px-5 py-4 text-paper shadow-xl">
      <p className="font-display text-sm font-bold">Still there?</p>
      <p className="mt-1 text-[0.74rem] text-paper/80">For security, you'll be signed out in about two minutes.</p>
      <Button size="sm" className="mt-3 cursor-pointer rounded-none bg-green text-navy hover:bg-green/90" onClick={() => { localStorage.setItem("tgc-last-active", String(Date.now())); setWarning(false); }}>Stay signed in</Button>
    </div>
  );
}

/** When two-step sign-in is on, asks for the code once per session before anything else. */
export function TwoStepGate() {
  const status = useQuery(api.mfa.status);
  const verify = useMutation(api.mfa.verify);
  const { signOut } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  if (!status?.enabled || status.verified) return null;
  return (
    <Dialog open>
      <DialogContent className="max-w-sm gap-0 border-border bg-card p-0 [&>button]:hidden">
        <div className="border-b-[3px] border-green bg-navy px-6 py-5 text-paper">
          <ShieldCheck className="size-6 text-green" />
          <DialogTitle className="mt-2 text-lg font-semibold">Two-step sign-in</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-paper/75">Enter the 6-digit code from your authenticator app.</DialogDescription>
        </div>
        <form
          className="space-y-3 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await verify({ code });
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "That code didn't work.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123 456" className="rounded-none text-center font-mono text-lg tracking-[0.3em]" aria-label="Authenticator code" />
          <Button type="submit" disabled={busy || code.replace(/\s/g, "").length !== 6} className="w-full cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">Confirm</Button>
          <button type="button" onClick={() => void signOut()} className="w-full cursor-pointer text-center text-[0.7rem] text-muted-foreground underline">Sign out</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Set up or turn off two-step sign-in (shown in Administration and on the profile). */
export function TwoStepSettings() {
  const status = useQuery(api.mfa.status);
  const begin = useMutation(api.mfa.beginSetup);
  const confirm = useMutation(api.mfa.confirmSetup);
  const disable = useMutation(api.mfa.disable);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState("");
  if (!status?.eligible) return null;
  return (
    <section className="border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <KeyRound className="size-4 text-navy" />
        <h3 className="font-display text-sm font-bold text-deep-navy">Two-step sign-in</h3>
        <span className={`ml-auto px-2 py-0.5 text-[0.6rem] font-bold ${status.enabled ? "bg-green text-navy" : "bg-sand text-navy"}`}>{status.enabled ? "On" : "Off"}</span>
      </div>
      <p className="mt-2 text-[0.72rem] leading-5 text-muted-foreground">
        After your email code, you'll also enter a code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password and others). Sensitive administrator actions require it.
      </p>
      {!status.enabled && !setup && (
        <Button size="sm" className="mt-3 cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={async () => {
          try {
            const r = await begin({});
            const QR = await import("qrcode");
            setSetup({ secret: r.secret, qr: await QR.toDataURL(r.uri, { margin: 1, width: 200, color: { dark: "#1F3954" } }) });
          } catch (e) { toast.error(e instanceof Error ? e.message : "Could not start set-up."); }
        }}>Turn on two-step sign-in</Button>
      )}
      {setup && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[200px_1fr]">
          <img src={setup.qr} alt="QR code to add the Hub to your authenticator app" className="border border-border" width={200} height={200} />
          <div className="space-y-2 text-[0.72rem] text-navy">
            <p>1. Scan the code with your authenticator app, or enter this key: <code className="break-all bg-paper px-1 font-mono">{setup.secret}</code></p>
            <p>2. Enter the 6-digit code it shows:</p>
            <div className="flex gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={7} className="w-32 rounded-none font-mono" aria-label="Code from your app" />
              <Button size="sm" className="cursor-pointer rounded-none bg-green text-navy" onClick={async () => {
                try { await confirm({ code }); setSetup(null); setCode(""); toast.success("Two-step sign-in is on."); } catch (e) { toast.error(e instanceof Error ? e.message : "That code didn't match."); }
              }}>Confirm</Button>
            </div>
          </div>
        </div>
      )}
      {status.enabled && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Current code" inputMode="numeric" maxLength={7} className="w-32 rounded-none font-mono" aria-label="Current code to turn off" />
          <Button size="sm" variant="outline" className="cursor-pointer rounded-none" onClick={async () => {
            try { await disable({ code }); setCode(""); toast.success("Two-step sign-in is off."); } catch (e) { toast.error(e instanceof Error ? e.message : "That code didn't match."); }
          }}>Turn off</Button>
        </div>
      )}
    </section>
  );
}
