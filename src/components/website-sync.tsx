import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/taxonomy";
import { ORG_TOKENS, orgToken } from "@/lib/org-facts";
import { AlertTriangle, CheckCircle2, Globe, Loader2, RefreshCw } from "lucide-react";

/** Administration: how the Hub stays in step with the website, and what it currently knows. */
export function WebsiteSyncPanel() {
  const status = useQuery(api.orgSync.status);
  const syncNow = useMutation(api.orgSync.syncNow);
  const refreshWord = useMutation(api.orgSync.refreshWordFiles);
  if (status === undefined) return <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-navy" /></div>;
  if (status === null) return <p className="text-[0.74rem] text-muted-foreground">Only administrators can see the website sync.</p>;
  const f = status.facts;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <section>
        <div className="flex flex-wrap items-start justify-between gap-3 border border-border bg-card px-4 py-4">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 size-5 text-navy" />
            <div>
              <p className="font-display text-[0.8rem] font-semibold text-deep-navy">Linked to {status.website.replace(/^https?:\/\//, "")}</p>
              <p className="mt-0.5 text-[0.68rem] leading-5 text-muted-foreground">
                The Hub reads the website every 15 minutes. When the team, roles, contact details, services, platforms or figures change on the website, every document that mentions them shows the new details: on screen, in shared links, in Word files and in anything sent for signature from then on. Signed copies never change.
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.66rem]">
                {status.syncedAt ? <span className="flex items-center gap-1 text-[#1A8F52]"><CheckCircle2 className="size-3.5" /> Checked {formatDateTime(status.syncedAt)}</span> : <span className="text-muted-foreground">Not read yet</span>}
                {status.changedAt && <span className="text-muted-foreground">Last change {formatDateTime(status.changedAt)}</span>}
                {status.lastError && <span className="flex items-center gap-1 text-red-700"><AlertTriangle className="size-3.5" /> Last attempt failed: {status.lastError}</span>}
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" className="cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper" onClick={() => syncNow().then(() => toast.success("Reading the website now; this takes a few seconds.")).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't start the sync."))}>
            <RefreshCw className="mr-1.5 size-3.5" /> Sync now
          </Button>
          <Button type="button" variant="outline" className="cursor-pointer rounded-none border-border text-navy hover:bg-muted" onClick={() => refreshWord().then((r) => toast.success(`Rebuilding ${r.queued} Word files with the current team and details. This takes a few minutes.`)).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't refresh the Word files."))}>
            <RefreshCw className="mr-1.5 size-3.5" /> Refresh all Word files
          </Button>
        </div>

        {f && (
          <>
            <h3 className="eyebrow mt-6 border-b border-border pb-2 text-navy/60">Team and roles on the website ({f.team.length})</h3>
            <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[380px] text-[0.7rem]">
              <tbody>
                {f.team.map((p) => (
                  <tr key={`${p.name}-${p.role}`} className="border-b border-border">
                    <td className="py-1.5 pr-3 text-muted-foreground">{p.group}</td>
                    <td className="py-1.5 pr-3 font-semibold text-deep-navy">{p.name}</td>
                    <td className="py-1.5">{p.role || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <h3 className="eyebrow mt-6 border-b border-border pb-2 text-navy/60">Contact details</h3>
            <dl className="mt-2 grid grid-cols-[7rem_minmax(0,1fr)] gap-y-1 text-[0.7rem] sm:grid-cols-[10rem_1fr]">
              {(["email", "partnershipsEmail", "phone", "whatsapp", "booking", "address", "location", "hours"] as const).map((k) => (
                <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="text-deep-navy">{f.organisation[k] || "— (not set on the website)"}</dd></div>
              ))}
            </dl>
          </>
        )}

        <h3 className="eyebrow mt-6 border-b border-border pb-2 text-navy/60">Recent changes</h3>
        <ul className="mt-2 space-y-1">
          {status.changes.length === 0 ? <li className="text-[0.7rem] text-muted-foreground">No changes yet.</li> : status.changes.map((c, i) => <li key={i} className="text-[0.7rem]"><span className="text-muted-foreground">{formatDateTime(c.at)}</span> · {c.summary}</li>)}
        </ul>
      </section>

      <section>
        <h3 className="eyebrow border-b border-border pb-2 text-navy/60">Website details you can use in any document</h3>
        <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">Type one of these into a document and it shows the website's current value. Names of role holders, contact emails and headline figures already in the library update by themselves.</p>
        <ul className="mt-3 divide-y divide-border border border-border bg-card">
          {ORG_TOKENS.map((t) => {
            const key = t.token.slice(6, -2);
            const value = f ? orgToken(f, key) : null;
            const short = value && !value.includes("\n") ? value : value ? "(a table or list)" : "— not set";
            return (
              <li key={t.token} className="px-3 py-2">
                <code className="font-mono text-[0.66rem] text-navy">{t.token}</code>
                <p className="text-[0.64rem] text-muted-foreground">{t.shows} · <span className="text-deep-navy">{short}</span></p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
