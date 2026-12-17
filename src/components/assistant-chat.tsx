/**
 * The knowledge assistant as a chat button at the bottom right of the Hub.
 * It opens a dialog where anyone signed in can ask questions and read grounded
 * answers (same records and role limits as the Assistant page).
 */
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DocMarkdown } from "@/lib/doc-markdown";
import type { AssistantResult } from "@/lib/types";
import { BookOpen, FileText, MessageCircle, Send, Sparkles, Trash2 } from "lucide-react";

const SUGGESTIONS = [
  "What is our current Rules of Engagement?",
  "What is the process for submitting an expense claim?",
  "Which policies require acknowledgement?",
  "What documents are needed to start a new event?",
];

type Turn = { id: number; q: string; result?: AssistantResult; error?: string };

export function AssistantChat() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const askAssistant = useAction(api.assistant.ask);

  const hidden = !user || user.role === "partner" || location.pathname === "/assistant";

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [turns, busy, open]);

  async function send(value: string) {
    const trimmed = value.trim();
    if (!trimmed || busy) return;
    const id = Date.now();
    setTurns((t) => [...t, { id, q: trimmed }]);
    setInput("");
    setBusy(true);
    try {
      const result = await askAssistant({ question: trimmed });
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, result } : x)));
    } catch {
      setTurns((t) =>
        t.map((x) =>
          x.id === id
            ? { ...x, error: "The assistant could not answer. Check your connection, then ask again." }
            : x,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  if (hidden) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-tour="assistant"
        aria-label="Open the knowledge assistant chat"
        className="no-print fixed bottom-[calc(4.85rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2 rounded-full border border-[#33CC7A]/50 bg-[#112236] px-4 py-3 font-display text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-[#FAF5F0] shadow-[0_18px_40px_-16px_rgba(17,34,54,0.8)] transition-colors duration-200 hover:bg-[#1F3954] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#33CC7A] focus-visible:ring-offset-2 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 sm:right-6 lg:bottom-6"
      >
        <MessageCircle className="size-4 text-[#33CC7A]" aria-hidden="true" />
        Ask the Hub
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bottom-[calc(4.85rem+env(safe-area-inset-bottom))] right-4 left-auto top-auto flex h-[min(620px,calc(100dvh-9rem))] w-[min(440px,calc(100vw-1.5rem))] max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-border bg-card p-0 sm:right-6 lg:bottom-6">
          <div className="flex items-center gap-2.5 border-b border-border bg-[#112236] px-4 py-3 pr-12 text-[#FAF5F0]">
            <span className="flex size-8 shrink-0 items-center justify-center border border-[#33CC7A]/40 bg-[#33CC7A]/10">
              <Sparkles className="size-4 text-[#33CC7A]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <DialogTitle className="font-display text-[0.82rem] font-bold leading-tight text-[#FAF5F0]">
                Ask the Hub
              </DialogTitle>
              <p className="mt-0.5 truncate text-[0.6rem] text-[#FAF5F0]/60">
                Answers from the records you may read
              </p>
            </div>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTurns([]);
                  setInput("");
                }}
                className="flex items-center gap-1 border border-[#FAF5F0]/20 px-2 py-1 font-display text-[0.54rem] font-semibold uppercase tracking-[0.08em] text-[#FAF5F0]/75 transition-colors hover:border-[#33CC7A]/60 hover:text-[#FAF5F0]"
              >
                <Trash2 className="size-3" aria-hidden="true" /> Clear
              </button>
            )}
          </div>

          <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {turns.length === 0 && (
              <div>
                <p className="text-[0.74rem] font-semibold text-deep-navy">Ask a question in plain words.</p>
                <p className="mt-1 text-[0.66rem] leading-5 text-muted-foreground">
                  The assistant answers only from the documents, policies and knowledge articles your role may read. It cites its sources and says when the repository has no answer.
                </p>
                <div className="mt-3 grid gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="border border-border bg-paper px-3 py-2 text-left text-[0.68rem] leading-5 text-navy transition-colors hover:border-navy/30 hover:bg-card"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((turn) => (
              <div key={turn.id} className="space-y-2">
                <div className="flex justify-end">
                  <div className="max-w-[88%] bg-deep-navy px-3.5 py-2.5 text-paper">
                    <p className="text-[0.72rem] leading-5">{turn.q}</p>
                  </div>
                </div>
                <div className="border border-border bg-paper px-3.5 py-3">
                  {turn.result ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="size-3 text-navy dark:text-green" aria-hidden="true" />
                        <p className="font-display text-[0.56rem] font-semibold uppercase tracking-[0.1em] text-navy dark:text-green">
                          Answer · {turn.result.mode === "gemini" ? "Gemini" : "retrieval"}
                        </p>
                      </div>
                      <div className="mt-2 text-[0.72rem] leading-5">
                        <DocMarkdown content={turn.result.answer} />
                      </div>
                      {turn.result.sources.length > 0 && (
                        <div className="mt-3 border-t border-border pt-2">
                          <p className="font-display text-[0.54rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            Sources
                          </p>
                          <ul className="mt-1.5 space-y-1">
                            {turn.result.sources.map((source) => (
                              <li key={`${source.type}-${source.id}`}>
                                <Link
                                  to={source.link}
                                  onClick={() => setOpen(false)}
                                  className="flex items-start gap-2 text-[0.66rem] leading-5 text-navy underline underline-offset-2 hover:text-green-dark dark:text-green"
                                >
                                  {source.type === "knowledge" ? (
                                    <BookOpen className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                                  ) : (
                                    <FileText className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                                  )}
                                  <span className="min-w-0">{source.title}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  ) : turn.error ? (
                    <p className="text-[0.68rem] leading-5 text-red-700 dark:text-red-300">{turn.error}</p>
                  ) : (
                    <p className="text-[0.68rem] text-muted-foreground">Reading the records…</p>
                  )}
                </div>
              </div>
            ))}
            {busy && turns[turns.length - 1]?.result && (
              <p className="text-[0.62rem] text-muted-foreground">Reading the records…</p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="border-t border-border bg-card p-3"
          >
            <label htmlFor="assistant-chat-input" className="sr-only">
              Ask the knowledge assistant
            </label>
            <Textarea
              id="assistant-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              rows={2}
              placeholder="Ask about a policy, process, document or agreement…"
              className="resize-none rounded-none border-border bg-paper text-[0.72rem] shadow-none focus-visible:ring-0"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[0.56rem] leading-4 text-muted-foreground">
                A draft answer. Always check the cited source.
              </p>
              <Button
                type="submit"
                size="sm"
                disabled={!input.trim() || busy}
                className="rounded-none bg-deep-navy font-display text-[0.62rem] font-semibold uppercase tracking-[0.06em] text-paper hover:bg-navy"
              >
                Ask <Send className="ml-1.5 size-3" aria-hidden="true" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
