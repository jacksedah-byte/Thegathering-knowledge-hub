import { LiveRegister } from "@/components/live-register";
import { REGISTERS, registerDef } from "@/lib/registers";
import { useEffect, useState } from "react";
import { Link , useSearchParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/components/app-shell";
import {
  DemoBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { Copyright, Landmark, Palette, Plus } from "lucide-react";
import { formatDate } from "@/lib/taxonomy";

type RegisterKind = "funding" | "ip" | "brand" | "finance";

const FUNDING_STATUSES = [
  "Prospect",
  "Assessing",
  "Preparing",
  "Submitted",
  "In discussion",
  "Awarded",
  "Unsuccessful",
  "Not pursued",
];

const IP_PUBLICATION = [
  "Internal",
  "Internal draft",
  "Restricted",
  "Approved reference",
  "Published",
];

const BRAND_STATUSES = [
  "Approved reference",
  "Working file",
  "Superseded",
  "Deprecated",
];

const FINANCE_APPROVAL = [
  "Draft — not approved",
  "Awaiting approval",
  "Approved",
  "Rejected",
  "Unapproved sample",
  "Not submitted",
];

const FINANCE_PAYMENT = [
  "Not applicable",
  "Not paid",
  "Part paid",
  "Paid",
  "Not reimbursed",
  "Reimbursed",
];

const FINANCE_ROLES = ["admin", "ceo", "ops", "lead", "manager", "finance"];
const FUNDING_ROLES = ["admin", "ceo", "ops", "lead"];
const IP_ROLES = ["admin", "ceo", "ops", "lead", "manager"];

export default function RegistersPage() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const funding = useQuery(api.registers.funding);
  const ip = useQuery(api.registers.ip);
  const brand = useQuery(api.registers.brand);
  const finance = useQuery(api.registers.finance);
  const compliance = useQuery(api.registers.compliance);

  const canSeeFunding = FUNDING_ROLES.includes(role);
  const canSeeIp = IP_ROLES.includes(role);
  const canSeeFinance = FINANCE_ROLES.includes(role);
  const canSeeCompliance = ["admin", "ceo"].includes(role);
  const live = useQuery(api.liveRegisters.available);
  const [params, setParams] = useSearchParams();
  const [tab, setTabState] = useState(params.get("tab") ?? "funding");
  const setTab = (t: string) => { setTabState(t); setParams((p) => { p.set("tab", t); return p; }, { replace: true }); };
  const isLive = Boolean(live?.some((r) => r.key === tab));

  useEffect(() => {
    if (isLive || REGISTERS.some((r) => r.key === tab)) return;
    if (tab === "funding" && !canSeeFunding) {
      setTab(canSeeIp ? "ip" : "brand");
    }
    if (tab === "ip" && !canSeeIp) {
      setTab(canSeeFunding ? "funding" : "brand");
    }
  }, [tab, canSeeFunding, canSeeIp, isLive]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AppShell>
      <PageHeader
        eyebrow="Modules 4.4, 4.6, 4.8, 4.9 and 12 · Institutional registers"
        title="Registers, compliance and retention"
        description="Structured registers for funding, intellectual property, brand assets and financial documentation, with acknowledgement compliance and records due for review. Demonstration entries are labelled and no unconfirmed value is presented as fact."
      />

      <div className="mt-8 border-l-2 border-green bg-card px-4 py-3 text-[0.7rem] leading-6 text-muted-foreground">
        <span className="font-display font-semibold text-navy">
          Record integrity.
        </span>{" "}
        Ownership, funding amounts, permissions and financial values are only
        shown where recorded. Items marked{" "}
        <span className="font-display font-semibold text-navy">
          DEMONSTRATION DATA
        </span>{" "}
        exist to demonstrate the register and must be replaced with approved
        records. Register entries do not create legal obligations, approvals or
        executed agreements.
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="mt-8"
      >
        {live && live.length > 0 && (
          <div className="mb-3">
            <p className="eyebrow mb-2 text-green-dark">Live registers</p>
            <TabsList className="h-auto flex-wrap justify-start gap-1 border-b border-border bg-transparent p-0">
              {live.map((r) => (
                <TabsTrigger key={r.key} value={r.key} className="rounded-none px-3 py-2 font-display text-[0.7rem]">
                  {registerDef(r.key)?.short} <span className="ml-1.5 bg-sand px-1.5 text-[0.58rem] text-navy">{r.count}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        )}
        {live?.map((r) => (
          <TabsContent key={r.key} value={r.key} className="mt-4">
            <LiveRegister registerKey={r.key} />
          </TabsContent>
        ))}
        <p className="eyebrow mb-2 mt-6 text-green-dark">Institutional registers</p>
        <TabsList className="h-auto flex-wrap justify-start gap-1 border-b border-border bg-transparent p-0">
          {canSeeFunding && (
            <TabsTrigger value="funding" className="rounded-none px-3 py-2 font-display text-[0.7rem]">
              Funding & partnerships
            </TabsTrigger>
          )}
          {canSeeIp && (
            <TabsTrigger value="ip" className="rounded-none px-3 py-2 font-display text-[0.7rem]">
              Intellectual property
            </TabsTrigger>
          )}
          <TabsTrigger value="brand" className="rounded-none px-3 py-2 font-display text-[0.7rem]">
            Brand assets
          </TabsTrigger>
          {canSeeFinance && (
            <TabsTrigger value="finance" className="rounded-none px-3 py-2 font-display text-[0.7rem]">
              Finance records
            </TabsTrigger>
          )}
          {canSeeCompliance && (
            <TabsTrigger value="compliance" className="rounded-none px-3 py-2 font-display text-[0.7rem]">
              Compliance & retention
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="funding" className="hub-row-in mt-6">
          <RegisterSection
            title="Funding and institutional partnership opportunities"
            note="Opportunities, applications and outcomes. A record here is not an award or a relationship."
            canManage={FUNDING_ROLES.includes(role)}
            kind="funding"
          >
            {!funding ? (
              <Loading />
            ) : !funding.canView ? (
              <Restricted />
            ) : funding.items.length === 0 ? (
              <EmptyState
                title="No funding opportunities recorded"
                description="Add a prospect only when there is a verifiable call, programme or expression of interest."
                icon={<Landmark className="size-5" />}
              />
            ) : (
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[920px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-card/60">
                      {["Opportunity", "Deadline", "Status", "Owner", "Next action", "Record"].map((h) => (
                        <th key={h} className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {funding.items.map((row) => (
                      <tr key={row._id} className="border-b border-border align-top last:border-b-0">
                        <td className="max-w-[340px] px-3 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[0.78rem] font-semibold text-deep-navy">
                              {row.funder}
                            </span>
                            {row.demo && <DemoBadge />}
                          </div>
                          <p className="mt-0.5 text-[0.68rem] text-navy">{row.programme}</p>
                          <p className="mt-1 line-clamp-2 text-[0.64rem] leading-5 text-muted-foreground">
                            {row.description}
                          </p>
                          <p className="mt-1 font-mono text-[0.58rem] text-muted-foreground">
                            {row.ref} · {row.geographicScope} · {row.amountRange}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-[0.68rem] text-navy">
                          {row.deadline ? formatDate(row.deadline) : "No deadline"}
                        </td>
                        <td className="px-3 py-3.5">
                          <FundingStatus
                            id={row._id}
                            status={row.status}
                            outcome={row.outcome}
                            nextAction={row.nextAction}
                            canManage={FUNDING_ROLES.includes(role)}
                          />
                        </td>
                        <td className="px-3 py-3.5 text-[0.66rem] text-muted-foreground">{row.owner}</td>
                        <td className="max-w-[220px] px-3 py-3.5 text-[0.64rem] leading-5 text-muted-foreground">
                          {row.nextAction || "Not recorded"}
                          <span className="mt-1 block text-[0.6rem] text-muted-foreground/80">
                            Outcome: {row.outcome || "No decision"}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-[0.62rem] text-navy">
                          {row.documentRefs.length > 0 ? (
                            <span className="font-mono">{row.documentRefs.join(", ")}</span>
                          ) : (
                            <span className="text-muted-foreground">None linked</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </RegisterSection>
        </TabsContent>

        <TabsContent value="ip" className="hub-row-in mt-6">
          <RegisterSection
            title="Intellectual property and creative assets"
            note="Ownership, licensing and permission status. Unconfirmed ownership is stated as such."
            canManage={IP_ROLES.includes(role)}
            kind="ip"
          >
            {!ip ? (
              <Loading />
            ) : !ip.canView ? (
              <Restricted />
            ) : ip.items.length === 0 ? (
              <EmptyState
                title="No assets registered"
                description="Register concepts, content, photography, documentation and creative work with ownership and permission status."
                icon={<Copyright className="size-5" />}
              />
            ) : (
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-card/60">
                      {["Asset", "Type / project", "Ownership", "Publication", "Permission", "Restrictions"].map((h) => (
                        <th key={h} className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ip.items.map((row) => (
                      <tr key={row._id} className="border-b border-border align-top last:border-b-0">
                        <td className="max-w-[300px] px-3 py-3.5">
                          <p className="font-display text-[0.78rem] font-semibold text-deep-navy">
                            {row.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.58rem] text-muted-foreground">
                            {row.ref} · created {row.creationDate || "not recorded"}
                          </p>
                          <p className="mt-1 text-[0.62rem] text-muted-foreground">
                            Creator: {row.creator}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-[0.66rem] text-navy">
                          {row.assetType}
                          <span className="mt-0.5 block text-[0.62rem] text-muted-foreground">
                            {row.projectName}
                          </span>
                        </td>
                        <td className="max-w-[230px] px-3 py-3.5 text-[0.64rem] leading-5 text-muted-foreground">
                          {row.ownership}
                          <span className="mt-1 block text-[0.6rem]">{row.copyright}</span>
                        </td>
                        <td className="px-3 py-3.5 text-[0.66rem] text-navy">
                          {row.publicationStatus}
                        </td>
                        <td className="max-w-[180px] px-3 py-3.5 text-[0.64rem] leading-5 text-muted-foreground">
                          {row.permissionStatus}
                        </td>
                        <td className="max-w-[240px] px-3 py-3.5 text-[0.62rem] leading-5 text-muted-foreground">
                          {row.usageRestrictions}
                          {row.documentRefs.length > 0 && (
                            <span className="mt-1 block font-mono text-[0.58rem] text-navy">
                              {row.documentRefs.join(", ")}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </RegisterSection>
        </TabsContent>

        <TabsContent value="brand" className="hub-row-in mt-6">
          <RegisterSection
            title="Brand and communications assets"
            note="Approved reference assets and working files are distinguished. Approval status is administrative, not a design sign-off by an external party."
            canManage={["admin", "ceo", "ops", "lead"].includes(role)}
            kind="brand"
          >
            {!brand ? (
              <Loading />
            ) : !brand.canView ? (
              <Restricted />
            ) : (
              <div className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
                {brand.items.map((row) => (
                  <article key={row._id} className="bg-card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Palette className="size-4 text-navy/40" />
                      <span className="border border-border bg-paper px-1.5 py-0.5 font-display text-[0.52rem] uppercase tracking-[0.08em] text-navy/60">
                        {row.format}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-[0.82rem] font-semibold leading-5 text-deep-navy">
                      {row.name}
                    </h3>
                    <p className="mt-1 font-mono text-[0.58rem] text-muted-foreground">
                      {row.ref} · v{row.version}
                    </p>
                    <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
                      {row.usageNotes}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="text-[0.6rem] text-muted-foreground">{row.owner}</span>
                      <BrandStatus
                        id={row._id}
                        status={row.status}
                        canManage={["admin", "ceo", "ops", "lead"].includes(role)}
                      />
                    </div>
                    {row.documentRef && (
                      <p className="mt-2 font-mono text-[0.58rem] text-navy">
                        Guidance: {row.documentRef}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </RegisterSection>
        </TabsContent>

        {canSeeFinance && (
          <TabsContent value="finance" className="hub-row-in mt-6">
            <RegisterSection
              title="Financial documentation register"
              note="Proposed budgets, quotations, commitments and payment status. This is a documentation register, not an accounting ledger."
              canManage={canSeeFinance}
              kind="finance"
            >
              {!finance ? (
                <Loading />
              ) : !finance.canView ? (
                <Restricted />
              ) : (
                <div className="overflow-x-auto border border-border">
                  <table className="w-full min-w-[960px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border bg-card/60">
                        {["Record", "Project / year", "Counterparty", "Amount", "Payment", "Approval", "Responsible"].map((h) => (
                          <th key={h} className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {finance.items.map((row) => (
                        <tr key={row._id} className="border-b border-border align-top last:border-b-0">
                          <td className="max-w-[230px] px-3 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-[0.74rem] font-semibold text-deep-navy">
                                {row.recordType}
                              </span>
                              {row.demo && <DemoBadge />}
                            </div>
                            <p className="mt-0.5 font-mono text-[0.58rem] text-muted-foreground">
                              {row.ref}
                              {row.documentRef ? ` · ${row.documentRef}` : ""}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-[0.66rem] text-navy">
                            {row.projectName}
                            <span className="mt-0.5 block text-[0.62rem] text-muted-foreground">
                              {row.financialYear} · {row.budgetCategory}
                            </span>
                          </td>
                          <td className="max-w-[220px] px-3 py-3.5 text-[0.64rem] leading-5 text-muted-foreground">
                            {row.counterparty}
                            <span className="mt-0.5 block text-[0.6rem]">{row.fundingSource}</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-[0.68rem] text-navy">
                            {row.amount === undefined
                              ? "Not recorded"
                              : `${row.currency} ${row.amount.toLocaleString()}`}
                          </td>
                          <td className="px-3 py-3.5 text-[0.66rem] text-navy">{row.paymentStatus}</td>
                          <td className="px-3 py-3.5">
                            <FinanceStatus
                              id={row._id}
                              paymentStatus={row.paymentStatus}
                              approvalStatus={row.approvalStatus}
                              canManage={canSeeFinance}
                            />
                          </td>
                          <td className="px-3 py-3.5 text-[0.66rem] text-muted-foreground">{row.responsible}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </RegisterSection>
          </TabsContent>
        )}

        {canSeeCompliance && (
          <TabsContent value="compliance" className="hub-row-in mt-6">
            <section>
              <SectionLabel>Acknowledgement compliance</SectionLabel>
              {!compliance ? (
                <Loading />
              ) : !compliance.canView ? (
                <Restricted />
              ) : compliance.acknowledgements.length === 0 ? (
                <p className="mt-4 border border-border bg-card px-5 py-6 text-[0.72rem] text-muted-foreground">
                  No published documents currently require acknowledgement.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto border border-border">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border bg-card/60">
                        {["Controlled document", "Version", "Acknowledged", "Outstanding"].map((h) => (
                          <th key={h} className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {compliance.acknowledgements.map((row) => (
                        <tr key={`${row.documentId}-${row.version}`} className="border-b border-border align-top last:border-b-0">
                          <td className="px-3 py-3.5">
                            <Link to={`/documents/${row.documentId}`} className="font-display text-[0.76rem] font-medium text-deep-navy underline underline-offset-2">
                              {row.title}
                            </Link>
                            <p className="mt-0.5 font-mono text-[0.58rem] text-muted-foreground">
                              {row.ref} · {row.classification}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-[0.66rem] text-navy">v{row.version}</td>
                          <td className="px-3 py-3.5 text-[0.68rem] text-navy">
                            {row.acknowledged} / {row.required}
                          </td>
                          <td className="max-w-[380px] px-3 py-3.5 text-[0.64rem] leading-5 text-muted-foreground">
                            {row.outstanding.length === 0 ? (
                              <span className="text-navy">Complete</span>
                            ) : (
                              <>
                                {row.outstanding.slice(0, 4).join(", ")}
                                {row.outstanding.length > 4 &&
                                  ` + ${row.outstanding.length - 4} more`}
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
                Only active, non-anonymous member accounts are counted. An
                acknowledgement is not a signature and does not replace a signed
                agreement where one is required.
              </p>
            </section>

            <section className="mt-10">
              <SectionLabel>Records due for review or disposal</SectionLabel>
              {!compliance ? null : !compliance.canView ? null : compliance.retention.length === 0 ? (
                <p className="mt-4 border border-border bg-card px-5 py-6 text-[0.72rem] text-muted-foreground">
                  No records are currently overdue for scheduled review or
                  retention disposal. Legal holds are excluded from this queue.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto border border-border">
                  <table className="w-full min-w-[860px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border bg-card/60">
                        {["Record", "Category", "Review date", "Retention", "Reason"].map((h) => (
                          <th key={h} className="px-3 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {compliance.retention.map((row) => (
                        <tr key={row.documentId} className="border-b border-border align-top last:border-b-0">
                          <td className="px-3 py-3.5">
                            <Link to={`/documents/${row.documentId}`} className="font-display text-[0.74rem] font-medium text-deep-navy underline underline-offset-2">
                              {row.title}
                            </Link>
                            <p className="mt-0.5 font-mono text-[0.58rem] text-muted-foreground">
                              {row.ref} · {row.status}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-[0.64rem] text-navy">
                            {row.retentionCategory}
                            <span className="mt-0.5 block text-[0.6rem] text-muted-foreground">
                              minimum {row.retentionYears} years
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-[0.66rem] text-navy">
                            {row.reviewDate ? formatDate(row.reviewDate) : "—"}
                          </td>
                          <td className="px-3 py-3.5 text-[0.64rem] text-muted-foreground">
                            {row.disposalEligibleAt
                              ? `Eligible ${formatDate(row.disposalEligibleAt)}`
                              : "Not yet eligible"}
                          </td>
                          <td className="max-w-[300px] px-3 py-3.5 text-[0.64rem] leading-5 text-ink">
                            {row.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
                Disposal is never automatic. A responsible officer must review
                the record, confirm there is no legal, audit, contractual or
                operational requirement to retain it, and record the decision.
              </p>
            </section>
          </TabsContent>
        )}
      </Tabs>
    </AppShell>
  );
}

function RegisterSection({
  title,
  note,
  canManage,
  kind,
  children,
}: {
  title: string;
  note: string;
  canManage: boolean;
  kind: RegisterKind;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-deep-navy">{title}</h2>
          <p className="mt-1 max-w-2xl text-[0.7rem] leading-5 text-muted-foreground">{note}</p>
        </div>
        {canManage && <CreateEntryDialog kind={kind} />}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Loading() {
  return <div className="h-36 animate-pulse border border-border bg-muted/30" />;
}

function Restricted() {
  return (
    <p className="border border-border bg-card px-5 py-6 text-[0.72rem] leading-6 text-muted-foreground">
      This register is restricted to authorised officers. Your role does not
      currently include access.
    </p>
  );
}

function FundingStatus({
  id,
  status,
  outcome,
  nextAction,
  canManage,
}: {
  id: Id<"fundingOpportunities">;
  status: string;
  outcome: string;
  nextAction: string;
  canManage: boolean;
}) {
  const update = useMutation(api.registers.updateFunding);
  const [value, setValue] = useState(status);
  if (!canManage) {
    return <span className="text-[0.66rem] text-navy">{status}</span>;
  }
  return (
    <select
      value={value}
      aria-label="Funding status"
      onChange={async (event) => {
        const next = event.target.value;
        setValue(next);
        try {
          await update({ id, status: next, outcome, nextAction });
          toast.success("Funding status updated.");
        } catch (error) {
          setValue(status);
          toast.error(error instanceof Error ? error.message : "Update failed.");
        }
      }}
      className="h-8 max-w-[170px] border border-border bg-card px-1.5 font-display text-[0.62rem] text-navy"
    >
      {FUNDING_STATUSES.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}

function BrandStatus({
  id,
  status,
  canManage,
}: {
  id: Id<"brandAssets">;
  status: string;
  canManage: boolean;
}) {
  const update = useMutation(api.registers.updateBrandAsset);
  const [value, setValue] = useState(status);
  if (!canManage) {
    return <span className="text-[0.6rem] uppercase tracking-[0.06em] text-navy">{status}</span>;
  }
  return (
    <select
      value={value}
      aria-label="Brand asset status"
      onChange={async (event) => {
        const next = event.target.value;
        setValue(next);
        try {
          await update({ id, status: next });
          toast.success("Brand asset status updated.");
        } catch (error) {
          setValue(status);
          toast.error(error instanceof Error ? error.message : "Update failed.");
        }
      }}
      className="h-7 max-w-[150px] border border-border bg-card px-1 font-display text-[0.58rem] text-navy"
    >
      {BRAND_STATUSES.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}

function FinanceStatus({
  id,
  paymentStatus,
  approvalStatus,
  canManage,
}: {
  id: Id<"financeRecords">;
  paymentStatus: string;
  approvalStatus: string;
  canManage: boolean;
}) {
  const update = useMutation(api.registers.updateFinanceRecord);
  const [value, setValue] = useState(approvalStatus);
  if (!canManage) return <span className="text-[0.66rem] text-navy">{approvalStatus}</span>;
  return (
    <select
      value={value}
      aria-label="Financial approval status"
      onChange={async (event) => {
        const next = event.target.value;
        setValue(next);
        try {
          await update({ id, paymentStatus, approvalStatus: next });
          toast.success("Financial record status updated.");
        } catch (error) {
          setValue(approvalStatus);
          toast.error(error instanceof Error ? error.message : "Update failed.");
        }
      }}
      className="h-8 max-w-[160px] border border-border bg-card px-1.5 font-display text-[0.6rem] text-navy"
    >
      {FINANCE_APPROVAL.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}

type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  textarea?: boolean;
  type?: string;
  options?: string[];
  wide?: boolean;
};

const SPECS: Record<
  RegisterKind,
  { label: string; description: string; fields: FieldDef[] }
> = {
  funding: {
    label: "funding opportunity",
    description:
      "Record a verifiable opportunity. Do not record an award or amount that cannot be evidenced.",
    fields: [
      { key: "funder", label: "Funder or institution", required: true },
      { key: "programme", label: "Programme", required: true },
      { key: "deadline", label: "Deadline", type: "date", required: true },
      { key: "status", label: "Status", options: FUNDING_STATUSES },
      { key: "owner", label: "Responsible person" },
      { key: "amountRange", label: "Amount or range", placeholder: "Not recorded if unknown" },
      { key: "geographicScope", label: "Geographic scope" },
      { key: "description", label: "Opportunity description", textarea: true, wide: true },
      { key: "eligibility", label: "Eligibility criteria", textarea: true, wide: true },
      { key: "requiredDocumentation", label: "Required documentation", textarea: true, wide: true },
      { key: "nextAction", label: "Next action", wide: true },
      { key: "documentRefs", label: "Linked document references", placeholder: "TGC-PAR-001, comma separated", wide: true },
    ],
  },
  ip: {
    label: "IP asset",
    description:
      "Register an asset with its true ownership and permission position. Do not assert ownership that is not documented.",
    fields: [
      { key: "name", label: "Asset name", required: true },
      { key: "assetType", label: "Asset type", placeholder: "Format, photography, report…" },
      { key: "creator", label: "Creator" },
      { key: "creationDate", label: "Creation date" },
      { key: "projectName", label: "Related project" },
      { key: "ownership", label: "Ownership classification", wide: true },
      { key: "copyright", label: "Copyright information", wide: true },
      { key: "licence", label: "Licence" },
      { key: "publicationStatus", label: "Publication status", options: IP_PUBLICATION },
      { key: "permissionStatus", label: "Permission status" },
      { key: "sourceFile", label: "Source file location" },
      { key: "finalFile", label: "Final approved file" },
      { key: "usageRestrictions", label: "Usage restrictions", textarea: true, wide: true },
      { key: "documentRefs", label: "Linked document references", placeholder: "TGC-IP-001, comma separated", wide: true },
    ],
  },
  brand: {
    label: "brand asset",
    description:
      "Register an approved reference asset or working file. Working files are not approved for external use.",
    fields: [
      { key: "name", label: "Asset name", required: true },
      { key: "assetType", label: "Asset type" },
      { key: "format", label: "Format" },
      { key: "version", label: "Version", placeholder: "1.0" },
      { key: "status", label: "Status", options: BRAND_STATUSES },
      { key: "owner", label: "Owner" },
      { key: "usageNotes", label: "Usage notes", textarea: true, wide: true },
      { key: "documentRef", label: "Guidance document reference" },
    ],
  },
  finance: {
    label: "financial record",
    description:
      "Record the existence and status of financial documentation. Amounts are optional and must be evidenced.",
    fields: [
      { key: "recordType", label: "Record type", required: true, placeholder: "Quotation, invoice, budget…" },
      { key: "projectName", label: "Project or event", required: true },
      { key: "financialYear", label: "Financial year", placeholder: "2026" },
      { key: "counterparty", label: "Supplier or counterparty" },
      { key: "amount", label: "Amount (optional)", type: "number" },
      { key: "currency", label: "Currency" },
      { key: "fundingSource", label: "Funding source" },
      { key: "budgetCategory", label: "Budget category" },
      { key: "paymentStatus", label: "Payment status", options: FINANCE_PAYMENT },
      { key: "approvalStatus", label: "Approval status", options: FINANCE_APPROVAL },
      { key: "responsible", label: "Responsible officer" },
      { key: "documentRef", label: "Supporting document reference" },
    ],
  },
};

function CreateEntryDialog({ kind }: { kind: RegisterKind }) {
  const spec = SPECS[kind];
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of spec.fields) {
      if (field.options) initial[field.key] = field.options[0];
    }
    if (kind === "brand") initial.version = "1.0";
    if (kind === "finance") {
      initial.currency = "KES";
      initial.paymentStatus = "Not paid";
      initial.approvalStatus = "Awaiting approval";
    }
    return initial;
  });

  const createFunding = useMutation(api.registers.createFunding);
  const createIp = useMutation(api.registers.createIpAsset);
  const createBrand = useMutation(api.registers.createBrandAsset);
  const createFinance = useMutation(api.registers.createFinanceRecord);

  function set(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const missing = spec.fields.find(
      (field) => field.required && !(values[field.key] ?? "").trim(),
    );
    if (missing) {
      toast.error(`${missing.label} is required.`);
      return;
    }
    setBusy(true);
    try {
      if (kind === "funding") {
        await createFunding({
          funder: values.funder ?? "",
          programme: values.programme ?? "",
          description: values.description ?? "",
          eligibility: values.eligibility ?? "",
          amountRange: values.amountRange ?? "",
          geographicScope: values.geographicScope ?? "",
          deadline: values.deadline ?? "",
          requiredDocumentation: values.requiredDocumentation ?? "",
          status: values.status ?? "Prospect",
          owner: values.owner ?? "",
          nextAction: values.nextAction ?? "",
          documentRefs: splitRefs(values.documentRefs),
        });
      } else if (kind === "ip") {
        await createIp({
          name: values.name ?? "",
          assetType: values.assetType ?? "",
          creator: values.creator ?? "",
          creationDate: values.creationDate ?? "",
          projectName: values.projectName ?? "",
          ownership: values.ownership ?? "",
          copyright: values.copyright ?? "",
          licence: values.licence ?? "",
          usageRestrictions: values.usageRestrictions ?? "",
          publicationStatus: values.publicationStatus ?? "Internal",
          permissionStatus: values.permissionStatus ?? "Not recorded",
          sourceFile: values.sourceFile ?? "",
          finalFile: values.finalFile ?? "",
          documentRefs: splitRefs(values.documentRefs),
        });
      } else if (kind === "brand") {
        await createBrand({
          name: values.name ?? "",
          assetType: values.assetType ?? "",
          format: values.format ?? "",
          version: values.version ?? "1.0",
          status: values.status ?? "Working file",
          owner: values.owner ?? "",
          usageNotes: values.usageNotes ?? "",
          documentRef: values.documentRef || undefined,
        });
      } else {
        const amount = values.amount ? Number(values.amount) : undefined;
        await createFinance({
          projectName: values.projectName ?? "",
          financialYear: values.financialYear ?? "",
          recordType: values.recordType ?? "",
          counterparty: values.counterparty ?? "",
          amount: Number.isFinite(amount) ? amount : undefined,
          currency: values.currency ?? "KES",
          fundingSource: values.fundingSource ?? "",
          budgetCategory: values.budgetCategory ?? "",
          paymentStatus: values.paymentStatus ?? "Not paid",
          approvalStatus: values.approvalStatus ?? "Awaiting approval",
          responsible: values.responsible ?? "",
          documentRef: values.documentRef || undefined,
        });
      }
      toast.success(`Register entry added for ${spec.label}.`);
      setValues((prev) => {
        const next: Record<string, string> = {};
        for (const field of spec.fields) {
          if (field.options) next[field.key] = field.options[0];
        }
        if (kind === "brand") next.version = "1.0";
        return next;
      });
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The register entry could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-none bg-deep-navy font-display text-[0.68rem] font-semibold text-paper hover:bg-navy">
          <Plus className="mr-2 size-3.5" /> Add entry
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto border-border bg-card">
        <DialogTitle className="font-display text-lg font-semibold text-deep-navy">
          Add {spec.label}
        </DialogTitle>
        <DialogDescription className="text-[0.7rem] leading-5 text-muted-foreground">
          {spec.description}
        </DialogDescription>
        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          {spec.fields.map((field) => (
            <div key={field.key} className={field.wide ? "sm:col-span-2" : ""}>
              <Label htmlFor={`${kind}-${field.key}`} className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.06em] text-navy/70">
                {field.label}
              </Label>
              {field.options ? (
                <select
                  id={`${kind}-${field.key}`}
                  value={values[field.key] ?? field.options[0]}
                  onChange={(event) => set(field.key, event.target.value)}
                  className="mt-1.5 h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
                >
                  {field.options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : field.textarea ? (
                <Textarea
                  id={`${kind}-${field.key}`}
                  value={values[field.key] ?? ""}
                  onChange={(event) => set(field.key, event.target.value)}
                  placeholder={field.placeholder}
                  className="mt-1.5 min-h-20 rounded-none border-border bg-card text-sm"
                />
              ) : (
                <Input
                  id={`${kind}-${field.key}`}
                  type={field.type ?? "text"}
                  value={values[field.key] ?? ""}
                  onChange={(event) => set(field.key, event.target.value)}
                  placeholder={field.placeholder}
                  className="mt-1.5 h-9 rounded-none border-border bg-card text-sm"
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
            <Button type="button" variant="outline" className="rounded-none" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.68rem] text-paper hover:bg-navy"
            >
              {busy ? "Saving…" : "Add to register"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function splitRefs(value?: string) {
  return (value ?? "")
    .split(",")
    .map((ref) => ref.trim())
    .filter(Boolean);
}
