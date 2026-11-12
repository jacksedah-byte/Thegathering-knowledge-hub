import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  DemoBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  FileText,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatDate } from "@/lib/taxonomy";
import type { EngagementItem } from "@/lib/types";

const STATUS_OPTIONS = [
  "Draft — not confirmed",
  "Pending confirmation",
  "Active",
  "Completed",
  "Ended",
  "Withdrawn",
];

export default function PeoplePage() {
  const data = useQuery(api.people.list);
  const documents = useQuery(api.documents.list, {
    category: "people",
    limit: 50,
  });
  const updateStatus = useMutation(api.people.updateStatus);

  if (data && !data.canView) {
    return (
      <AppShell>
        <PageHeader
          eyebrow="Collection 4.7 · Human resources, collaborators & volunteers"
          title="People and engagement records"
          description="Engagement records contain personal and contractual information."
        />
        <div className="mx-auto mt-12 max-w-lg border border-border bg-card px-8 py-12 text-center">
          <Lock className="mx-auto size-6 text-navy/40" />
          <h2 className="mt-4 font-display text-lg font-semibold text-deep-navy">
            Restricted collection
          </h2>
          <p className="mt-2 text-[0.78rem] leading-6 text-muted-foreground">
            Access is limited to executive, operations and functional leads.
            Volunteers and collaborators see only the documents assigned to their
            engagement, never the full register.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-none">
            <Link to="/documents?category=people">View your authorised documents</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const items = data?.items ?? [];
  const demoCount = items.filter((i) => i.demo).length;
  const active = items.filter((i) => i.status === "Active").length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Collection 4.7 · Human resources, collaborators & volunteers"
        title="People and engagement"
        description="Engagement categories are distinct: leadership, personnel, project collaborators, consultants, freelancers, volunteers, event personnel and external advisors. This register does not classify everyone as an employee."
        actions={<CreateEngagementDialog />}
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          ["Engagement records", items.length, "Across all categories"],
          ["Active engagements", active, "Current written arrangements"],
          ["Demonstration records", demoCount, "Sample data to replace"],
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

      <div className="mt-9">
        <SectionLabel>Engagement register</SectionLabel>
        {!data ? (
          <div className="mt-4 h-40 animate-pulse border border-border bg-muted/30" />
        ) : items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No engagements recorded"
              description="Record a written engagement before work begins. A volunteer assignment is event-specific and separate from collaborator or personnel engagement."
              icon={<Users className="size-5" />}
              action={<CreateEngagementDialog />}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto border-y border-border">
            <table className="w-full min-w-[1000px] text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {[
                    "Person",
                    "Engagement",
                    "Project & role",
                    "Dates",
                    "Agreement",
                    "Access",
                    "Status",
                  ].map((h) => (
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
                {items.map((item: EngagementItem) => (
                  <tr key={item._id} className="border-b border-border align-top">
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-[0.72rem] font-medium text-deep-navy">
                          {item.personName}
                        </p>
                        {item.demo && <DemoBadge />}
                      </div>
                      <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                        Reports to {item.reportingTo}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="text-[0.66rem] text-navy">{item.category}</p>
                      <p className="mt-0.5 max-w-[200px] text-[0.62rem] leading-5 text-muted-foreground">
                        {item.scope}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="text-[0.66rem] text-navy">{item.projectName || "—"}</p>
                      <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                        {item.role}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-[0.62rem] text-muted-foreground">
                      {formatDate(item.startDate)} — {formatDate(item.endDate)}
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="max-w-[180px] text-[0.62rem] leading-5 text-navy">
                        {item.agreementStatus}
                      </p>
                      <p className="mt-0.5 text-[0.58rem] text-muted-foreground">
                        {item.policyAcks.length} policy ack
                        {item.policyAcks.length === 1 ? "" : "s"} on record
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-[0.62rem] text-muted-foreground">
                      {item.accessLevel}
                    </td>
                    <td className="px-3 py-3.5">
                      <select
                        value={item.status}
                        onChange={async (e) => {
                          try {
                            await updateStatus({
                              engagementId: item._id,
                              status: e.target.value,
                            });
                            toast.success("Engagement status updated.");
                          } catch (error) {
                            toast.error(
                              error instanceof Error
                                ? error.message
                                : "Status update failed.",
                            );
                          }
                        }}
                        className="h-8 max-w-[170px] border border-border bg-card px-1.5 font-display text-[0.62rem] text-navy"
                        aria-label={`Status for ${item.personName}`}
                      >
                        {Array.from(
                          new Set([item.status, ...STATUS_OPTIONS]),
                        ).map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 text-[0.64rem] leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          Personal engagement data is restricted. Store only what is necessary,
          revoke access when the engagement ends, and retain records according to
          the personnel retention schedule.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <SectionLabel
            action={
              <Link
                to="/documents?category=people"
                className="font-display text-[0.64rem] text-navy underline underline-offset-2"
              >
                All people documents
              </Link>
            }
          >
            Engagement documentation
          </SectionLabel>
          <div className="mt-4 border-t border-border">
            {(documents ?? []).map((doc) => (
              <Link
                key={doc._id}
                to={`/documents/${doc._id}`}
                className="group flex items-center gap-3 border-b border-border py-3.5"
              >
                <FileText className="size-4 shrink-0 text-navy/40" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[0.74rem] font-medium text-deep-navy">
                    {doc.title}
                  </p>
                  <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                    {doc.ref} · v{doc.version} · {doc.owner}
                  </p>
                </div>
                <ArrowRight className="size-3.5 text-border group-hover:text-navy" />
              </Link>
            ))}
            {documents && documents.length === 0 && (
              <p className="py-5 text-[0.7rem] text-muted-foreground">
                No people documents within your access.
              </p>
            )}
          </div>
        </section>

        <section className="border border-border bg-card p-5">
          <h2 className="eyebrow text-navy/60">Access follows engagement</h2>
          <ul className="mt-3 space-y-2.5 text-[0.7rem] leading-5 text-muted-foreground">
            <li>A volunteer receives event-specific operational access only.</li>
            <li>A collaborator receives access to documents required by their scope.</li>
            <li>Financial, personnel and restricted records are never granted by default.</li>
            <li>External partners do not receive internal repository access.</li>
            <li>Every engagement should record an end date and access review point.</li>
          </ul>
          <Link
            to="/documents?q=Collaborator%20Engagement%20SOP"
            className="mt-4 inline-flex items-center gap-1 font-display text-[0.66rem] font-medium text-navy hover:text-green"
          >
            Open the collaborator engagement SOP <ArrowRight className="size-3" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
}

function CreateEngagementDialog() {
  const create = useMutation(api.people.create);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    personName: "",
    category: "Project-based collaborator",
    projectName: "",
    role: "",
    reportingTo: "",
    startDate: "",
    endDate: "",
    scope: "",
    agreementStatus: "Engagement letter draft",
    accessLevel: "Project documents only",
    status: "Draft — not confirmed",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
          <Plus className="mr-2 size-3.5" /> Record an engagement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">People &amp; engagement</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
            Record an engagement
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Recording an engagement does not create a signed agreement. Confirm
            the written engagement before work begins.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await create(form);
              toast.success("Engagement record created.");
              setOpen(false);
              setForm((prev) => ({
                ...prev,
                personName: "",
                role: "",
                scope: "",
              }));
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "The record could not be saved.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="engagement-name" className="eyebrow text-navy/60">
                Name
              </Label>
              <Input
                id="engagement-name"
                required
                value={form.personName}
                onChange={(e) => setForm({ ...form, personName: e.target.value })}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-category" className="eyebrow text-navy/60">
                Engagement category
              </Label>
              <select
                id="engagement-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {[
                  "Internal personnel",
                  "Project-based collaborator",
                  "Consultant",
                  "Freelancer",
                  "Volunteer",
                  "Event personnel",
                  "Temp project team",
                  "External advisor",
                  "Supplier",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-project" className="eyebrow text-navy/60">
                Project or event
              </Label>
              <Input
                id="engagement-project"
                value={form.projectName}
                onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-role" className="eyebrow text-navy/60">
                Assigned role
              </Label>
              <Input
                id="engagement-role"
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-reporting" className="eyebrow text-navy/60">
                Reporting person
              </Label>
              <Input
                id="engagement-reporting"
                required
                value={form.reportingTo}
                onChange={(e) => setForm({ ...form, reportingTo: e.target.value })}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-access" className="eyebrow text-navy/60">
                Access level
              </Label>
              <select
                id="engagement-access"
                value={form.accessLevel}
                onChange={(e) => setForm({ ...form, accessLevel: e.target.value })}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {[
                  "No repository access",
                  "Event documents only",
                  "Project documents",
                  "Function documents",
                  "Administrative access",
                ].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-start" className="eyebrow text-navy/60">
                Start date
              </Label>
              <Input
                id="engagement-start"
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="engagement-end" className="eyebrow text-navy/60">
                End date
              </Label>
              <Input
                id="engagement-end"
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="rounded-none"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="engagement-scope" className="eyebrow text-navy/60">
              Scope of work
            </Label>
            <Textarea
              id="engagement-scope"
              required
              rows={3}
              value={form.scope}
              onChange={(e) => setForm({ ...form, scope: e.target.value })}
              className="rounded-none"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="engagement-agreement" className="eyebrow text-navy/60">
              Agreement status
            </Label>
            <select
              id="engagement-agreement"
              value={form.agreementStatus}
              onChange={(e) => setForm({ ...form, agreementStatus: e.target.value })}
              className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
            >
              {[
                "Engagement letter draft",
                "Awaiting signature",
                "Signed copy on file",
                "Volunteer briefing issued",
                "Briefing not yet acknowledged",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" className="rounded-none" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Save engagement record"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
