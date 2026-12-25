import { useMemo, useState } from "react";
import { DownloadGate, useRecordDownload } from "@/components/download-access";
import { useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader, SectionLabel } from "@/components/institutional";
import { DocMarkdown } from "@/lib/doc-markdown";
import { JobDescriptionBuilder } from "@/components/job-description-builder";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Download,
  FileOutput,
  FileText,
  LayoutTemplate,
  Search,
} from "lucide-react";
import type { TemplateItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const CATEGORY_ORDER = [
  "Corporate and administration",
  "Events and projects",
  "Partnerships and fundraising",
  "People and engagement",
  "Finance and procurement",
  "Communications and media",
];

export default function TemplatesPage() {
  const templates = useQuery(api.knowledge.templates, {});
  const [category, setCategory] = useState("All");
  const [term, setTerm] = useState("");
  const [preview, setPreview] = useState<TemplateItem | null>(null);

  const categories = useMemo(() => {
    const found = new Set((templates ?? []).map((t) => t.category));
    return ["All", ...CATEGORY_ORDER.filter((c) => found.has(c))];
  }, [templates]);

  const filtered = (templates ?? []).filter((t) => {
    if (category !== "All" && t.category !== category) return false;
    if (term.trim()) {
      const hay = `${t.title} ${t.description} ${t.category}`.toLowerCase();
      if (!hay.includes(term.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <AppShell>
      <PageHeader
        eyebrow="Module 10 · Templates & institutional resource centre"
        title="Templates and resources"
        description="Approved organisational templates with editable placeholders, brand application and instructions. Templates state whether legal, financial or management review is required before use."
        actions={
          <Button
            className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy"
            onClick={() => {
              document.getElementById("jd-builder-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <LayoutTemplate className="mr-2 size-4" /> Build a job description
          </Button>
        }
      />

      <JobDescriptionBuilder />

      <div className="mt-8 flex flex-col gap-3 border-y border-border bg-card/50 px-3 py-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search templates…"
            aria-label="Search templates"
            className="h-9 w-full border border-border bg-card pl-9 pr-3 font-sans text-sm outline-none focus:border-navy/40"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "border px-2.5 py-1.5 font-display text-[0.62rem] font-medium transition-colors",
                category === c
                  ? "border-deep-navy bg-deep-navy text-paper"
                  : "border-border bg-card text-muted-foreground hover:text-navy",
              )}
            >
              {c === "All" ? "All templates" : c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-[0.7rem] text-muted-foreground">
          {filtered.length} of {templates?.length ?? 0} templates
        </p>
        <p className="max-w-sm text-right text-[0.64rem] leading-4 text-muted-foreground">
          Generated drafts are saved to the document library. Output is a
          print-ready record and editable text; DOCX/XLSX file generation is not
          enabled in this installation.
        </p>
      </div>

      {!templates ? (
        <div className="mt-5 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse bg-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 border border-dashed border-border px-6 py-12 text-center">
          <LayoutTemplate className="mx-auto size-5 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">
            No templates match this filter
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Clear the search or choose another category.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((template) => (
            <button
              key={template._id}
              type="button"
              onClick={() => setPreview(template)}
              className="group flex flex-col justify-between bg-card p-5 text-left transition-colors hover:bg-paper"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <FileText className="size-4 text-navy/40" />
                  <span className="border border-border bg-paper px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy/60">
                    {template.format}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-[0.84rem] font-semibold leading-5 text-deep-navy">
                  {template.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-[0.7rem] leading-5 text-muted-foreground">
                  {template.description}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <span className="font-display text-[0.58rem] uppercase tracking-[0.08em] text-navy/50">
                  {template.category}
                </span>
                {template.requiresReview !== "None" && (
                  <span className="ml-auto inline-flex items-center gap-1 text-[0.58rem] text-ink">
                    <AlertTriangle className="size-2.5" />
                    {template.requiresReview}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <section className="mt-10 border border-border bg-card p-6">
        <SectionLabel>Template standard</SectionLabel>
        <div className="mt-4 grid gap-6 text-[0.72rem] leading-6 text-muted-foreground sm:grid-cols-3">
          <p>
            <strong className="font-display text-navy">Brand application.</strong>{" "}
            Montserrat headings, Open Sans body, the organisation's palette,
            horizontal logo and a discreet icon watermark.
          </p>
          <p>
            <strong className="font-display text-navy">Editable placeholders.</strong>{" "}
            Square brackets mark information that must be supplied by a named
            person. A placeholder must not survive into an external document.
          </p>
          <p>
            <strong className="font-display text-navy">Review requirements.</strong>{" "}
            Legal, financial and management review flags are shown on each
            template. Generation does not imply approval.
          </p>
        </div>
      </section>

      {preview && (
        <TemplatePreview
          template={preview}
          onClose={() => setPreview(null)}
        />
      )}
    </AppShell>
  );
}

function TemplatePreview({
  template,
  onClose,
}: {
  template: TemplateItem;
  onClose: () => void;
}) {
  const detail = useQuery(api.knowledge.template, { templateId: template._id });
  const generate = useMutation(api.documents.createFromTemplate);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const recordFile = useRecordDownload();

  function download() {
    const body = `# ${template.title}\n\n${detail?.body ?? template.description}`;
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded as editable text.");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-3xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">
            {template.category} · {template.format}
          </p>
          <DialogTitle className="mt-1 text-xl font-semibold text-deep-navy">
            {template.title}
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-xs leading-5 text-muted-foreground">
            {template.description}
          </DialogDescription>
          {template.requiresReview !== "None" && (
            <p className="mt-3 inline-flex items-center gap-1.5 border border-chart-3/40 bg-chart-3/10 px-2 py-1 text-[0.64rem] text-ink">
              <AlertTriangle className="size-3" /> Requires {template.requiresReview.toLowerCase()} before use.
            </p>
          )}
        </div>
        <div className="px-6 py-6">
          {detail ? (
            <DocMarkdown content={detail.body} />
          ) : (
            <p className="text-xs text-muted-foreground">Loading template…</p>
          )}
        </div>
        <div className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-card px-6 py-4 sm:flex-row sm:justify-end">
          <DownloadGate title={template.title} className="h-9 px-3">
            <Button variant="outline" className="rounded-none" onClick={async () => { if (await recordFile(`Template: ${template.title}`)) download(); }}>
              <Download className="mr-2 size-3.5" /> Download text
            </Button>
          </DownloadGate>
          <Button
            disabled={busy}
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={async () => {
              setBusy(true);
              try {
                const result = await generate({ templateId: template._id });
                toast.success(`Draft ${result.ref} generated from the template.`);
                onClose();
                navigate(`/documents/${result.documentId}`);
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "Generation failed.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <FileOutput className="mr-2 size-3.5" /> Generate a working draft
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
