import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import {
  ClassificationBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ArrowRight, Lock, Wallet } from "lucide-react";
import { formatDate } from "@/lib/taxonomy";

const FINANCE_ROLES = ["admin", "ceo", "ops", "lead"];

export default function FinancePage() {
  const { user } = useAuth();
  const documents = useQuery(api.documents.list, {
    category: "finance",
    limit: 100,
  });
  const allowed = FINANCE_ROLES.includes(user?.role ?? "");

  if (!allowed) {
    return (
      <AppShell>
        <PageHeader
          eyebrow="Collection 4.4 · Finance, budgeting & procurement"
          title="Finance and procurement records"
          description="Financial documentation is restricted to authorised officers."
        />
        <div className="mx-auto mt-12 max-w-lg border border-border bg-card px-8 py-12 text-center">
          <Lock className="mx-auto size-6 text-navy/40" />
          <h2 className="mt-4 font-display text-lg font-semibold text-deep-navy">
            Restricted collection
          </h2>
          <p className="mt-2 text-[0.78rem] leading-6 text-muted-foreground">
            Budgets, funding records, quotations and financial reporting contain
            commercial and personal information. Access is limited to executive,
            operations and functional leads. Ask a Super Administrator to review
            your role if your engagement requires it.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-none">
            <Link to="/documents">Return to the library</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Collection 4.4 · Finance, budgeting & procurement"
        title="Finance and procurement records"
        description="A documentary record of approved budgets, commitments and financial reporting. This is not an accounting application: balances, reconciliations and bank records remain outside the Knowledge Hub."
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          ["Finance records", documents?.length ?? "—", "Restricted documents on file"],
          ["Published", documents?.filter((d) => d.status === "published").length ?? "—", "Approved financial guidance"],
          ["In review", documents?.filter((d) => ["submitted", "under_review"].includes(d.status)).length ?? "—", "Awaiting authorisation"],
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

      <div className="mt-9 grid gap-9 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <SectionLabel>Financial documentation</SectionLabel>
          <div className="mt-4 border-t border-border">
            {!documents ? (
              <p className="py-6 text-xs text-muted-foreground">Loading records…</p>
            ) : documents.length === 0 ? (
              <EmptyState
                title="No financial records on file"
                description="Budgets, grant documentation and procurement records are filed here once authorised."
                icon={<Wallet className="size-5" />}
              />
            ) : (
              documents.map((doc) => (
                <Link
                  key={doc._id}
                  to={`/documents/${doc._id}`}
                  className="group flex flex-col gap-2 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[0.6rem] text-muted-foreground">
                        {doc.ref}
                      </span>
                      <ClassificationBadge classification={doc.classification} />
                    </div>
                    <p className="mt-1 font-display text-[0.8rem] font-medium text-deep-navy">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-[0.64rem] text-muted-foreground">
                      v{doc.version} · {doc.owner} · Updated {formatDate(doc.lastModifiedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={doc.status} />
                    <ArrowRight className="size-3.5 text-border group-hover:text-navy" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="border border-border bg-card p-5">
            <h2 className="eyebrow text-navy/60">Budget states</h2>
            <dl className="mt-3 space-y-3 text-[0.7rem] leading-5">
              {[
                ["Proposed", "Prepared for review. No spending authority."],
                ["Approved", "Authorised by the relevant budget holder."],
                ["Committed", "A documented obligation exists."],
                ["Actual", "Expenditure evidenced by invoice or payment."],
              ].map(([term, body]) => (
                <div key={term}>
                  <dt className="font-display text-[0.66rem] font-semibold text-deep-navy">
                    {term}
                  </dt>
                  <dd className="mt-0.5 text-muted-foreground">{body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 border-t border-border pt-3 text-[0.62rem] leading-5 text-muted-foreground">
              Approved budgets are not overwritten. A revision is a new version
              with recorded approval.
            </p>
          </section>

          <section className="border border-border bg-paper p-5">
            <h2 className="eyebrow text-navy/60">Related procedure</h2>
            <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">
              Financial documentation, expense approvals and close-out references
              are governed by proposed procedures awaiting management approval.
            </p>
            <div className="mt-3 space-y-1.5">
              <Link
                to="/documents?q=Financial%20Documentation%20SOP"
                className="flex items-center justify-between gap-2 border-t border-border pt-2 font-display text-[0.66rem] text-navy hover:text-green"
              >
                Financial Documentation SOP <ArrowRight className="size-3" />
              </Link>
              <Link
                to="/documents?q=Procurement"
                className="flex items-center justify-between gap-2 border-t border-border pt-2 font-display text-[0.66rem] text-navy hover:text-green"
              >
                Procurement and supplier management <ArrowRight className="size-3" />
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
