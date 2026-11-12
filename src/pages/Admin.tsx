import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { LogoMark } from "@/components/brand";
import { EmptyState } from "@/components/institutional";
import { ContentManagement } from "@/components/content-management";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Activity,
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  FileStack,
  HardDrive,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  ROLES,
  activityLabel,
  formatBytes,
  formatDate,
  formatDateTime,
  roleLabel,
} from "@/lib/taxonomy";
import type { MemberItem } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";

type AssignableRole =
  | "admin"
  | "ceo"
  | "ops"
  | "lead"
  | "manager"
  | "collaborator"
  | "volunteer"
  | "partner"
  | "user"
  | "member";

export default function AdminPage() {
  const { user } = useAuth();
  const overview = useQuery(api.admin.overview);
  const members = useQuery(api.accounts.directory);
  const requests = useQuery(api.admin.accessRequests);
  const logs = useQuery(api.admin.auditLogs, { limit: 80 });
  const retention = useQuery(api.knowledge.retentionRules);
  const articles = useQuery(api.knowledge.articles, {});
  const positions = useQuery(api.knowledge.positions);
  const register = useQuery(api.admin.exportRegister);
  const [selectedMember, setSelectedMember] = useState<MemberItem | null>(null);

  if (user?.role !== "admin") {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg py-20 text-center">
          <div className="mx-auto flex size-14 items-center justify-center border border-border bg-card">
            <Lock className="size-5 text-navy/50" />
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-deep-navy">
            Administration access required
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The Administration Centre is available only to the organisation's
            Super Administrator. Your current role is{" "}
            <span className="font-medium text-navy">{roleLabel(user?.role)}</span>.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-none">
            <Link to="/dashboard">Return to dashboard</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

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
          .map((h) => escape((row as Record<string, unknown>)[h]))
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
    toast.success("Institutional document register exported.");
  }

  return (
    <AppShell>
      {/* CMS identity */}
      <div className="flex flex-col gap-5 border-b border-border pb-7 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-navy p-1.5 ring-2 ring-green/60">
            <LogoMark tone="paper" className="size-full" />
          </div>
          <div>
            <p className="eyebrow text-green">Content management system</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-deep-navy sm:text-[1.85rem]">
              Administration Centre
            </h1>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              The Gathering &amp; Co. · institutional control environment
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-none" onClick={exportCsv}>
            <Download className="mr-2 size-4" /> Export register
          </Button>
          <Button asChild className="rounded-none bg-deep-navy font-display text-[0.72rem] text-paper hover:bg-navy">
            <Link to="/documents">
              <FileStack className="mr-2 size-4" /> Open library
            </Link>
          </Button>
        </div>
      </div>

      {overview && (
        <div className="mt-7 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Documents", overview.documents, "All records in the register"],
            ["Published", overview.published, "Released to the institution"],
            ["Awaiting review", overview.awaitingReview, "Submitted or under review"],
            ["Archived", overview.archived, "Retained and searchable"],
            ["Members", overview.members, `${overview.administrators} administrators`],
            ["Agreements", overview.contracts, "Contract register entries"],
            ["Storage used", formatBytes(overview.storedBytes), `${overview.filesAttached} files attached`],
            ["Access requests", overview.pendingAccessRequests, "Pending resolution"],
          ].map(([label, value, note]) => (
            <div key={label as string} className="bg-card px-5 py-4">
              <p className="eyebrow text-muted-foreground">{label}</p>
              <p className="mt-1.5 font-display text-[1.65rem] leading-none font-semibold text-deep-navy">
                {value}
              </p>
              <p className="mt-1.5 text-[0.62rem] text-muted-foreground">{note}</p>
            </div>
          ))}
        </div>
      )}

      <Tabs defaultValue="overview" className="mt-8">
        <TabsList className="h-auto w-full justify-start gap-0 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
          {[
            ["overview", "Overview"],
            ["members", "Members & roles"],
            ["requests", `Access requests${requests?.filter((r) => r.status === "pending").length ? ` (${requests.filter((r) => r.status === "pending").length})` : ""}`],
            ["audit", "Audit trail"],
            ["content", "Structure & knowledge"],
            ["retention", "Retention"],
            ["continuity", "Export & continuity"],
            ["notices", "Announcements"],
          ].map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-none border-b-2 border-transparent bg-transparent px-3 py-2.5 font-display text-[0.7rem] font-medium whitespace-nowrap text-muted-foreground data-[state=active]:border-green data-[state=active]:bg-transparent data-[state=active]:text-deep-navy data-[state=active]:shadow-none"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <section>
              <h2 className="eyebrow border-b border-border pb-2 text-navy/60">
                Governance posture
              </h2>
              <div className="mt-4 grid gap-px border border-border bg-border sm:grid-cols-2">
                {[
                  ["Templates", `${overview?.templates ?? "—"} approved templates`],
                  ["Knowledge articles", `${overview?.knowledgeArticles ?? "—"} guidance records`],
                  ["Projects & events", `${overview?.projects ?? "—"} archive structures`],
                  ["Legal holds", `${overview?.legalHolds ?? 0} records protected from disposal`],
                  ["Revoked accounts", `${overview?.revoked ?? 0} members without access`],
                  ["Permissions", "Role, classification and explicit grants"],
                ].map(([label, value]) => (
                  <div key={label} className="bg-card px-4 py-4">
                    <p className="font-display text-[0.68rem] font-semibold text-deep-navy">
                      {label}
                    </p>
                    <p className="mt-1 text-[0.64rem] leading-5 text-muted-foreground">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <h2 className="eyebrow mt-8 border-b border-border pb-2 text-navy/60">
                Recent administrative actions
              </h2>
              <ul className="mt-2">
                {(logs ?? []).slice(0, 8).map((log) => (
                  <li key={log._id} className="flex items-start justify-between gap-3 border-b border-border py-3">
                    <div className="min-w-0">
                      <p className="font-display text-[0.7rem] font-medium text-deep-navy">
                        {activityLabel(log.action)}
                      </p>
                      <p className="mt-0.5 truncate text-[0.64rem] text-muted-foreground">
                        {log.actor} · {log.detail || log.targetId}
                      </p>
                    </div>
                    <span className="shrink-0 text-[0.58rem] text-muted-foreground">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <aside className="space-y-6">
              <LibraryUpdate />
              <section className="border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-navy/60" />
                  <h2 className="eyebrow text-navy/60">System safeguards</h2>
                </div>
                <ul className="mt-3 space-y-2.5 text-[0.68rem] leading-5 text-muted-foreground">
                  <li>Authorisation is enforced in every Convex query and mutation.</li>
                  <li>Restricted records are excluded from search and retrieval.</li>
                  <li>Files require an authorised, signed URL before download.</li>
                  <li>Uploads are type and size restricted; unsupported files are rejected.</li>
                  <li>Audit entries are append-only and unavailable to ordinary users.</li>
                </ul>
              </section>
              <section className="border border-border bg-paper p-5">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ink" />
                  <div>
                    <p className="font-display text-xs font-semibold text-deep-navy">
                      Not yet enabled
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[0.66rem] leading-5 text-muted-foreground">
                      <li>Malware scanning of uploads</li>
                      <li>Automated OCR and text extraction from scans</li>
                      <li>Third-party electronic signatures</li>
                      <li>Configured email delivery for notifications</li>
                    </ul>
                    <p className="mt-2 text-[0.62rem] leading-5 text-muted-foreground">
                      These are presented as unavailable rather than simulated.
                    </p>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="members" className="mt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-deep-navy">
                Member directory
              </h2>
              <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                Roles are assigned deliberately. The first account to sign in
                becomes Super Administrator; later accounts join as collaborators.
              </p>
            </div>
            <span className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-muted-foreground">
              {members?.length ?? 0} members
            </span>
          </div>

          <div className="mt-4 overflow-x-auto border-y border-border">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {["Member", "Role", "Function", "Status", ""].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(members ?? []).map((member) => (
                  <tr key={member._id} className="border-b border-border">
                    <td className="px-3 py-3">
                      <p className="font-display text-[0.74rem] font-medium text-deep-navy">
                        {member.name}
                      </p>
                      <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                        {member.email}
                        {member.isAnonymous ? " · guest account" : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-display text-[0.66rem] font-medium text-navy">
                        {roleLabel(member.role)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-[0.66rem] text-navy">{member.title || "—"}</p>
                      <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                        {member.department || "No department"}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      {member.accessRevoked ? (
                        <span className="font-display text-[0.6rem] uppercase tracking-[0.06em] text-destructive">
                          Access revoked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-display text-[0.6rem] uppercase tracking-[0.06em] text-navy/70">
                          <CheckCircle2 className="size-3" /> Active
                        </span>
                      )}
                      {member.engagementEnd && (
                        <p className="mt-0.5 text-[0.58rem] text-muted-foreground">
                          Ends {formatDate(member.engagementEnd)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-none border-border text-[0.64rem]"
                        onClick={() => setSelectedMember(member)}
                      >
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="requests" className="mt-6">
          <h2 className="font-display text-sm font-semibold text-deep-navy">
            Document access requests
          </h2>
          <p className="mt-1 text-[0.68rem] leading-5 text-muted-foreground">
            Approving a request extends access to the requester's role for the
            specific document. The decision is audit logged.
          </p>
          {!requests ? (
            <p className="mt-6 text-xs text-muted-foreground">Loading requests…</p>
          ) : requests.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No access requests"
                description="Requests raised from a restricted document appear here for administrator review."
                icon={<KeyRound className="size-5" />}
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {requests.map((request) => (
                <div
                  key={request._id}
                  className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-[0.74rem] font-semibold text-deep-navy">
                        {request.documentTitle}
                      </p>
                      <span className="font-mono text-[0.6rem] text-muted-foreground">
                        {request.documentRef}
                      </span>
                      <span
                        className={
                          request.status === "pending"
                            ? "bg-chart-3/15 px-1.5 py-0.5 font-display text-[0.55rem] uppercase tracking-[0.06em] text-ink"
                            : request.status === "approved"
                              ? "bg-green/15 px-1.5 py-0.5 font-display text-[0.55rem] uppercase tracking-[0.06em] text-navy"
                              : "bg-destructive/10 px-1.5 py-0.5 font-display text-[0.55rem] uppercase tracking-[0.06em] text-destructive"
                        }
                      >
                        {request.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[0.66rem] text-navy">
                      Requested by {request.userName} · {formatDateTime(request.createdAt)}
                    </p>
                    <p className="mt-1.5 max-w-2xl text-[0.7rem] leading-5 text-muted-foreground">
                      {request.reason}
                    </p>
                  </div>
                  {request.status === "pending" && (
                    <RequestActions requestId={request._id} />
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="mt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-deep-navy">
                Audit trail
              </h2>
              <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                Append-only record of uploads, decisions, permission changes,
                publications, archiving and denied access.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 font-display text-[0.6rem] uppercase tracking-[0.08em] text-muted-foreground">
              <Activity className="size-3" /> {logs?.length ?? 0} recent entries
            </span>
          </div>
          <div className="mt-4 overflow-x-auto border-y border-border">
            <table className="w-full min-w-[800px] text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {["Timestamp", "Actor", "Action", "Target", "Detail"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(logs ?? []).map((log) => (
                  <tr key={log._id} className="border-b border-border align-top">
                    <td className="whitespace-nowrap px-3 py-2.5 text-[0.62rem] text-muted-foreground">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 text-[0.66rem] text-navy">{log.actor}</td>
                    <td className="px-3 py-2.5">
                      <span className="font-display text-[0.62rem] font-medium text-navy">
                        {activityLabel(log.action)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[0.54rem] text-muted-foreground">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[0.6rem] text-muted-foreground">
                      {log.targetId ?? "—"}
                    </td>
                    <td className="max-w-[320px] px-3 py-2.5 text-[0.62rem] leading-5 text-muted-foreground">
                      {log.detail ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
            Audit records are not editable through this interface. Retain them in
            accordance with the records retention schedule.
          </p>
        </TabsContent>

        <TabsContent value="content" className="mt-6">
          <ContentManagement positions={positions ?? []} articles={articles ?? []} />
        </TabsContent>

        <TabsContent value="retention" className="mt-6">
          <h2 className="font-display text-sm font-semibold text-deep-navy">
            Records retention schedule
          </h2>
          <p className="mt-1 max-w-2xl text-[0.68rem] leading-5 text-muted-foreground">
            Retention periods are proposed and require management confirmation.
            They are minimums, not automatic disposal dates. Records under legal
            hold cannot be archived for disposal.
          </p>
          <div className="mt-4 overflow-x-auto border border-border">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {["Category", "Minimum period", "Basis", "Notes"].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(retention ?? []).map((rule) => (
                  <tr key={rule._id} className="border-b border-border">
                    <td className="px-3 py-2.5 text-[0.68rem] font-medium text-navy">
                      {rule.category}
                    </td>
                    <td className="px-3 py-2.5 text-[0.66rem] text-navy">{rule.period}</td>
                    <td className="px-3 py-2.5 text-[0.64rem] text-muted-foreground">
                      {rule.basis}
                    </td>
                    <td className="px-3 py-2.5 text-[0.62rem] leading-5 text-muted-foreground">
                      {rule.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="continuity" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="border border-border bg-card p-6">
              <HardDrive className="size-5 text-navy/50" />
              <h2 className="mt-3 font-display text-sm font-semibold text-deep-navy">
                Institutional data export
              </h2>
              <p className="mt-2 text-[0.72rem] leading-6 text-muted-foreground">
                The document register can be exported with references, titles,
                status, classification, owner, retention category and last
                modified date. Export supports audit, provider migration and
                recovery from the platform interface.
              </p>
              <Button variant="outline" className="mt-4 rounded-none" onClick={exportCsv}>
                <Download className="mr-2 size-4" /> Export register (CSV)
              </Button>
              <p className="mt-2 text-[0.6rem] text-muted-foreground">
                {register?.length ?? 0} records available to export.
              </p>
            </section>

            <section className="border border-border bg-card p-6">
              <Archive className="size-5 text-navy/50" />
              <h2 className="mt-3 font-display text-sm font-semibold text-deep-navy">
                Backup and recovery position
              </h2>
              <ul className="mt-2 space-y-2 text-[0.7rem] leading-6 text-muted-foreground">
                <li>
                  Records and file metadata are held in the managed Convex
                  deployment, which provides durable storage and point-in-time
                  recovery at provider level.
                </li>
                <li>
                  Files are stored in the platform's private object storage, not
                  inside database records.
                </li>
                <li>
                  The organisation should export this register periodically and
                  retain the export in a separate, access-controlled location.
                </li>
                <li>
                  A documented recovery test, offsite backup schedule and named
                  continuity owner still require management confirmation.
                </li>
              </ul>
            </section>

            <section className="border border-border bg-paper p-6 lg:col-span-2">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ink" />
                <div>
                  <p className="font-display text-xs font-semibold text-deep-navy">
                    Known limitations of this installation
                  </p>
                  <div className="mt-2 grid gap-x-8 gap-y-2 text-[0.68rem] leading-5 text-muted-foreground sm:grid-cols-2">
                    <p>No scheduled offsite backup job or recovery drill has been configured or verified.</p>
                    <p>Email notification delivery requires an email service to be configured.</p>
                    <p>PDF export uses the browser print layout rather than a server-side renderer; DOCX/XLSX generation is not enabled.</p>
                    <p>OCR indexing is not implemented; text comparison is available for stored textual versions.</p>
                    <p>Attached-file access is authorised at request time, but the resulting storage URL is not time-limited.</p>
                    <p>Reminders and expiry alerts are calculated on dashboard load; no background job dispatches them.</p>
                    <p>The knowledge assistant is retrieval-only and does not use a generative language model.</p>
                    <p>Retention dates are advisory; no automated disposal job runs and legal holds must be set manually.</p>
                    <p>Uploads are restricted by file type and size, but no malware scan is performed.</p>
                    <p>No application-level rate limiting is configured beyond the hosting provider's protections.</p>
                    <p>Engagement end dates are recorded for access review but do not revoke access automatically.</p>
                  </div>
                  <p className="mt-3 text-[0.64rem] text-muted-foreground">
                    These are stated rather than simulated. The platform does not
                    present unimplemented capability as operational.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="notices" className="mt-6">
          <AnnouncementComposer />
        </TabsContent>
      </Tabs>

      {selectedMember && (
        <MemberDialog member={selectedMember} onClose={() => setSelectedMember(null)} />
      )}
    </AppShell>
  );
}

function RequestActions({
  requestId,
}: {
  requestId: import("@/convex/_generated/dataModel").Id<"accessRequests">;
}) {
  const resolve = useMutation(api.admin.resolveAccessRequest);
  const [busy, setBusy] = useState(false);

  async function decide(decision: "approved" | "rejected") {
    setBusy(true);
    try {
      await resolve({ requestId, decision });
      toast.success(
        decision === "approved"
          ? "Access approved and the requester's role added to the record."
          : "Access request rejected.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Decision failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 gap-2">
      <Button
        size="sm"
        disabled={busy}
        className="rounded-none bg-deep-navy text-paper hover:bg-navy"
        onClick={() => void decide("approved")}
      >
        <CheckCircle2 className="mr-1.5 size-3.5" /> Approve
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        className="rounded-none border-border"
        onClick={() => void decide("rejected")}
      >
        <XCircle className="mr-1.5 size-3.5" /> Reject
      </Button>
    </div>
  );
}

function MemberDialog({
  member,
  onClose,
}: {
  member: MemberItem;
  onClose: () => void;
}) {
  const assignRole = useMutation(api.accounts.setRole);
  const setRevoked = useMutation(api.accounts.setAccessRevoked);
  const [role, setRole] = useState<AssignableRole>(member.role as AssignableRole);
  const [title, setTitle] = useState(member.title);
  const [department, setDepartment] = useState(member.department);
  const [engagementEnd, setEngagementEnd] = useState(member.engagementEnd ?? "");
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-lg gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Member administration</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
            {member.name}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">
            {member.email}
          </DialogDescription>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="space-y-2">
            <Label htmlFor="member-role" className="eyebrow text-navy/60">
              Role
            </Label>
            <select
              id="member-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AssignableRole)}
              className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <p className="text-[0.62rem] leading-5 text-muted-foreground">
              {ROLES.find((r) => r.value === role)?.description}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="member-title" className="eyebrow text-navy/60">
                Functional title
              </Label>
              <Input
                id="member-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="member-department" className="eyebrow text-navy/60">
                Department
              </Label>
              <Input
                id="member-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="rounded-none"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="member-end" className="eyebrow text-navy/60">
              Engagement end date
            </Label>
            <Input
              id="member-end"
              type="date"
              value={engagementEnd}
              onChange={(e) => setEngagementEnd(e.target.value)}
              className="rounded-none"
            />
            <p className="text-[0.62rem] leading-5 text-muted-foreground">
              Record the expected end of access. Review and revoke access when the
              engagement closes.
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Button
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.7rem] font-semibold text-paper hover:bg-navy"
              onClick={async () => {
                setBusy(true);
                try {
                  await assignRole({
                    userId: member._id,
                    role,
                    title,
                    department,
                    engagementEnd: engagementEnd || undefined,
                  });
                  toast.success("Member role and profile updated.");
                  onClose();
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Update failed.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              Save member settings
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              className="rounded-none border-destructive/40 text-destructive hover:bg-destructive/5"
              onClick={async () => {
                setBusy(true);
                try {
                  await setRevoked({
                    userId: member._id,
                    revoked: !member.accessRevoked,
                  });
                  toast.success(
                    member.accessRevoked
                      ? "Access restored."
                      : "Access revoked. The member can no longer read institutional records.",
                  );
                  onClose();
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Access update failed.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {member.accessRevoked ? "Restore access" : "Revoke access"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AnnouncementComposer() {
  const publish = useMutation(api.admin.publishAnnouncement);
  const announcements = useQuery(api.knowledge.announcements);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("Governance");
  const [busy, setBusy] = useState(false);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await publish({ title, body, category });
            toast.success("Announcement published to the institutional dashboard.");
            setTitle("");
            setBody("");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Publishing failed.");
          } finally {
            setBusy(false);
          }
        }}
        className="border border-border bg-card p-5"
      >
        <div className="flex items-center gap-2">
          <Users className="size-4 text-navy/60" />
          <h2 className="eyebrow text-navy/60">Publish an announcement</h2>
        </div>
        <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
          Announcements appear on the dashboard for all members. Do not include
          confidential content.
        </p>
        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="notice-title" className="eyebrow text-navy/60">
              Title
            </Label>
            <Input
              id="notice-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notice-category" className="eyebrow text-navy/60">
              Category
            </Label>
            <select
              id="notice-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
            >
              {["Governance", "Platform", "Projects", "Policies", "People"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notice-body" className="eyebrow text-navy/60">
              Notice
            </Label>
            <Textarea
              id="notice-body"
              required
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="rounded-none"
            />
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="w-full rounded-none bg-deep-navy font-display text-[0.7rem] font-semibold text-paper hover:bg-navy"
          >
            Publish announcement
          </Button>
        </div>
      </form>

      <section>
        <h2 className="eyebrow border-b border-border pb-2 text-navy/60">
          Current announcements
        </h2>
        <ul>
          {(announcements ?? []).map((a) => (
            <li key={a._id} className="border-b border-border py-3.5">
              <div className="flex items-center gap-2">
                <span className="font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-navy/60">
                  {a.category}
                </span>
                <span className="text-[0.58rem] text-muted-foreground">
                  {formatDate(a.publishedAt)}
                </span>
              </div>
              <p className="mt-1 font-display text-[0.74rem] font-semibold text-deep-navy">
                {a.title}
              </p>
              <p className="mt-1 text-[0.66rem] leading-5 text-muted-foreground">
                {a.body}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}


/** Brings the library up to the current edition: expanded documents, the information pack, templates, articles and systems. */
function LibraryUpdate() {
  const status = useQuery(api.librarySync.status);
  const apply = useMutation(api.librarySync.apply);
  const [busy, setBusy] = useState(false);
  if (!status) return null;
  const rows: [string, number][] = [
    ["Documents to expand", status.documents.length],
    ["Information pack documents to add", status.pack.length],
    ["Pack files to refresh", status.packFiles],
    ["Templates to structure", status.templates],
    ["Knowledge articles to update", status.articles],
    ["Systems register changes", status.systems],
  ];
  return (
    <section className="relative overflow-hidden border-t-[3px] border-green bg-navy p-5 text-paper">
      <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-14 -top-14 w-48 select-none opacity-70" />
      <p className="eyebrow relative text-green">Library update · edition {status.edition}</p>
      <p className="relative mt-1 font-display text-sm font-bold">
        {status.total ? `${status.total} changes ready` : "The library is up to date"}
      </p>
      <ul className="relative mt-3 space-y-1 text-[0.66rem] text-paper/75">
        {rows.map(([label, n]) => (
          <li key={label} className="flex justify-between gap-3"><span>{label}</span><b className="font-display text-paper">{n}</b></li>
        ))}
      </ul>
      <p className="relative mt-3 text-[0.62rem] leading-5 text-paper/60">
        Only text nobody has edited is replaced, each change is saved as a new version, and statuses are not changed.
      </p>
      {status.total > 0 && (
        <Button
          size="sm"
          disabled={busy}
          className="relative mt-4 w-full cursor-pointer rounded-none bg-green text-navy hover:bg-green/90"
          onClick={async () => {
            setBusy(true);
            try {
              const result = await apply({});
              toast.success(result.summary);
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "The update failed.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Updating…" : "Apply library update"}
        </Button>
      )}
    </section>
  );
}
