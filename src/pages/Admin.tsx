import { DepartmentsAdmin, DepartmentSelect } from "@/components/departments-admin";
import { PositionPicker } from "@/components/position-picker";
import { TwoStepSettings } from "@/components/security";
import { LibraryExport } from "@/components/library-export";
import { ActiveLinksPanel, BackupRestorePanel, ImportPeopleDialog, UsageReport } from "@/components/admin-extras";
import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { WebsiteSyncPanel } from "@/components/website-sync";
import { ConnectionsPanel } from "@/components/connections";
import { AppShell } from "@/components/app-shell";
import { LogoMark } from "@/components/brand";
import { EmptyState } from "@/components/institutional";
import { ContentManagement } from "@/components/content-management";
import { SentDocumentsPanel } from "@/components/sent-documents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DownloadsPanel } from "@/components/downloads-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Activity,
  Archive,
  CheckCircle2,
  Download,
  FileStack,
  HardDrive,
  KeyRound,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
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
import { cn } from "@/lib/utils";

type AssignableRole =
  | "admin"
  | "ceo"
  | "ops"
  | "lead"
  | "manager"
  | "finance"
  | "comms"
  | "partnerships"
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
  const logs = useQuery(api.admin.auditLogs, { limit: 200 });
  const retention = useQuery(api.knowledge.retentionRules);
  const articles = useQuery(api.knowledge.articles, {});
  const positions = useQuery(api.knowledge.positions);
  const register = useQuery(api.admin.exportRegister);
  const [selectedMember, setSelectedMember] = useState<MemberItem | null>(null);
  const [inviting, setInviting] = useState(false);
  const [auditTerm, setAuditTerm] = useState("");
  const [importing, setImporting] = useState(false);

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

  function exportMembers() {
    if (!members || members.length === 0) {
      toast.error("No members are available to export.");
      return;
    }
    downloadCsv(
      members.map((m) => ({
        name: m.name,
        email: m.email,
        role: m.role,
        title: m.title ?? "",
        department: m.department ?? "",
        status: m.accessRevoked ? "removed" : "active",
        engagementEnd: m.engagementEnd ?? "",
      })),
      `gathering-and-co-members-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    toast.success("Member list exported.");
  }

  const auditText = auditTerm.trim().toLowerCase();
  const filteredLogs = (logs ?? []).filter(
    (log) =>
      !auditText ||
      [log.actor, log.action, log.targetId ?? "", log.detail ?? "", activityLabel(log.action)]
        .join(" ")
        .toLowerCase()
        .includes(auditText),
  );

  function exportAudit() {
    if (filteredLogs.length === 0) {
      toast.error("No audit entries are available to export.");
      return;
    }
    downloadCsv(
      filteredLogs.map((log) => ({
        timestamp: new Date(log.createdAt).toISOString(),
        actor: log.actor,
        action: log.action,
        target: log.targetId ?? "",
        detail: log.detail ?? "",
      })),
      `gathering-and-co-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`,
    );
    toast.success("Audit trail exported.");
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

      <Tabs defaultValue={new URLSearchParams(window.location.search).get("tab") || "overview"} className="mt-8">
        <TabsList className="h-auto w-full justify-start gap-0 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
          {[
            ["overview", "Overview"],
            ["members", "Members & roles"],
            ["departments", "Departments"],
            ["access", "Access levels"],
            ["downloads", "Downloads"],
            ["requests", `Access requests${requests?.filter((r) => r.status === "pending").length ? ` (${requests.filter((r) => r.status === "pending").length})` : ""}`],
            ["sent", "Documents sent out"],
            ["audit", "Audit trail"],
            ["reports", "Reports"],
            ["links", "Shared links"],
            ["content", "Structure & knowledge"],
            ["retention", "Retention"],
            ["continuity", "Export & continuity"],
            ["notices", "Announcements"],
            ["website", "Website sync"],
            ["connections", "Connections"],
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

        <TabsContent value="downloads" className="mt-6">
          <DownloadsPanel />
        </TabsContent>

        <TabsContent value="connections" className="mt-6">
          <ConnectionsPanel />
        </TabsContent>

        <TabsContent value="sent" className="mt-6">
          <SentDocumentsPanel />
        </TabsContent>

        <TabsContent value="reports" className="mt-6">
          <UsageReport />
        </TabsContent>

        <TabsContent value="links" className="mt-6">
          <ActiveLinksPanel />
        </TabsContent>

        <TabsContent value="website" className="mt-6">
          <WebsiteSyncPanel />
        </TabsContent>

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
              <TwoStepSettings />
              <LibraryExport />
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
              <p className="mt-0.5 max-w-2xl text-[0.68rem] text-muted-foreground">
                Change anyone's role from the Role column; it takes effect
                straight away. Invite new people with their role already set, so
                they get the right access the first time they sign in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-muted-foreground">
                {members?.length ?? 0} members
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-none border-border text-[0.64rem]"
                onClick={exportMembers}
              >
                <Download className="mr-1.5 size-3.5" /> Export members
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-none border-border text-[0.64rem]"
                onClick={() => setImporting(true)}
              >
                <UserPlus className="mr-1.5 size-3.5" /> Import people
              </Button>
              <Button
                className="h-9 cursor-pointer rounded-none bg-navy px-4 font-display text-[0.7rem] font-semibold text-paper hover:bg-deep-navy"
                onClick={() => setInviting(true)}
              >
                <UserPlus className="mr-2 size-4" /> Invite member
              </Button>
            </div>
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
                      <RoleSelect member={member} isSelf={member._id === user?._id} />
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
                          Removed from the Hub
                        </span>
                      ) : member.external && !member.externalAllowed && !member.owner ? (
                        <span className="font-display text-[0.6rem] uppercase tracking-[0.06em] text-destructive" title="Not a company address. Allow it in the member's settings, or ask them to use their company email.">
                          Blocked: personal email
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

          <Invitations onInvite={() => setInviting(true)} />
        </TabsContent>

        <TabsContent value="departments" className="mt-6">
          <DepartmentsAdmin />
        </TabsContent>

        <TabsContent value="access" className="mt-6">
          <AccessLevels />
          <AccessReview />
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
              <Activity className="size-3" /> {filteredLogs.length}
              {auditTerm.trim() ? ` of ${logs?.length ?? 0}` : ""} entries
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={auditTerm}
                onChange={(e) => setAuditTerm(e.target.value)}
                placeholder="Filter by person, action, target or detail"
                aria-label="Filter the audit trail"
                className="h-9 rounded-none pl-8 text-[0.72rem]"
              />
            </div>
            <Button
              variant="outline"
              className="rounded-none border-border text-[0.68rem]"
              onClick={exportAudit}
            >
              <Download className="mr-2 size-3.5" /> Export CSV
            </Button>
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
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[0.68rem] text-muted-foreground">
                      No audit entries match that filter.
                    </td>
                  </tr>
                )}
                {filteredLogs.map((log) => (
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
          <div className="mb-6">
            <BackupRestorePanel />
          </div>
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
                    <p>Backup export and restore run on request from Export &amp; continuity; no scheduled offsite copy or recovery drill runs by itself.</p>
                    <p>Email notification delivery requires an email service to be configured.</p>
                    <p>PDF export uses the browser print layout rather than a server-side renderer; DOCX/XLSX generation is not enabled.</p>
                    <p>OCR indexing is not implemented; text comparison is available for stored textual versions.</p>
                    <p>Attached-file access is authorised at request time, but the resulting storage URL is not time-limited.</p>
                    <p>Review, expiry and contract alerts run once a day at 06:00 East Africa Time and appear as Hub notices and device alerts.</p>
                    <p>The knowledge assistant writes answers with Gemini, but only from records the signed-in member may read. It does not browse the open web.</p>
                    <p>Retention rules archive expired records automatically each day; legal holds must be set manually.</p>
                    <p>Uploads are restricted by file type and size, but no malware scan is performed.</p>
                    <p>No application-level rate limiting is configured beyond the hosting provider's protections.</p>
                    <p>Engagement end dates appear in the access review but do not revoke access automatically; an administrator removes access in one click.</p>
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
      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      {importing && <ImportPeopleDialog onClose={() => setImporting(false)} />}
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
  const setExternal = useMutation(api.accounts.setExternalAllowed);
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
              {ROLES.filter((r) => !LEGACY_ROLES.includes(r.value) || r.value === member.role).map((r) => (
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
                Position
              </Label>
              <PositionPicker
                id="member-title"
                value={title}
                onChange={(picked) => {
                  setTitle(picked.title);
                  if (picked.role) setRole(picked.role as AssignableRole);
                  if (picked.department) setDepartment(picked.department);
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="member-department" className="eyebrow text-navy/60">
                Department
              </Label>
              <DepartmentSelect id="member-department" value={department} onChange={setDepartment} />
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

          {member.external && !member.owner && (
            <label className="flex cursor-pointer items-start gap-2 border border-border bg-paper/60 p-3 text-[0.68rem] leading-5 text-navy">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[#1F3954]"
                checked={member.externalAllowed}
                disabled={busy}
                onChange={async (e) => {
                  setBusy(true);
                  try {
                    await setExternal({ userId: member._id, allowed: e.target.checked });
                    toast.success(e.target.checked ? "This address may now use the Hub." : "This address can no longer use the Hub. They have been signed out.");
                    onClose();
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Update failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
              <span><b>Allow this non-company address.</b> The Hub only accepts @thegatheringandco.online addresses. Tick this only for someone you have approved to use another email.</span>
            </label>
          )}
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
                      : "Removed from the Hub and signed out of every device.",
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
              {member.accessRevoked ? "Restore access" : member.owner ? "Owner account (cannot be removed)" : "Remove from the Hub and sign out now"}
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
    ["New library documents to add", status.additions.length],
    ["Library files to refresh", status.additionFiles],
    ["Live registers to start", status.registers],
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

const LEGACY_ROLES: string[] = ["user", "member"];
const CURRENT_ROLES = ROLES.filter((r) => !LEGACY_ROLES.includes(r.value));

/** Inline role picker in the members table. Saves as soon as a role is chosen. */
function RoleSelect({ member, isSelf }: { member: MemberItem; isSelf: boolean }) {
  const assignRole = useMutation(api.accounts.setRole);
  const [busy, setBusy] = useState(false);
  const options = ROLES.filter((r) => !LEGACY_ROLES.includes(r.value) || r.value === member.role);
  return (
    <select
      aria-label={`Role for ${member.name}`}
      value={member.role}
      disabled={busy || member.accessRevoked}
      title={isSelf ? "You can change your own role, but the Hub always keeps at least one Super Administrator." : undefined}
      onChange={async (e) => {
        const next = e.target.value as AssignableRole;
        const label = ROLES.find((r) => r.value === next)?.label ?? next;
        if (next === "admin" && !window.confirm(`Make ${member.name} a Super Administrator? They will have full control of the Hub, including everyone's roles.`)) {
          e.target.value = member.role;
          return;
        }
        setBusy(true);
        try {
          await assignRole({ userId: member._id, role: next });
          toast.success(`${member.name} is now ${label}.`);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not change the role.");
        } finally {
          setBusy(false);
        }
      }}
      className="h-8 w-full max-w-[15rem] cursor-pointer rounded-none border border-border bg-card px-2 font-display text-[0.68rem] font-medium text-navy disabled:cursor-default disabled:opacity-60"
    >
      {options.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

/** Open and recent invitations, with resend and cancel. */
function Invitations({ onInvite }: { onInvite: () => void }) {
  const rows = useQuery(api.invitations.list);
  const resend = useMutation(api.invitations.resend);
  const cancel = useMutation(api.invitations.cancel);
  const pending = (rows ?? []).filter((r) => r.status === "pending");
  const recent = (rows ?? []).filter((r) => r.status === "accepted").slice(0, 5);

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-deep-navy">Invitations</h3>
          <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
            People you've invited who haven't signed in yet. They get their role as soon as they sign in with the invited email address.
          </p>
        </div>
        <Button variant="outline" className="h-8 cursor-pointer rounded-none border-navy text-[0.66rem] font-semibold text-navy hover:bg-navy hover:text-paper" onClick={onInvite}>
          <UserPlus className="mr-1.5 size-3.5" /> Invite someone
        </Button>
      </div>
      {rows === undefined ? null : pending.length === 0 && recent.length === 0 ? (
        <p className="mt-3 border border-dashed border-border px-4 py-5 text-[0.7rem] text-muted-foreground">
          No invitations yet.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {[...pending, ...recent].map((row) => (
            <li key={row._id} className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.74rem] font-medium text-deep-navy">
                  {row.name || row.email}
                </p>
                <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                  {row.name ? `${row.email} · ` : ""}
                  {roleLabel(row.role)}
                  {row.title ? ` · ${row.title}` : ""} · invited by {row.invitedBy}, {formatDateTime(row.invitedAt)}
                </p>
                {row.status === "pending" && row.emailError && (
                  <p className="mt-0.5 text-[0.62rem] text-destructive">Email not sent: {row.emailError}</p>
                )}
              </div>
              {row.status === "accepted" ? (
                <span className="inline-flex items-center gap-1 font-display text-[0.6rem] uppercase tracking-[0.06em] text-[#1A8F52]">
                  <CheckCircle2 className="size-3" /> Joined
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="font-display text-[0.6rem] uppercase tracking-[0.06em] text-navy/60">
                    {row.emailedAt ? "Email sent" : row.emailError ? "Not emailed" : "Sending…"}
                  </span>
                  <Button size="sm" variant="outline" className="h-8 cursor-pointer rounded-none border-border text-[0.64rem]"
                    onClick={async () => {
                      try { await resend({ id: row._id }); toast.success(`Invitation sent again to ${row.email}.`); }
                      catch (e) { toast.error(e instanceof Error ? e.message : "Could not resend."); }
                    }}>
                    Resend email
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 cursor-pointer rounded-none border-destructive/40 text-[0.64rem] text-destructive hover:bg-destructive/5"
                    onClick={async () => {
                      try { await cancel({ id: row._id }); toast.success("Invitation cancelled."); }
                      catch (e) { toast.error(e instanceof Error ? e.message : "Could not cancel."); }
                    }}>
                    Cancel
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const invite = useMutation(api.invitations.invite);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AssignableRole>("collaborator");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [engagementEnd, setEngagementEnd] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [allowExternal, setAllowExternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const external = /@/.test(email) && !email.trim().toLowerCase().endsWith("@thegatheringandco.online");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-lg gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Member administration</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Invite a member</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">
            They get this role the first time they sign in with this email address.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await invite({
                email,
                name: name || undefined,
                role,
                title: title || undefined,
                department: department || undefined,
                engagementEnd: engagementEnd || undefined,
                sendEmail,
                allowExternal: external ? allowExternal : undefined,
              });
              toast.success(sendEmail ? `Invitation emailed to ${email}.` : `Invitation saved for ${email}.`);
              onClose();
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not send the invitation.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="invite-email" className="eyebrow text-navy/60">Email address</Label>
              <Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-none" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-name" className="eyebrow text-navy/60">Full name</Label>
              <Input id="invite-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-position" className="eyebrow text-navy/60">Position</Label>
            <PositionPicker
              id="invite-position"
              value={title}
              onChange={(picked) => {
                setTitle(picked.title);
                if (picked.role) setRole(picked.role as AssignableRole);
                if (picked.department) setDepartment(picked.department);
              }}
            />
            <p className="text-[0.62rem] leading-5 text-muted-foreground">
              Choosing a position fills in the title and suggests the role and department. You can still change them.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role" className="eyebrow text-navy/60">Role (what they can see and do)</Label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AssignableRole)}
              className="h-9 w-full cursor-pointer rounded-none border border-border bg-card px-2 text-sm"
            >
              {CURRENT_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <p className="text-[0.62rem] leading-5 text-muted-foreground">
              {ROLES.find((r) => r.value === role)?.description}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-department" className="eyebrow text-navy/60">Department</Label>
            <DepartmentSelect id="invite-department" value={department} onChange={setDepartment} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-end" className="eyebrow text-navy/60">Engagement end date (optional)</Label>
            <Input id="invite-end" type="date" value={engagementEnd} onChange={(e) => setEngagementEnd(e.target.value)} className="rounded-none" />
          </div>
          {external && (
            <label className="flex cursor-pointer items-start gap-2 border border-amber-300 bg-amber-50 p-3 text-[0.68rem] leading-5 text-navy">
              <input type="checkbox" checked={allowExternal} onChange={(e) => setAllowExternal(e.target.checked)} className="mt-0.5 size-4 accent-[#1F3954]" />
              <span><b>Allow this non-company address.</b> The Hub only accepts @thegatheringandco.online addresses. Tick this only if you approve this person using another email.</span>
            </label>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-[0.72rem] text-navy">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="size-4 accent-[#1F3954]" />
            Email them an invitation with a sign-in button
          </label>
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.7rem] font-semibold text-paper hover:bg-deep-navy">
              {sendEmail ? "Send invitation" : "Save invitation"}
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const LEVEL_INFO: Record<string, { label: string; note: string }> = {
  internal: { label: "Internal", note: "Policies, templates, guidance" },
  confidential: { label: "Confidential", note: "Budgets, proposals, contracts" },
  restricted: { label: "Restricted", note: "Personal data, safeguarding, accounts" },
};

/** The access matrix: who may read, edit and delete documents at each level. */
function AccessLevels() {
  const data = useQuery(api.accessLevels.matrix);
  const setCell = useMutation(api.accessLevels.setCell);
  const reset = useMutation(api.accessLevels.resetDefaults);
  const [saving, setSaving] = useState<string | null>(null);

  if (data === undefined) return <p className="text-[0.72rem] text-muted-foreground">Loading…</p>;
  if (data === null) return null;

  async function toggle(role: string, level: string, action: "read" | "edit" | "delete") {
    if (!data) return;
    const cell = data.policy[role][level as "internal"];
    const next = { ...cell, [action]: !cell[action] };
    if (action === "read" && !next.read) { next.edit = false; next.delete = false; }
    if ((action === "edit" || action === "delete") && next[action]) next.read = true;
    const key = `${role}:${level}`;
    setSaving(key);
    try {
      await setCell({ role, classification: level, ...next });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-deep-navy">Access levels</h2>
          <p className="mt-0.5 max-w-3xl text-[0.68rem] leading-5 text-muted-foreground">
            Choose what each role can do with documents at each classification level. Changes apply
            straight away, everywhere: the library, search, the assistant, downloads and signatures.
            The Super Administrator always has full access. Editing or deleting needs read access, so
            those boxes switch read on for you.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {data.lastChange && (
            <span className="text-[0.62rem] text-muted-foreground">
              Last changed by {data.lastChange.by}, {formatDateTime(data.lastChange.at)}
            </span>
          )}
          <Button
            variant="outline"
            disabled={!data.customised}
            className="h-8 cursor-pointer rounded-none border-border text-[0.64rem]"
            onClick={async () => {
              if (!window.confirm("Reset every role to the default access levels?")) return;
              try { await reset({}); toast.success("Access levels reset to the defaults."); }
              catch (e) { toast.error(e instanceof Error ? e.message : "Could not reset."); }
            }}
          >
            Reset to defaults
          </Button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto border border-border bg-card">
        <table className="w-full min-w-[860px] text-left">
          <thead>
            <tr className="bg-navy text-paper">
              <th rowSpan={2} className="px-3 py-2 font-display text-[0.64rem] font-semibold">Role</th>
              {data.levels.map((level) => (
                <th key={level} colSpan={3} className="border-l border-paper/20 px-3 pt-2 text-center font-display text-[0.66rem] font-semibold">
                  {LEVEL_INFO[level].label}
                  <span className="block text-[0.56rem] font-normal text-paper/70">{LEVEL_INFO[level].note}</span>
                </th>
              ))}
            </tr>
            <tr className="bg-navy text-paper">
              {data.levels.map((level) =>
                (["read", "edit", "delete"] as const).map((action, i) => (
                  <th key={`${level}-${action}`} className={cn("px-2 pb-2 pt-1 text-center text-[0.58rem] font-semibold uppercase tracking-[0.06em] text-paper/80", i === 0 && "border-l border-paper/20")}>
                    {action === "read" ? "Read" : action === "edit" ? "Edit" : "Delete"}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr className="bg-paper/60">
              <td className="px-3 py-2.5 font-display text-[0.7rem] font-semibold text-deep-navy">Super Administrator</td>
              {data.levels.map((level) =>
                (["read", "edit", "delete"] as const).map((action, i) => (
                  <td key={`admin-${level}-${action}`} className={cn("px-2 py-2.5 text-center", i === 0 && "border-l border-border")}>
                    <CheckCircle2 className="mx-auto size-4 text-[#1A8F52]" aria-label="Always" />
                  </td>
                )),
              )}
            </tr>
            {data.roles.map((role) => (
              <tr key={role}>
                <td className="px-3 py-2.5">
                  <p className="font-display text-[0.7rem] font-semibold text-deep-navy">{roleLabel(role)}</p>
                </td>
                {data.levels.map((level) =>
                  (["read", "edit", "delete"] as const).map((action, i) => {
                    const cell = data.policy[role][level];
                    const on = cell[action];
                    const isDefault = data.defaults[role][level][action] === on;
                    return (
                      <td key={`${role}-${level}-${action}`} className={cn("px-2 py-2 text-center", i === 0 && "border-l border-border")}>
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={saving === `${role}:${level}`}
                          onChange={() => void toggle(role, level, action)}
                          aria-label={`${roleLabel(role)}: ${action} ${level} documents`}
                          title={isDefault ? "Default" : "Changed from the default"}
                          className={cn("size-4 cursor-pointer", action === "delete" ? "accent-[#B42318]" : "accent-[#1F3954]", !isDefault && "outline outline-2 outline-offset-2 outline-[#33CC7A]")}
                        />
                      </td>
                    );
                  }),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {[
          ["Per-document sharing", "On any document, an administrator can still share it with named roles only (Access panel on the document page). That overrides this table for that document."],
          ["Functional areas", "Finance, Communications and Partnerships leads always read and edit their own area's records, including restricted ones."],
          ["Volunteers", "Volunteers only ever see onboarding, policies, templates and the Knowledge Base, whatever the table says."],
        ].map(([title, body]) => (
          <div key={title} className="border border-border bg-card p-4">
            <p className="font-display text-[0.7rem] font-semibold text-navy">{title}</p>
            <p className="mt-1 text-[0.64rem] leading-5 text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[0.62rem] text-muted-foreground">A green ring marks a box you've changed from the default. Records under legal hold can't be deleted by anyone.</p>
    </div>
  );
}

/** Periodic access review: who needs checking, and when the list was last reviewed. */
function AccessReview() {
  const data = useQuery(api.admin.accessReview);
  const mark = useMutation(api.admin.markAccessReviewDone);
  const removeAccess = useMutation(api.admin.removeMemberAccess);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  if (!data) return null;
  const due = !data.lastReview || Date.now() - data.lastReview.at > 90 * 86_400_000;
  const groups: [string, { id?: string; name: string; email: string; note: string }[], string][] = [
    [
      "Engagement end date has passed",
      data.ended.map((m) => ({ id: m._id as string, name: m.name, email: m.email, note: `Ended ${m.engagementEnd} · ${roleLabel(m.role)}` })),
      "Keep access only if the engagement was extended. Otherwise remove access here in one click.",
    ],
    [
      "Non-company address allowed",
      data.external.map((m) => ({ name: m.name, email: m.email, note: roleLabel(m.role) })),
      "Confirm each outside address is still approved to use the Hub.",
    ],
    [
      "Super Administrators",
      data.admins.map((m) => ({ name: m.name, email: m.email, note: m.revoked ? "Access removed" : "Full control of the Hub" })),
      "Keep the number of Super Administrators as small as possible.",
    ],
  ];
  return (
    <section className="mt-8 border-t border-border pt-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-deep-navy">Access review</h2>
          <p className="mt-0.5 max-w-3xl text-[0.68rem] leading-5 text-muted-foreground">
            Check who still needs access. {data.activeCount} active members, {data.revokedCount} with access removed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={cn(
              "font-display text-[0.62rem] uppercase tracking-[0.08em]",
              due ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {data.lastReview
              ? `Last reviewed by ${data.lastReview.by}, ${formatDateTime(data.lastReview.at)}`
              : "Not reviewed yet"}
            {due ? " · review due" : ""}
          </span>
          <Button
            size="sm"
            disabled={busy}
            className="rounded-none bg-deep-navy text-paper hover:bg-navy"
            onClick={async () => {
              setBusy(true);
              try {
                await mark({});
                toast.success("Access review recorded in the audit trail.");
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Could not record the review.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Mark review done
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {groups.map(([title, rows, note]) => (
          <div key={title} className="border border-border bg-card p-4">
            <p className="font-display text-[0.7rem] font-semibold text-deep-navy">
              {title} <span className="ml-1 font-mono text-[0.62rem] text-muted-foreground">{rows.length}</span>
            </p>
            <p className="mt-1 text-[0.62rem] leading-5 text-muted-foreground">{note}</p>
            {rows.length === 0 ? (
              <p className="mt-3 text-[0.66rem] text-muted-foreground">Nothing to check.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {rows.map((m) => (
                  <li key={m.email || m.name} className="border-t border-border pt-2 text-[0.66rem]">
                    <p className="font-medium text-navy">{m.name}</p>
                    <p className="truncate text-[0.6rem] text-muted-foreground">{m.email}</p>
                    <p className="mt-0.5 text-[0.6rem] text-muted-foreground">{m.note}</p>
                    {m.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={removing === m.id}
                        className="mt-2 h-7 rounded-none border-destructive/40 px-2 text-[0.6rem] text-destructive"
                        onClick={async () => {
                          setRemoving(m.id!);
                          try {
                            const res = await removeAccess({ userId: m.id as never, reason: "Engagement ended" });
                            toast.success(`Access removed: ${res.sessions} sessions ended, ${res.revokedLinks} links cancelled, ${res.grants} portal shares removed.`);
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Could not remove access.");
                          } finally {
                            setRemoving(null);
                          }
                        }}
                      >
                        Remove access
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Writes rows to a CSV file in the browser. */
function downloadCsv(rows: Record<string, unknown>[], filename: string) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
