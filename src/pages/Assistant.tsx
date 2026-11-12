import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatusBadge } from "@/components/institutional";
import { DocMarkdown } from "@/lib/doc-markdown";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Info,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SUGGESTIONS = [
  "What is our current Rules of Engagement?",
  "Where can I find the company's brand guidelines?",
  "What documentation is required before a collaborator begins working?",
  "Which agreements are approaching expiry?",
  "What documents are required to initiate a new event?",
  "What is the process for submitting an expense claim?",
  "Which policies require acknowledgement?",
  "What were the lessons learned from our previous event?",
];

export default function AssistantPage() {
  const [params] = useSearchParams();
  const [input, setInput] = useState(params.get("q") ?? "");
  const [question, setQuestion] = useState(params.get("q") ?? "");

  const result = useQuery(
    api.assistant.ask,
    question.trim() ? { question } : "skip",
  );

  function ask(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    setInput(trimmed);
    setQuestion(trimmed);
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Module 07 · Knowledge retrieval"
        title="Institutional knowledge assistant"
        description="A grounded retrieval assistant. It searches only the records your role may read and cites the source. It does not approve documents, interpret unsigned agreements as binding, or make management decisions."
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {!question && (
            <div className="border border-border bg-card px-6 py-10 sm:px-9">
              <div className="flex size-11 items-center justify-center border border-border bg-paper">
                <Sparkles className="size-5 text-navy" />
              </div>
              <h2 className="mt-5 max-w-xl text-2xl font-semibold tracking-tight text-deep-navy">
                Ask the institutional repository
              </h2>
              <p className="mt-2 max-w-xl text-[0.82rem] leading-6 text-muted-foreground">
                Answers are assembled from the documents and knowledge articles
                you are authorised to read. If the repository does not contain the
                answer, the assistant says so rather than inventing policy.
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="group flex items-start justify-between gap-3 border border-border bg-paper px-4 py-3 text-left transition-colors hover:border-navy/25 hover:bg-card"
                  >
                    <span className="text-[0.72rem] leading-5 text-navy">{s}</span>
                    <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-border group-hover:text-navy" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {question && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <div className="max-w-[85%] bg-deep-navy px-5 py-3.5 text-paper">
                  <p className="eyebrow text-green">Your question</p>
                  <p className="mt-1.5 text-sm leading-6">{question}</p>
                </div>
              </div>

              <div className="border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center bg-green/15">
                      <Sparkles className="size-3.5 text-navy" />
                    </span>
                    <p className="font-display text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-navy">
                      Repository retrieval
                    </p>
                  </div>
                  <span className="font-display text-[0.58rem] uppercase tracking-[0.1em] text-muted-foreground">
                    {result ? `${result.sources.length} sources` : "Searching…"}
                  </span>
                </div>
                <div className="px-5 py-5">
                  {!result ? (
                    <p className="text-xs text-muted-foreground">
                      Retrieving authorised records…
                    </p>
                  ) : (
                    <DocMarkdown content={result.answer} />
                  )}
                </div>
                {result && result.sources.length > 0 && (
                  <div className="border-t border-border px-5 py-4">
                    <p className="eyebrow text-navy/60">Cited sources</p>
                    <ul className="mt-2 divide-y divide-border">
                      {result.sources.map((source) => (
                        <li key={`${source.type}-${source.id}`}>
                          <Link
                            to={source.link}
                            className="group flex items-start gap-3 py-2.5"
                          >
                            {source.type === "knowledge" ? (
                              <BookOpen className="mt-0.5 size-3.5 shrink-0 text-navy/50" />
                            ) : (
                              <FileText className="mt-0.5 size-3.5 shrink-0 text-navy/50" />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-[0.72rem] font-medium text-deep-navy group-hover:text-navy">
                                  {source.title}
                                </span>
                                <StatusBadge status={source.status.toLowerCase().replace(/ /g, "_")} />
                              </span>
                              <span className="mt-0.5 block font-mono text-[0.58rem] text-muted-foreground">
                                {source.reference} · {source.classification}
                              </span>
                            </span>
                            <ArrowRight className="mt-1 size-3.5 text-border group-hover:text-navy" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.slice(0, 4).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="border border-border bg-card px-3 py-1.5 text-[0.64rem] text-navy hover:border-navy/25"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="sticky bottom-4 mt-8 border border-border bg-card p-3 shadow-none"
          >
            <label htmlFor="assistant-input" className="sr-only">
              Ask the institutional repository
            </label>
            <Textarea
              id="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              rows={2}
              placeholder="Ask about a policy, process, document, agreement or piece of institutional guidance…"
              className="resize-none rounded-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-0"
            />
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-2">
              <p className="text-[0.62rem] leading-4 text-muted-foreground">
                Retrieval only. Never a substitute for the approved source.
              </p>
              <Button
                type="submit"
                size="sm"
                disabled={!input.trim()}
                className="rounded-none bg-deep-navy font-display text-[0.68rem] font-semibold text-paper hover:bg-navy"
              >
                Ask <Send className="ml-2 size-3" />
              </Button>
            </div>
          </form>
        </div>

        <aside className="space-y-6">
          <section className="border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-navy/60" />
              <h2 className="eyebrow text-navy/60">How it behaves</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-[0.68rem] leading-5 text-muted-foreground">
              <li>Only records your role may read are retrieved.</li>
              <li>Draft and unapproved material is labelled.</li>
              <li>Superseded and archived records are not used as current policy.</li>
              <li>Answers cite the source reference and link.</li>
              <li>No answer is invented when the repository is silent.</li>
            </ul>
          </section>

          <section className="border border-border bg-paper p-5">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 size-4 shrink-0 text-navy/50" />
              <div>
                <p className="font-display text-xs font-semibold text-deep-navy">
                  Assistant boundaries
                </p>
                <p className="mt-1.5 text-[0.66rem] leading-5 text-muted-foreground">
                  The assistant does not approve documents, does not interpret an
                  unsigned agreement as binding, and does not make management
                  decisions. Where a question requires judgement, it points to the
                  responsible policy or record.
                </p>
              </div>
            </div>
          </section>

          <section className="border border-border bg-card p-5">
            <p className="eyebrow text-navy/55">Access reminder</p>
            <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
              Retrieval respects document-level permissions. A restricted record
              is never used as context for an unauthorised query, even if the
              question hints at its contents.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
