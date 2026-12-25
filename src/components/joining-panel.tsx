import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { CalendarClock, Lock } from "lucide-react";

const fmt = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" });

/** New members' signing deadlines: who still has documents to sign, by when, and who is paused. */
export function JoiningDeadlinesPanel() {
  const data = useQuery(api.joining.openPacks);
  const extend = useMutation(api.joining.extend);
  const setDays = useMutation(api.joining.setDays);
  const [days, setDaysInput] = useState<string>("");
  if (!data) return null;
  const run = async (p: Promise<unknown>, ok: string) => {
    try { await p; toast.success(ok); } catch (e) { toast.error(e instanceof Error ? e.message : "That didn't work."); }
  };
  return (
    <motion.section initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-6 border border-border bg-card">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <CalendarClock className="size-4 text-navy" />
        <h2 className="font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Joining deadlines</h2>
        <span className="font-mono text-[0.62rem] text-muted-foreground">{data.people.length} open</span>
        <form
          className="ml-auto flex items-center gap-2 text-[0.7rem] text-muted-foreground"
          onSubmit={(e) => { e.preventDefault(); const n = Number(days); if (n) void run(setDays({ days: n }), `New members now have ${n} days to sign.`); }}
        >
          <label htmlFor="joining-days">New members have</label>
          <input id="joining-days" type="number" min={1} max={60} placeholder={String(data.days)} value={days} onChange={(e) => setDaysInput(e.target.value)} className="h-7 w-14 border border-border bg-background px-2 text-[0.72rem]" />
          <span>days to sign</span>
          <button type="submit" disabled={!days} className="bg-navy px-2 py-1 font-display text-[0.62rem] font-semibold text-paper disabled:opacity-40">Save</button>
        </form>
      </header>
      <p className="border-b border-border px-4 py-2 text-[0.7rem] text-muted-foreground">
        Packs go to company addresses automatically when someone is invited. Reminders go out 3 days before and on the last day. After the deadline, the person can only open their own documents until they sign.
      </p>
      {data.people.length === 0 ? (
        <p className="px-4 py-4 text-[0.78rem] text-muted-foreground">Nobody has documents outstanding.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.people.map((p) => (
            <li key={p.email} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[0.8rem] font-semibold text-deep-navy">{p.name} <span className="font-normal text-muted-foreground">· {p.role}</span></p>
                <p className="text-[0.66rem] text-muted-foreground">{p.email} · {p.left.length} of {p.total} to sign: {p.left.slice(0, 3).join(", ")}{p.left.length > 3 ? "…" : ""}</p>
              </div>
              <span className={cn("inline-flex items-center gap-1 border px-2 py-0.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.06em]", p.onHold ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800")}>
                {p.onHold ? <Lock className="size-3" /> : <CalendarClock className="size-3" />}
                {p.onHold ? `Paused since ${fmt(p.dueAt)}` : `Due ${fmt(p.dueAt)}`}
              </span>
              <button type="button" onClick={() => void run(extend({ email: p.email, days: 7 }), `${p.name} has 7 more days.`)} className="border border-border px-2.5 py-1 font-display text-[0.64rem] font-semibold text-navy hover:bg-muted">
                +7 days
              </button>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}
