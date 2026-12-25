import { Link } from "react-router";
import { DownloadGate, useRecordDownload } from "@/components/download-access";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  ClassificationBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import {
  Archive,
  Download,
  FolderArchive,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { categoryLabel, formatDate } from "@/lib/taxonomy";
import { useAuth } from "@/hooks/use-auth";

export default function ArchivesPage() {
  const recordFile = useRecordDownload();
  const { user } = useAuth();
  const archived = useQuery(api.documents.list, {
    view: "archived",
    limit: 300,
  });
  const retention = useQuery(api.knowledge.retentionRules);
  const projects = useQuery(api.projects.list);
  const stats = useQuery(api.documents.stats);
  const register = useQuery(api.admin.exportRegister);
  const canExport = ["admin", "ceo"].includes(user?.role ?? "");

  function exportCsv() {
    if (!register || register.length === 0) {
      toast.error("No register records are available to export.");
      return;
    }
    const headers = Object.keys(register[0]);
    const escape = (value: unknown) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [
      headers.join(","),
      ...register.map((row) =>
        headers
          .map((header) => escape((row as Record<string, unknown>)[header]))
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gathering-and-co-document-register-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Document register exported as CSV.", {
      description: `${register.length} records with metadata, retention and classification.`,
    });
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Module 8 · Records management & institutional archiving"
        title="Archives and retention"
        description="Completed and historical records remain searchable to authorised users with their metadata, versions and provenance intact. Retention periods are minimums, not automatic disposal dates."
        actions={
          canExport ? (
            <DownloadGate label="Request export" className="h-10 px-4">
              <Button
                variant="outline"
                className="rounded-none border-border"
                onClick={async () => { if (await recordFile("Document register (CSV)")) exportCsv(); }}
              >
                <Download className="mr-2 size-4" /> Export register (CSV)
              </Button>
            </DownloadGate>
          ) : undefined
        }
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          ["Archived records", stats?.archived ?? "—", "Retained and searchable"],
          ["Legal holds", stats?.retentionHolds ?? "—", "No disposal permitted"],
          [
            "Archive collections",
            projects?.length ?? "—",
            "Projects and editions",
          ],
        ].map(([label, value, note]) => (
          <div key={label as string} className="bg-card px-5 py-5">
            <p className="eyebrow text-muted-foreground">{label}</p>
            <p className="mt-2 font-display text-[1.9rem] leading-none font-semibold text-deep-navy">
              {value}
            </p>
            <p className="mt-2 text-[0.66rem] text-muted-foreground">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 grid gap-10 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <SectionLabel
            action={
              <Link
                to="/documents"
                className="font-display text-[0.66rem] text-navy underline underline-offset-2"
              >
                Current library
              </Link>
            }
          >
            Archived records
          </SectionLabel>
          {!archived ? (
            <div className="mt-4 h-40 animate-pulse border border-border bg-muted/30" />
          ) : archived.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No archived records yet"
                description="Records archived from the library appear here. Archiving preserves discovery for authorised users — it does not make a record inaccessible."
                icon={<FolderArchive className="size-5" />}
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto border-y border-border">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-card/60">
                    {["Record", "Owner", "Retention", "Archived", "Access"].map((h) => (
                      <th
                        key={h}
                        className="px-3 py-2.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {archived.map((doc) => (
                    <tr key={doc._id} className="border-b border-border last:border-b-0 hover:bg-card/60">
                      <td className="px-3 py-3.5">
                        <Link to={`/documents/${doc._id}`} className="group">
                          <span className="block font-display text-[0.78rem] font-medium text-deep-navy group-hover:text-navy">
                            {doc.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[0.6rem] text-muted-foreground">
                            {doc.ref} · {categoryLabel(doc.category, true)}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3.5 text-[0.68rem] text-muted-foreground">
                        {doc.owner}
                      </td>
                      <td className="px-3 py-3.5 text-[0.68rem] text-navy">
                        {doc.reviewDate ? `Review ${formatDate(doc.reviewDate)}` : "Per schedule"}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="text-[0.68rem] text-navy">
                          {formatDate(doc.archivedAt)}
                        </span>
                        <span className="mt-1 block">
                          <StatusBadge status={doc.status} />
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <ClassificationBadge classification={doc.classification} />
                          {doc.legalHold && (
                            <span className="inline-flex items-center gap-1 text-[0.58rem] uppercase tracking-[0.06em] text-destructive">
                              <Lock className="size-2.5" /> Legal hold
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 flex items-start gap-2 text-[0.64rem] leading-5 text-muted-foreground">
            <Archive className="mt-0.5 size-3.5 shrink-0" />
            Archived records retain their version and approval history. Only a
            Super Administrator or CEO can restore content.
          </p>
        </section>

        <section>
          <SectionLabel>Retention schedule</SectionLabel>
          <div className="mt-4 overflow-x-auto border border-border">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {["Record category", "Minimum", "Basis"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2 font-display text-[0.55rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(retention ?? []).map((rule) => (
                  <tr key={rule._id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-2.5 text-[0.68rem] font-medium text-navy">
                      {rule.category}
                    </td>
                    <td className="px-3 py-2.5 text-[0.66rem] text-navy">
                      {rule.period}
                    </td>
                    <td className="px-3 py-2.5 text-[0.62rem] leading-5 text-muted-foreground">
                      {rule.basis}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[0.64rem] leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
            The schedule is proposed and requires management and, where relevant,
            legal confirmation before disposal decisions are made. Records under
            audit, investigation or legal hold must not be deleted.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
