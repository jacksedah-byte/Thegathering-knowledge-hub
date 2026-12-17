/** Old records, lined up for an officer to refresh. Compact cards, visible to administrators and operations. */
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { categoryLabel } from "@/lib/taxonomy";
import { ArrowRight, CalendarClock, RefreshCw } from "lucide-react";

export function RefreshQueue() {
  const { user } = useAuth();
  const rows = useQuery(api.documents.needsRefresh);
  const requestRefresh = useMutation(api.documents.requestRefresh);
  const allowed = ["admin", "ceo", "ops"].includes(user?.role ?? "");
  if (!allowed || !rows || rows.length === 0) return null;

  async function push(documentId: Id<"documents">, title: string) {
    try {
      await requestRefresh({ documentId });
      toast.success(`${title} is in your notifications.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add this record.");
    }
  }

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow flex items-center gap-1.5 text-navy/60 dark:text-green/80">
            <CalendarClock className="size-3.5 text-green-dark dark:text-green" /> Records that need a refresh
          </p>
          <p className="mt-0.5 text-[0.66rem] text-muted-foreground">
            Compare each one with the newest records, then publish a new version.
          </p>
        </div>
        <span className="font-display text-[0.58rem] uppercase tracking-[0.1em] text-muted-foreground">
          {rows.length} to review
        </span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.slice(0, 6).map((row) => (
          <article
            key={row._id}
            className="group flex flex-col border border-border border-l-2 border-l-amber-400 bg-card px-3 py-2.5"
          >
            <Link
              to={`/documents/${row._id}`}
              className="truncate font-display text-[0.76rem] font-semibold text-deep-navy hover:text-green-dark dark:hover:text-green"
            >
              {row.title}
            </Link>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[0.6rem] text-muted-foreground">
              <span className="font-mono">{row.ref}</span>
              <span>·</span>
              <span>{categoryLabel(row.category, true)}</span>
              <span>·</span>
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {row.overdueDays && row.overdueDays > 0
                  ? `${row.overdueDays} days late`
                  : `${Math.round(row.idleDays / 30)} months unchanged`}
              </span>
            </p>
            <div className="mt-auto flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => void push(row._id, row.title)}
                className="inline-flex cursor-pointer items-center gap-1 border border-navy/25 px-2 py-1 font-display text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-navy transition-colors hover:border-navy hover:bg-navy hover:text-paper dark:border-paper/25 dark:text-paper"
              >
                <RefreshCw className="size-2.5" /> Send to my view
              </button>
              <Link
                to={`/documents/${row._id}`}
                className="ml-auto inline-flex items-center gap-1 font-display text-[0.56rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground hover:text-navy dark:hover:text-green"
              >
                Open <ArrowRight className="size-2.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
