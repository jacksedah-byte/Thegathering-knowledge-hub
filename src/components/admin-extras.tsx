/** Administration extras: usage reports, external links, full backup and restore, and bulk people import. */
import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Download, Upload, Ban, FileJson, Users } from "lucide-react";
import { formatDateTime } from "@/lib/taxonomy";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

function downloadText(text: string, filename: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Usage and compliance report: reads, downloads, unsigned documents, unacknowledged records. */
export function UsageReport() {
  const data = useQuery(api.reports.usage);
  if (!data) return <p className="text-xs text-muted-foreground">Loading report…</p>;
  const t = data.totals;
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-sm font-semibold text-deep-navy">Usage and compliance</h2>
        <p className="mt-0.5 text-[0.68rem] text-muted-foreground">Live figures from the Hub records. "Last 30 days" counts activity since {new Date(Date.now() - 30 * 86_400_000).toLocaleDateString("en-GB")}.</p>
      </div>
      <div className="grid gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
        {[
          ["Documents", t.documents, `${t.published} published · ${t.archived} archived`],
          ["Active members", t.members, "With access to the Hub"],
          ["Reads (all time)", t.totalViews, `${t.views30} in last 30 days`],
          ["Downloads (30 days)", t.downloads30, "From the audit trail"],
          ["Unsigned requests", t.pendingSignatures, "Waiting for a signature"],
          ["Active external links", t.activeLinks, "Shared outside the team"],
        ].map(([label, value, note]) => (
          <div key={String(label)} className="bg-card px-4 py-3">
            <p className="eyebrow text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-xl font-semibold text-deep-navy">{value}</p>
            <p className="mt-0.5 text-[0.6rem] text-muted-foreground">{note}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-navy/70">Most read records</h3>
          <Button
            size="sm"
            variant="outline"
            className="rounded-none text-[0.64rem]"
            onClick={() => {
              const rows = data.topDocs.map((d) => ({ ref: d.ref, title: d.title, views: d.views, views30: d.views30, downloads: d.downloads }));
              const csv = ["ref,title,views,views30,downloads", ...rows.map((r) => `"${r.ref.replace(/"/g, '""')}","${r.title.replace(/"/g, '""')}",${r.views},${r.views30},${r.downloads}`)].join("\n");
              downloadText(csv, `hub-usage-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
            }}
          >
            <Download className="mr-1.5 size-3.5" /> Export CSV
          </Button>
        </div>
        {data.topDocs.length === 0 ? (
          <p className="mt-3 text-[0.68rem] text-muted-foreground">No reads are recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto border border-border">
            <table className="w-full min-w-[560px] text-left text-[0.68rem]">
              <thead className="bg-card/60 text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Record</th>
                  <th className="px-3 py-2">Reads</th>
                  <th className="px-3 py-2">30 days</th>
                  <th className="px-3 py-2">Downloads</th>
                </tr>
              </thead>
              <tbody>
                {data.topDocs.map((d) => (
                  <tr key={d.id} className="border-t border-border">
                    <td className="px-3 py-2"><span className="font-mono text-[0.6rem] text-muted-foreground">{d.ref}</span> {d.title}</td>
                    <td className="px-3 py-2">{d.views}</td>
                    <td className="px-3 py-2">{d.views30}</td>
                    <td className="px-3 py-2">{d.downloads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-navy/70">Unsigned documents</h3>
          {data.unsigned.length === 0 ? (
            <p className="mt-2 text-[0.68rem] text-muted-foreground">No signature requests are waiting.</p>
          ) : (
            <ul className="mt-2 border-t border-border">
              {data.unsigned.map((u) => (
                <li key={u.id} className="border-b border-border py-2 text-[0.68rem]">
                  <p className="font-medium text-navy">{u.title} <span className="font-mono text-[0.6rem] text-muted-foreground">{u.ref}</span></p>
                  <p className="text-[0.62rem] text-muted-foreground">Sent {formatDateTime(u.createdAt)} · waiting for {u.waiting}: {u.signers || "—"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-navy/70">Acknowledgements outstanding</h3>
          {data.unacknowledged.length === 0 ? (
            <p className="mt-2 text-[0.68rem] text-muted-foreground">No published record needs acknowledgement.</p>
          ) : (
            <ul className="mt-2 border-t border-border">
              {data.unacknowledged.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 border-b border-border py-2 text-[0.68rem]">
                  <span><span className="font-medium text-navy">{d.title}</span> <span className="font-mono text-[0.6rem] text-muted-foreground">{d.ref} v{d.version}</span></span>
                  <span className="shrink-0 text-[0.62rem] text-muted-foreground">{d.acknowledged}/{d.members} acknowledged · {d.outstanding} open</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-navy/70">Recent downloads (30 days)</h3>
        {data.recentDownloads.length === 0 ? (
          <p className="mt-2 text-[0.68rem] text-muted-foreground">No downloads in the last 30 days.</p>
        ) : (
          <ul className="mt-2 border-t border-border">
            {data.recentDownloads.map((d, i) => (
              <li key={i} className="flex justify-between gap-3 border-b border-border py-1.5 text-[0.66rem]">
                <span><span className="font-medium text-navy">{d.actor}</span> · {d.title}</span>
                <span className="shrink-0 text-[0.6rem] text-muted-foreground">{formatDateTime(d.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Every external sharing link in one list, with a Cancel button. */
export function ActiveLinksPanel() {
  const links = useQuery(api.admin.activeLinks);
  const revoke = useMutation(api.admin.revokeLinkAny);
  const [busy, setBusy] = useState<string | null>(null);
  if (!links) return <p className="text-xs text-muted-foreground">Loading links…</p>;
  const active = links.filter((l) => l.state === "active");
  return (
    <div>
      <h2 className="font-display text-sm font-semibold text-deep-navy">Shared links</h2>
      <p className="mt-0.5 text-[0.68rem] text-muted-foreground">{active.length} active outside link{active.length === 1 ? "" : "s"}. Cancel any link to stop it at once. Expired links stop by themselves.</p>
      {links.length === 0 ? (
        <p className="mt-4 text-[0.68rem] text-muted-foreground">No external links have been created.</p>
      ) : (
        <div className="mt-4 overflow-x-auto border border-border">
          <table className="w-full min-w-[760px] text-left text-[0.68rem]">
            <thead className="bg-card/60 text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Document</th>
                <th className="px-3 py-2">For</th>
                <th className="px-3 py-2">Created by</th>
                <th className="px-3 py-2">Ends</th>
                <th className="px-3 py-2">Opens</th>
                <th className="px-3 py-2">State</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l._id} className="border-t border-border">
                  <td className="px-3 py-2"><span className="font-mono text-[0.6rem] text-muted-foreground">{l.docRef}</span> {l.docTitle}</td>
                  <td className="px-3 py-2">{l.recipientEmail || l.label || "—"}</td>
                  <td className="px-3 py-2">{l.createdBy}</td>
                  <td className="px-3 py-2">{formatDateTime(l.expiresAt)}</td>
                  <td className="px-3 py-2">{l.views}</td>
                  <td className="px-3 py-2 capitalize">{l.state}</td>
                  <td className="px-3 py-2 text-right">
                    {l.state === "active" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy === l._id}
                        className="rounded-none text-[0.62rem]"
                        onClick={async () => {
                          setBusy(l._id);
                          try {
                            await revoke({ linkId: l._id });
                            toast.success("Link cancelled.");
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Could not cancel the link.");
                          } finally {
                            setBusy(null);
                          }
                        }}
                      >
                        <Ban className="mr-1 size-3" /> Cancel
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Download a full backup file, or restore from one. */
export function BackupRestorePanel() {
  const exportAll = useQuery(api.backup.exportAll);
  const restore = useMutation(api.backup.restore);
  const fileRef = useRef<HTMLInputElement>(null);
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState(false);

  async function download() {
    if (!exportAll) {
      toast.error("The backup is not ready yet.");
      return;
    }
    const text = JSON.stringify(exportAll);
    downloadText(text, `tgc-hub-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
    toast.success("Backup file downloaded. Keep it in a safe place.");
  }

  async function runRestore(mode: "merge" | "replace") {
    if (!json.trim()) {
      toast.error("Choose a backup file first.");
      return;
    }
    setBusy(true);
    try {
      const res = await restore({ json, mode });
      toast.success(`Restore complete: ${Object.entries(res.counts).map(([k, n]) => `${k} ${n}`).join(", ")}`);
      setJson("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <FileJson className="size-4 text-navy/60" />
        <h2 className="font-display text-[0.72rem] font-bold uppercase tracking-[0.08em] text-deep-navy">Full backup and restore</h2>
      </div>
      <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
        Export every content table as one JSON file: documents, versions, approvals, comments,
        contracts, projects, registers, policies, templates, guides, people invitations and settings.
        Accounts, passwords, tokens and the audit trail are not included.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" className="rounded-none text-[0.64rem]" onClick={download}>
          <Download className="mr-1.5 size-3.5" /> Download backup
        </Button>
        <Button size="sm" variant="outline" className="rounded-none text-[0.64rem]" onClick={() => fileRef.current?.click()}>
          <Upload className="mr-1.5 size-3.5" /> Choose backup file
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 8_000_000) {
              toast.error("The file is larger than 8 MB.");
              return;
            }
            setJson(await f.text());
            toast.message(`Read ${f.name}. Choose how to restore it.`);
          }}
        />
      </div>
      {json && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-[0.64rem] text-muted-foreground">File ready ({Math.round(json.length / 1024)} KB). "Merge" adds missing records and updates documents; "Replace" also overwrites templates, guides, contracts and other lists with the file's version.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} className="rounded-none bg-deep-navy text-paper hover:bg-navy" onClick={() => void runRestore("merge")}>Restore (merge)</Button>
            <Button size="sm" disabled={busy} variant="outline" className="rounded-none border-destructive/40 text-destructive" onClick={() => void runRestore("replace")}>Restore (replace lists)</Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Bulk import of people: paste or upload a CSV, then create invitations. */
export function ImportPeopleDialog({ onClose }: { onClose: () => void }) {
  const importPeople = useMutation(api.admin.importPeople);
  const [csv, setCsv] = useState("email,name,role,title,department,engagementEnd\n");
  const [allowExternal, setAllowExternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: number; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto border-border bg-card">
        <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-deep-navy">
          <Users className="size-4" /> Import people
        </DialogTitle>
        <DialogDescription className="text-xs leading-5 text-muted-foreground">
          Paste a CSV or choose a file. Columns: email (required), name, role, title, department, engagementEnd.
          Valid roles: admin, ceo, ops, lead, manager, finance, comms, partnerships, collaborator, volunteer, partner.
          This creates invitations only. No email is sent; each person gets the role when they first sign in.
        </DialogDescription>
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="rounded-none text-[0.64rem]" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-1.5 size-3.5" /> Choose CSV file
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCsv(await f.text());
              }}
            />
            <label className="flex cursor-pointer items-center gap-2 text-[0.66rem] text-muted-foreground">
              <input type="checkbox" checked={allowExternal} onChange={(e) => setAllowExternal(e.target.checked)} className="size-3.5 accent-[#33cc7a]" />
              Allow addresses outside the company domain
            </label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="people-csv" className="eyebrow text-navy/60">CSV data</Label>
            <Textarea id="people-csv" rows={7} value={csv} onChange={(e) => setCsv(e.target.value)} className="font-mono text-[0.66rem] rounded-none" />
          </div>
          {result && (
            <div className="border border-border bg-paper p-3 text-[0.66rem]">
              <p className="font-medium text-navy">{result.created} invitations added, {result.skipped} skipped.</p>
              {result.errors.length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                  {result.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" className="rounded-none" onClick={onClose}>Close</Button>
          <Button
            disabled={busy || csv.trim().length < 10}
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={async () => {
              setBusy(true);
              try {
                const res = await importPeople({ csv, allowExternal });
                setResult(res);
                toast.success(`${res.created} invitations added.`);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Import failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Import people
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
