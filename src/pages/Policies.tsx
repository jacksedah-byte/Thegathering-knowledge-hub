import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { CreateDocumentDialog } from "@/components/create-document-dialog";
import {
  ClassificationBadge,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  FileText,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { formatDate } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

type Filter = "current" | "drafts" | "all";

export default function PoliciesPage() {
  const policies = useQuery(api.documents.list, {
    category: "policies",
    limit: 200,
  });
  const myAcks = useQuery(api.documents.myAcknowledgements);
  const [filter, setFilter] = useState<Filter>("current");

  const grouped = useMemo(() => {
    const list = policies ?? [];
    const current = list.filter((p) => p.status === "published");
    const drafts = list.filter((p) =>
      [
        "draft",
        "submitted",
        "under_review",
        "revision_requested",
        "approved",
      ].includes(p.status),
    );
    return {
      current,
      drafts,
      all: list,
      shown: filter === "current" ? current : filter === "drafts" ? drafts : list,
    };
  }, [policies, filter]);

  const ackRequired = grouped.all.filter(
    (p) => p.requiresAck && p.status === "published",
  );
  const acknowledgedIds = new Set(
    (myAcks ?? [])
      .filter((a) => a.current)
      .map((a) => a.documentId),
  );
  const outstanding = ackRequired.filter((p) => !acknowledgedIds.has(p._id));

  return (
    <AppShell>
      <PageHeader
        eyebrow="Collection 4.2 · Policies, procedures & compliance"
        title="Policies and governance"
        description="The organisation's controlled policy repository. A superseded policy is never shown as the current one. Newly proposed policies carry the status DRAFT | PENDING MANAGEMENT APPROVAL and are not adopted policy."
        actions={<CreateDocumentDialog defaultCategory="policies" />}
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          {
            label: "Published policies",
            value: grouped.current.length,
            note: "Current controlled versions",
          },
          {
            label: "In review or draft",
            value: grouped.drafts.length,
            note: "Awaiting management approval",
          },
          {
            label: "Your outstanding acknowledgements",
            value: outstanding.length,
            note: "Versions you have not confirmed",
          },
        ].map((item) => (
          <div key={item.label} className="bg-card px-5 py-5">
            <p className="eyebrow text-muted-foreground">{item.label}</p>
            <p className="mt-2 font-display text-[1.9rem] leading-none font-semibold text-deep-navy">
              {item.value}
            </p>
            <p className="mt-2 text-[0.66rem] text-muted-foreground">{item.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex gap-1" role="tablist" aria-label="Policy status filters">
          {[
            ["current", `Current (${grouped.current.length})`],
            ["drafts", `Drafts & review (${grouped.drafts.length})`],
            ["all", `All (${grouped.all.length})`],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value as Filter)}
              className={cn(
                "px-3 py-2 font-display text-[0.7rem] font-medium transition-colors",
                filter === value
                  ? "bg-deep-navy text-paper"
                  : "text-muted-foreground hover:bg-muted hover:text-navy",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Link
          to="/archives"
          className="font-display text-[0.66rem] text-navy underline underline-offset-2"
        >
          View archived policy records
        </Link>
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_300px]">
        <div>
          {!policies ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse border border-border bg-muted/30" />
              ))}
            </div>
          ) : grouped.shown.length === 0 ? (
            <EmptyState
              title={filter === "current" ? "No adopted policies yet" : "No policy records in this view"}
              description="The initial corpus carries proposed policy as draft. Reviewers can approve and publish a policy once management has confirmed it."
              icon={<ScrollText className="size-5" />}
              action={<CreateDocumentDialog defaultCategory="policies" />}
            />
          ) : (
            <ol className="border-t border-border">
              {grouped.shown.map((policy) => {
                const isOutstanding =
                  policy.requiresAck &&
                  policy.status === "published" &&
                  !acknowledgedIds.has(policy._id);
                return (
                  <li key={policy._id}>
                    <Link
                      to={`/documents/${policy._id}`}
                      className="group flex flex-col gap-3 border-b border-border py-5 transition-colors hover:bg-card/60 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[0.62rem] text-muted-foreground">
                            {policy.ref}
                          </span>
                          <span className="font-display text-[0.6rem] uppercase tracking-[0.1em] text-navy/60">
                            {policy.subcategory ?? "Policy"}
                          </span>
                          {isOutstanding && (
                            <span className="inline-flex items-center gap-1 border border-green/40 bg-green/10 px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy">
                              <BellRing className="size-2.5" /> Acknowledgement due
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-[0.86rem] font-semibold leading-5 text-deep-navy group-hover:text-navy">
                          {policy.title}
                        </h3>
                        <p className="mt-1 max-w-2xl text-[0.72rem] leading-5 text-muted-foreground">
                          {policy.description}
                        </p>
                        <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.62rem] text-muted-foreground">
                          <span>v{policy.version}</span>
                          <span>·</span>
                          <span>Owner: {policy.owner}</span>
                          <span>·</span>
                          <span>Review {formatDate(policy.reviewDate)}</span>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                        <StatusBadge status={policy.status} />
                        <ClassificationBadge classification={policy.classification} />
                        <ArrowRight className="mt-1 size-3.5 text-border group-hover:text-navy" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <aside className="space-y-8">
          <section className="border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-navy/60" />
              <h2 className="eyebrow text-navy/60">Policy control</h2>
            </div>
            <ul className="mt-3 space-y-3 text-[0.7rem] leading-5 text-muted-foreground">
              <li>
                Every policy has an owner, reference, effective date, review date
                and version.
              </li>
              <li>
                Approval is recorded against a specific version, with reviewer
                identity and comments.
              </li>
              <li>
                A substantive revision creates a new version and requires renewed
                acknowledgement.
              </li>
              <li>
                Superseded policy remains in the archive but is not presented as
                current.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="eyebrow text-navy/60">Your acknowledgements</h2>
            {!myAcks ? (
              <p className="mt-3 text-[0.7rem] text-muted-foreground">Loading…</p>
            ) : myAcks.length === 0 ? (
              <p className="mt-3 border border-dashed border-border bg-card px-4 py-6 text-[0.7rem] leading-5 text-muted-foreground">
                You have not acknowledged any policy versions yet. Open a policy
                and confirm that you have read it.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {myAcks.slice(0, 6).map((ack) => (
                  <li key={ack._id} className="py-3">
                    <Link
                      to={`/documents/${ack.documentId}`}
                      className="flex items-start gap-2"
                    >
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 size-3.5 shrink-0",
                          ack.current ? "text-green" : "text-muted-foreground",
                        )}
                      />
                      <span>
                        <span className="block font-display text-[0.7rem] font-medium leading-5 text-deep-navy">
                          {ack.title}
                        </span>
                        <span className="mt-0.5 block text-[0.6rem] text-muted-foreground">
                          v{ack.version} · {formatDate(ack.acknowledgedAt)}
                          {!ack.current && " · superseded by a newer version"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-border bg-paper p-5">
            <FileText className="size-4 text-navy/50" />
            <p className="mt-2 font-display text-xs font-semibold text-deep-navy">
              The Rules of Engagement
            </p>
            <p className="mt-1 text-[0.68rem] leading-5 text-muted-foreground">
              The organisation's existing source document, preserved in its
              original substance with the recorded last-updated date of November
              2026.
            </p>
            {(() => {
              const rules = policies?.find((p) => p.ref === "TGC-POL-001");
              return rules ? (
                <Link
                  to={`/documents/${rules._id}`}
                  className="mt-3 inline-flex items-center gap-1 font-display text-[0.66rem] font-medium text-navy hover:text-green"
                >
                  Open the document <ArrowRight className="size-3" />
                </Link>
              ) : null;
            })()}
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
