import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { motion, AnimatePresence } from "motion/react";
import { api } from "@/convex/_generated/api";
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { ChevronDown, PenLine } from "lucide-react";

/** Documents waiting for the signed-in person's signature, where it is their turn. */
export function WaitingForMePanel() {
  const rows = useQuery(api.myDocuments.waitingForMe);
  const saved = useQuery(api.savedSignatures.mine);
  if (!rows || rows.length === 0) return null;
  return (
    <motion.section initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-6 border-l-[3px] border-amber-400 bg-card shadow-sm">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <PenLine className="size-4 text-amber-600" />
        <h2 className="font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Waiting for your signature</h2>
        <span className="bg-amber-100 px-2 py-0.5 font-mono text-[0.62rem] font-bold text-amber-800">{rows.length}</span>
        <span className="ml-auto text-[0.66rem] text-muted-foreground">
          {saved ? "Your saved signature is applied in one click." : <>Save your signature on <Link className="underline" to="/profile">your profile</Link> to sign in one click.</>}
        </span>
      </header>
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.requestId} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[0.58rem] text-muted-foreground">{r.ref}</p>
              <p className="text-[0.8rem] font-semibold text-deep-navy">{r.title}</p>
              <p className="text-[0.64rem] text-muted-foreground">
                Sent by {r.sentBy} on {formatDateTime(r.sentAt)}
                {r.others.length ? ` · also signing: ${r.others.map((o) => `${o.name}${o.status === "signed" ? " (signed)" : ""}`).join(", ")}` : ""}
              </p>
            </div>
            <Link to={r.signUrl} className="bg-navy px-3 py-1.5 font-display text-[0.66rem] font-semibold text-paper hover:bg-deep-navy">Review and sign</Link>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}

/** Leadership: every document that carries the company's signature, and where each stands. */
export function CompanySignaturesPanel() {
  const rows = useQuery(api.myDocuments.companySignatures);
  const [open, setOpen] = useState(false);
  if (!rows || rows.length === 0) return null;
  const waiting = rows.reduce((n, r) => n + r.waitingForYou, 0);
  return (
    <section className="mt-6 border border-border bg-card">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-left hover:bg-muted/40">
        <h2 className="font-display text-[0.78rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Documents that need your signature</h2>
        <span className="text-[0.66rem] text-muted-foreground">{rows.filter((r) => r.companySigns).length} carry the company's signature · {waiting} waiting for you</span>
        <ChevronDown className={cn("ml-auto size-4 text-navy transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <table className="w-full border-t border-border text-[0.72rem]">
              <thead className="bg-muted/50 text-left text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2">Document</th>
                  <th className="px-2 py-2">Signed by</th>
                  <th className="px-2 py-2">For roles</th>
                  <th className="px-2 py-2 text-right">Waiting for you</th>
                  <th className="px-2 py-2 text-right">With others</th>
                  <th className="px-4 py-2 text-right">Complete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.ref} className={cn(r.waitingForYou > 0 && "bg-amber-50/60")}>
                    <td className="px-4 py-2">
                      <Link to={`/documents/${r.documentId}`} className="font-semibold text-deep-navy hover:underline">{r.title}</Link>
                      <p className="font-mono text-[0.56rem] text-muted-foreground">{r.ref}</p>
                    </td>
                    <td className="px-2 py-2">{r.companySigns ? "The person and the company" : "The person"}</td>
                    <td className="px-2 py-2 text-muted-foreground">{r.roles.length > 3 ? `${r.roles.slice(0, 3).join(", ")} +${r.roles.length - 3}` : r.roles.join(", ")}</td>
                    <td className="px-2 py-2 text-right font-mono font-bold text-amber-700">{r.waitingForYou || ""}</td>
                    <td className="px-2 py-2 text-right font-mono">{r.waitingForOthers || ""}</td>
                    <td className="px-4 py-2 text-right font-mono text-[#167A47]">{r.completed || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
