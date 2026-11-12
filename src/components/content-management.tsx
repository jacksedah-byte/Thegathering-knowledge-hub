import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookOpen, Briefcase, Plus } from "lucide-react";

type ArticleRow = {
  _id: Id<"knowledgeArticles">;
  section: string;
  title: string;
  summary: string;
  body: string;
  status: string;
  order: number;
};

type PositionRow = {
  _id: Id<"positions">;
  title: string;
  reportsTo: string;
  holder: string;
  responsibilities: string[];
  category: string;
  order: number;
};

type ArticleDraft = {
  id?: Id<"knowledgeArticles">;
  section: string;
  title: string;
  summary: string;
  body: string;
  status: string;
  order: string;
};

type PositionDraft = {
  id?: Id<"positions">;
  title: string;
  reportsTo: string;
  holder: string;
  responsibilities: string;
  category: string;
  order: string;
};

const ARTICLE_SECTIONS = [
  "About The Gathering & Co.",
  "How We Work",
  "Organisational Structure",
  "Our Systems",
  "Standard Operating Procedures",
  "Guidance",
];

export function ContentManagement({
  articles,
  positions,
}: {
  articles: ArticleRow[];
  positions: PositionRow[];
}) {
  const [articleDraft, setArticleDraft] = useState<ArticleDraft | null>(null);
  const [positionDraft, setPositionDraft] = useState<PositionDraft | null>(null);

  const nextArticleOrder =
    articles.reduce((max, article) => Math.max(max, article.order), 0) + 10;
  const nextPositionOrder =
    positions.reduce((max, position) => Math.max(max, position.order), 0) + 10;

  return (
    <div className="grid gap-9 lg:grid-cols-2">
      <section>
        <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-navy/50" />
            <h2 className="font-display text-sm font-semibold text-deep-navy">
              Knowledge Base articles
            </h2>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="rounded-none text-[0.66rem]"
            onClick={() =>
              setArticleDraft({
                section: ARTICLE_SECTIONS[0],
                title: "",
                summary: "",
                body: "",
                status: "Draft",
                order: String(nextArticleOrder),
              })
            }
          >
            <Plus className="mr-1.5 size-3" /> New article
          </Button>
        </div>
        <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
          Knowledge articles are structured guidance, distinct from controlled
          documents. Draft articles are visible to signed-in members and are
          labelled as drafts.
        </p>
        <ul className="mt-3 border-t border-border">
          {articles.map((article) => (
            <li
              key={article._id}
              className="flex items-start justify-between gap-3 border-b border-border py-3"
            >
              <div className="min-w-0">
                <p className="font-display text-[0.75rem] font-semibold text-deep-navy">
                  {article.title}
                </p>
                <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                  {article.section} · {article.status} · order {article.order}
                </p>
                <p className="mt-1 line-clamp-2 text-[0.64rem] leading-5 text-muted-foreground">
                  {article.summary}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 rounded-none text-[0.62rem]"
                onClick={() =>
                  setArticleDraft({
                    id: article._id,
                    section: article.section,
                    title: article.title,
                    summary: article.summary,
                    body: article.body,
                    status: article.status,
                    order: String(article.order),
                  })
                }
              >
                Edit
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <Briefcase className="size-4 text-navy/50" />
            <h2 className="font-display text-sm font-semibold text-deep-navy">
              Organisational structure
            </h2>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="rounded-none text-[0.66rem]"
            onClick={() =>
              setPositionDraft({
                title: "",
                reportsTo: "",
                holder: "",
                responsibilities: "",
                category: "Operations",
                order: String(nextPositionOrder),
              })
            }
          >
            <Plus className="mr-1.5 size-3" /> New position
          </Button>
        </div>
        <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
          These are functional positions, not confirmation of an appointment.
          Leave the holder blank where no appointment has been confirmed.
        </p>
        <ul className="mt-3 border-t border-border">
          {positions.map((position) => (
            <li
              key={position._id}
              className="flex items-start justify-between gap-3 border-b border-border py-3"
            >
              <div className="min-w-0">
                <p className="font-display text-[0.75rem] font-semibold text-deep-navy">
                  {position.title}
                </p>
                <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                  {position.holder} · reports to {position.reportsTo}
                </p>
                <p className="mt-1 line-clamp-2 text-[0.64rem] leading-5 text-muted-foreground">
                  {position.responsibilities.join(" · ")}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 rounded-none text-[0.62rem]"
                onClick={() =>
                  setPositionDraft({
                    id: position._id,
                    title: position.title,
                    reportsTo: position.reportsTo,
                    holder: position.holder,
                    responsibilities: position.responsibilities.join("\n"),
                    category: position.category,
                    order: String(position.order),
                  })
                }
              >
                Edit
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <ArticleDialog draft={articleDraft} onClose={() => setArticleDraft(null)} />
      <PositionDialog
        draft={positionDraft}
        onClose={() => setPositionDraft(null)}
      />
    </div>
  );
}

function ArticleDialog({
  draft,
  onClose,
}: {
  draft: ArticleDraft | null;
  onClose: () => void;
}) {
  const save = useMutation(api.admin.saveKnowledgeArticle);
  const [value, setValue] = useState<ArticleDraft | null>(draft);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setValue(draft);
  }, [draft]);

  if (!draft || !value) return null;

  function field(key: keyof ArticleDraft, next: string) {
    setValue((prev) => (prev ? { ...prev, [key]: next } : prev));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto border-border bg-card">
        <DialogTitle className="font-display text-lg font-semibold text-deep-navy">
          {draft.id ? "Edit knowledge article" : "New knowledge article"}
        </DialogTitle>
        <DialogDescription className="text-[0.7rem] leading-5 text-muted-foreground">
          Articles support operational guidance. Do not use them to record an
          approval or present a draft policy as adopted.
        </DialogDescription>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            try {
              await save({
                id: value.id,
                section: value.section,
                title: value.title,
                summary: value.summary,
                body: value.body,
                status: value.status,
                order: Number(value.order) || 0,
              });
              toast.success("Knowledge article saved.");
              onClose();
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "Article could not be saved.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label className="eyebrow text-navy/60">Section</Label>
              <select
                value={value.section}
                onChange={(event) => field("section", event.target.value)}
                className="mt-1.5 h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {ARTICLE_SECTIONS.map((section) => (
                  <option key={section}>{section}</option>
                ))}
              </select>
            </div>
            <div>
              <Label className="eyebrow text-navy/60">Status</Label>
              <select
                value={value.status}
                onChange={(event) => field("status", event.target.value)}
                className="mt-1.5 h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {["Published", "Draft", "Review required"].map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label className="eyebrow text-navy/60">Title</Label>
            <Input
              required
              value={value.title}
              onChange={(event) => field("title", event.target.value)}
              className="mt-1.5 rounded-none"
            />
          </div>
          <div>
            <Label className="eyebrow text-navy/60">Summary</Label>
            <Textarea
              required
              rows={2}
              value={value.summary}
              onChange={(event) => field("summary", event.target.value)}
              className="mt-1.5 rounded-none"
            />
          </div>
          <div>
            <Label className="eyebrow text-navy/60">Body (markdown)</Label>
            <Textarea
              required
              rows={12}
              value={value.body}
              onChange={(event) => field("body", event.target.value)}
              className="mt-1.5 rounded-none font-mono text-[0.72rem]"
            />
          </div>
          <div>
            <Label className="eyebrow text-navy/60">Display order</Label>
            <Input
              type="number"
              value={value.order}
              onChange={(event) => field("order", event.target.value)}
              className="mt-1.5 w-32 rounded-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" className="rounded-none" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.68rem] text-paper hover:bg-navy"
            >
              {busy ? "Saving…" : "Save article"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PositionDialog({
  draft,
  onClose,
}: {
  draft: PositionDraft | null;
  onClose: () => void;
}) {
  const save = useMutation(api.admin.savePosition);
  const [value, setValue] = useState<PositionDraft | null>(draft);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setValue(draft);
  }, [draft]);

  if (!draft || !value) return null;

  function field(key: keyof PositionDraft, next: string) {
    setValue((prev) => (prev ? { ...prev, [key]: next } : prev));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto border-border bg-card">
        <DialogTitle className="font-display text-lg font-semibold text-deep-navy">
          {draft.id ? "Edit position" : "New functional position"}
        </DialogTitle>
        <DialogDescription className="text-[0.7rem] leading-5 text-muted-foreground">
          Record a role in the operating structure. This does not appoint anyone
          or create an employment relationship.
        </DialogDescription>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            try {
              await save({
                id: value.id,
                title: value.title,
                reportsTo: value.reportsTo,
                holder: value.holder,
                responsibilities: value.responsibilities
                  .split("\n")
                  .map((item) => item.trim())
                  .filter(Boolean),
                category: value.category,
                order: Number(value.order) || 0,
              });
              toast.success("Position saved.");
              onClose();
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "Position could not be saved.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <Label className="eyebrow text-navy/60">Position title</Label>
            <Input
              required
              value={value.title}
              onChange={(event) => field("title", event.target.value)}
              className="mt-1.5 rounded-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label className="eyebrow text-navy/60">Holder</Label>
              <Input
                value={value.holder}
                onChange={(event) => field("holder", event.target.value)}
                placeholder="Vacant"
                className="mt-1.5 rounded-none"
              />
            </div>
            <div>
              <Label className="eyebrow text-navy/60">Reports to</Label>
              <Input
                value={value.reportsTo}
                onChange={(event) => field("reportsTo", event.target.value)}
                className="mt-1.5 rounded-none"
              />
            </div>
            <div>
              <Label className="eyebrow text-navy/60">Function</Label>
              <Input
                value={value.category}
                onChange={(event) => field("category", event.target.value)}
                className="mt-1.5 rounded-none"
              />
            </div>
            <div>
              <Label className="eyebrow text-navy/60">Display order</Label>
              <Input
                type="number"
                value={value.order}
                onChange={(event) => field("order", event.target.value)}
                className="mt-1.5 rounded-none"
              />
            </div>
          </div>
          <div>
            <Label className="eyebrow text-navy/60">
              Responsibilities (one per line)
            </Label>
            <Textarea
              rows={6}
              value={value.responsibilities}
              onChange={(event) => field("responsibilities", event.target.value)}
              className="mt-1.5 rounded-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" className="rounded-none" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.68rem] text-paper hover:bg-navy"
            >
              {busy ? "Saving…" : "Save position"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
