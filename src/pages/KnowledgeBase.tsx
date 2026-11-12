import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { DocMarkdown } from "@/lib/doc-markdown";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Search,
  Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/taxonomy";

export default function KnowledgeBasePage() {
  const [params, setParams] = useSearchParams();
  const articles = useQuery(api.knowledge.articles, {});
  const systems = useQuery(api.knowledge.systems);
  const positions = useQuery(api.knowledge.positions);
  const [term, setTerm] = useState("");

  const selectedSlug = params.get("article");
  const selected = articles?.find((a) => a.slug === selectedSlug) ?? articles?.[0];
  const article = useQuery(
    api.knowledge.article,
    selected ? { slug: selected.slug } : "skip",
  );

  const grouped = useMemo(() => {
    const list = (articles ?? []).filter((a) =>
      term.trim()
        ? `${a.title} ${a.summary} ${a.section}`
            .toLowerCase()
            .includes(term.trim().toLowerCase())
        : true,
    );
    return list.reduce<Record<string, typeof list>>((acc, a) => {
      acc[a.section] = acc[a.section] ?? [];
      acc[a.section].push(a);
      return acc;
    }, {});
  }, [articles, term]);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Module 09 · Organisational knowledge base"
        title="How The Gathering & Co. works"
        description="Readable institutional guidance on the organisation, its structure, systems, procedures and operating principles. Unlike the document library, the knowledge base is structured for reading rather than record-keeping."
        actions={
          <Button asChild className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
            <Link to="/assistant">
              <Sparkles className="mr-2 size-3.5" /> Ask the repository
            </Link>
          </Button>
        }
      />

      <div className="mt-8 grid gap-9 lg:grid-cols-[280px_1fr]">
        <aside>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search guidance…"
              aria-label="Search the knowledge base"
              className="h-9 w-full border border-border bg-card pl-9 pr-3 font-sans text-sm outline-none focus:border-navy/40"
            />
          </div>

          <nav aria-label="Knowledge base sections" className="mt-5">
            {Object.entries(grouped).map(([section, items]) => (
              <div key={section} className="mb-5">
                <p className="eyebrow border-b border-border pb-2 text-navy/50">
                  {section}
                </p>
                <ul className="mt-2">
                  {items.map((item) => {
                    const active = selected?.slug === item.slug;
                    return (
                      <li key={item._id}>
                        <button
                          type="button"
                          onClick={() => setParams({ article: item.slug })}
                          className={
                            active
                              ? "flex w-full items-start gap-2 border-l-2 border-green bg-card px-3 py-2 text-left"
                              : "flex w-full items-start gap-2 border-l-2 border-transparent px-3 py-2 text-left hover:bg-card/70"
                          }
                        >
                          <BookOpen
                            className={
                              active
                                ? "mt-0.5 size-3.5 shrink-0 text-navy"
                                : "mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                            }
                          />
                          <span>
                            <span
                              className={
                                active
                                  ? "block font-display text-[0.72rem] font-semibold leading-5 text-deep-navy"
                                  : "block font-display text-[0.72rem] leading-5 text-navy/80"
                              }
                            >
                              {item.title}
                            </span>
                            <span className="mt-0.5 block text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground">
                              {item.status}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {Object.keys(grouped).length === 0 && (
              <p className="px-3 py-6 text-[0.72rem] text-muted-foreground">
                No guidance matches that search.
              </p>
            )}
          </nav>

          <div className="mt-6 border border-border bg-card p-4">
            <p className="font-display text-[0.72rem] font-semibold text-deep-navy">
              Systems access
            </p>
            <p className="mt-1 text-[0.64rem] leading-5 text-muted-foreground">
              Access to GatherOS, the website and this hub is granted by role and
              assignment — never automatically.
            </p>
            <button
              type="button"
              onClick={() => setParams({ article: "systems-and-infrastructure" })}
              className="mt-2 inline-flex items-center gap-1 font-display text-[0.62rem] font-medium text-navy hover:text-green"
            >
              Read the access guide <ArrowRight className="size-3" />
            </button>
          </div>
        </aside>

        <article className="min-w-0">
          {!article ? (
            <div className="h-64 animate-pulse border border-border bg-muted/30" />
          ) : (
            <>
              <div className="border-b border-border pb-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-[0.6rem] uppercase tracking-[0.14em] text-navy/60">
                    {article.section}
                  </span>
                  <span className="text-border">/</span>
                  <span className="font-display text-[0.6rem] uppercase tracking-[0.1em] text-muted-foreground">
                    {article.status}
                  </span>
                </div>
                <h1 className="mt-2 max-w-3xl text-[2rem] leading-tight font-semibold tracking-tight text-deep-navy sm:text-[2.4rem]">
                  {article.title}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                  {article.summary}
                </p>
                <p className="mt-3 text-[0.62rem] uppercase tracking-[0.08em] text-muted-foreground">
                  Last updated {formatDate(article.updatedAt)} · Institutional
                  guidance
                </p>
              </div>

              <div className="mt-7 max-w-3xl">
                <DocMarkdown content={article.body} />
              </div>

              {article.section === "Systems" && (
                <section className="mt-10">
                  <h2 className="eyebrow border-b border-border pb-2 text-navy/60">
                    System register
                  </h2>
                  <div className="mt-4 grid gap-px border border-border bg-border md:grid-cols-2">
                    {(systems ?? []).map((system) => (
                      <div key={system._id} className="bg-card p-5">
                        <div className="flex items-start justify-between gap-3">
                          <Building2 className="size-4 text-navy/50" />
                          <span className="border border-border bg-paper px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy/60">
                            {system.status}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-sm font-semibold text-deep-navy">
                          {system.name}
                        </h3>
                        <p className="mt-1.5 text-[0.7rem] leading-5 text-muted-foreground">
                          {system.purpose}
                        </p>
                        <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-[0.64rem]">
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted-foreground">Access</dt>
                            <dd className="text-right text-navy">{system.accessLevel}</dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted-foreground">Administrator</dt>
                            <dd className="text-right text-navy">{system.administrator}</dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted-foreground">Intended users</dt>
                            <dd className="max-w-[60%] text-right text-navy">
                              {system.intendedUsers}
                            </dd>
                          </div>
                        </dl>
                        <ul className="mt-3 flex flex-wrap gap-1">
                          {system.capabilities.slice(0, 4).map((c) => (
                            <li
                              key={c}
                              className="border border-border bg-paper px-1.5 py-0.5 text-[0.58rem] text-navy/70"
                            >
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {article.section === "Structure" && (
                <section className="mt-10">
                  <h2 className="eyebrow border-b border-border pb-2 text-navy/60">
                    Functional positions
                  </h2>
                  <div className="mt-4 overflow-x-auto border-y border-border">
                    <table className="w-full min-w-[640px] text-left">
                      <thead>
                        <tr className="border-b border-border bg-card/60">
                          {["Function", "Reports to", "Holder", "Key responsibilities"].map(
                            (h) => (
                              <th
                                key={h}
                                className="px-3 py-2 font-display text-[0.55rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                              >
                                {h}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {(positions ?? []).map((position) => (
                          <tr key={position._id} className="border-b border-border">
                            <td className="px-3 py-2.5 font-display text-[0.7rem] font-medium text-navy">
                              {position.title}
                            </td>
                            <td className="px-3 py-2.5 text-[0.66rem] text-muted-foreground">
                              {position.reportsTo}
                            </td>
                            <td className="px-3 py-2.5 text-[0.64rem] text-muted-foreground">
                              {position.holder}
                            </td>
                            <td className="px-3 py-2.5 text-[0.64rem] leading-5 text-muted-foreground">
                              {position.responsibilities.join(" · ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-2 text-[0.62rem] leading-5 text-muted-foreground">
                    Positions describe functions, not appointments. Administrators
                    assign actual individuals and reporting relationships.
                  </p>
                </section>
              )}

              {article.section === "Governance" && (
                <div className="mt-8 grid gap-2 border border-border bg-card p-5 sm:grid-cols-2">
                  <Link to="/policies" className="group flex items-center justify-between gap-3 py-1">
                    <span className="font-display text-[0.74rem] font-medium text-navy">
                      Browse the policy repository
                    </span>
                    <ArrowRight className="size-3.5 text-border group-hover:text-navy" />
                  </Link>
                  <Link to="/workspace" className="group flex items-center justify-between gap-3 py-1">
                    <span className="font-display text-[0.74rem] font-medium text-navy">
                      Review your acknowledgements
                    </span>
                    <ArrowRight className="size-3.5 text-border group-hover:text-navy" />
                  </Link>
                </div>
              )}
            </>
          )}
        </article>
      </div>
    </AppShell>
  );
}
