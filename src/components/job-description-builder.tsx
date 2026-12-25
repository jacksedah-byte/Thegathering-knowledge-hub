import { useMemo, useState } from "react";
import { DownloadGate } from "@/components/download-access";
import { useNavigate } from "react-router";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { DocumentWatermark, FooterBand, LetterheadHeader } from "@/components/brand";
import { DocMarkdown } from "@/lib/doc-markdown";
import { Button } from "@/components/ui/button";
import {
  DEPARTMENTS,
  ENGAGEMENTS,
  JOB_ROLES,
  LEVELS,
  LOCATIONS,
  REPORTS_TO,
  buildJobDescription,
  draftForRole,
  draftForTitle,
  jobDocumentTitle,
  roleForTitle,
  today,
  type JobDraft,
  type JobLayout,
} from "@/lib/job-descriptions";
import { FileStack, Printer, RotateCcw } from "lucide-react";

/**
 * Job description builder for the Templates board. Type or choose a role and
 * every field fills from the role library; a new role title takes the closest
 * role family, so the preview and the saved text update as you type. The sheet
 * uses the same letterhead, colours and type as every other record in the Hub.
 */
export function JobDescriptionBuilder() {
  const [draft, setDraft] = useState<JobDraft>(() => ({
    ...draftForRole("legal-counsel"),
    person: "",
    date: today(),
  }));
  const [roleText, setRoleText] = useState(JOB_ROLES[0].title);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const create = useMutation(api.documents.create);

  const markdown = useMemo(() => buildJobDescription(draft), [draft]);
  const match = useMemo(() => roleForTitle(roleText), [roleText]);

  function patch<K extends keyof JobDraft>(key: K, value: JobDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function changeRole(value: string) {
    setRoleText(value);
    const typed = value.replace(/\s+/g, " ").trim();
    if (!typed) return;
    const next = draftForTitle(typed);
    setDraft((d) => ({
      ...d,
      roleKey: next.roleKey,
      title: next.title,
      department: next.department,
      reportsTo: next.reportsTo,
      level: next.level,
      engagement: next.engagement,
      hours: next.hours,
      location: next.location,
    }));
  }

  function reset() {
    setDraft({ ...draftForRole(draft.roleKey), person: "", date: today() });
    setRoleText(match.role.title);
  }

  async function save() {
    if (!draft.title.trim()) {
      toast.error("Choose a role or type a job title first.");
      return;
    }
    setSaving(true);
    try {
      const result = await create({
        title: jobDocumentTitle(draft),
        category: "people",
        subcategory: draft.department,
        description: `${draft.layout === "invitation" ? "Role invitation" : "Role description"} for the ${draft.title} role, reporting to the ${draft.reportsTo}, built in the Templates board.`,
        content: markdown,
        classification: "internal",
        requiresAck: false,
        tags: ["job description", "role", draft.roleKey, draft.layout],
      });
      toast.success(`Saved as ${result.ref}. Open the record to send it or download the DOCX.`);
      navigate(`/documents/${result.documentId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the draft.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8 border border-border bg-card" aria-labelledby="jd-builder-title">
      <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-navy/55">Job description builder</p>
          <h2 id="jd-builder-title" className="mt-1 font-display text-lg font-semibold text-deep-navy">
            Write a job description
          </h2>
          <p className="mt-1 max-w-2xl text-[0.72rem] leading-5 text-muted-foreground">
            Type the role you are about to send out, such as “Graphics Lead”. The title and the
            role content update automatically as you type. Change any field and the sheet follows.
            Save it to the Hub to send it, download the branded DOCX, or print it as a PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <Button variant="outline" className="rounded-none" onClick={reset} disabled={saving}>
            <RotateCcw className="mr-2 size-3.5" /> Reset fields
          </Button>
          <DownloadGate label="Request print access" className="h-9 px-3">
            <Button variant="outline" className="rounded-none" onClick={() => window.print()} disabled={saving}>
              <Printer className="mr-2 size-3.5" /> Print or save as PDF
            </Button>
          </DownloadGate>
          <Button
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={save}
            disabled={saving}
          >
            <FileStack className="mr-2 size-3.5" /> {saving ? "Saving…" : "Save to the Hub"}
          </Button>
        </div>
      </div>

      <div className="grid gap-px bg-border lg:grid-cols-[380px_1fr]">
        <div className="space-y-5 bg-card p-5 no-print">
          <Field label="Role to describe" hint="Type a role, or choose one from the list.">
            <TextInput
              value={roleText}
              onChange={changeRole}
              list="job-role-options"
              placeholder="e.g. Graphics Lead"
            />
            <datalist id="job-role-options">
              {JOB_ROLES.map((r) => (
                <option key={r.key} value={r.title} />
              ))}
            </datalist>
            {roleText.trim() && (
              <span className="mt-1.5 block text-[0.62rem] leading-4 text-muted-foreground">
                {match.exact
                  ? `Matched to “${match.role.title}” in the role library.`
                  : `Closest role family: “${match.role.title}”. The sheet uses this content with your title. Edit any field to adjust it.`}
              </span>
            )}
          </Field>

          <Field label="Template" hint="Who the sheet is for.">
            <Select
              value={draft.layout}
              onChange={(v) => patch("layout", v as JobLayout)}
            >
              <option value="invitation">Role invitation — for the candidate</option>
              <option value="description">Role description — internal record</option>
            </Select>
          </Field>

          <Field label={draft.layout === "invitation" ? "Person's name" : "Role holder (optional)"}>
            <TextInput
              value={draft.person}
              onChange={(v) => patch("person", v)}
              placeholder="e.g. Michelle Ombui"
            />
          </Field>

          <Field label="Job title" hint="Shown on the document. It follows the role you type until you edit it.">
            <TextInput value={draft.title} onChange={(v) => patch("title", v)} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Department">
              <Select value={draft.department} onChange={(v) => patch("department", v)}>
                {[draft.department, ...DEPARTMENTS.filter((d) => d !== draft.department)].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reports to">
              <Select value={draft.reportsTo} onChange={(v) => patch("reportsTo", v)}>
                {[draft.reportsTo, ...REPORTS_TO.filter((r) => r !== draft.reportsTo)].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Level">
              <Select value={draft.level} onChange={(v) => patch("level", v)}>
                {[draft.level, ...LEVELS.filter((l) => l !== draft.level)].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Engagement">
              <Select value={draft.engagement} onChange={(v) => patch("engagement", v)}>
                {[draft.engagement, ...ENGAGEMENTS.filter((e) => e !== draft.engagement)].map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Time commitment">
            <TextInput value={draft.hours} onChange={(v) => patch("hours", v)} />
          </Field>

          <Field label="Location">
            <Select value={draft.location} onChange={(v) => patch("location", v)}>
              {[draft.location, ...LOCATIONS.filter((l) => l !== draft.location)].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Prepared by">
              <TextInput value={draft.preparedBy} onChange={(v) => patch("preparedBy", v)} />
            </Field>
            <Field label="Date">
              <TextInput type="date" value={draft.date} onChange={(v) => patch("date", v)} />
            </Field>
          </div>

          <fieldset className="border-t border-border pt-4">
            <legend className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-navy/60">
              Sections to include
            </legend>
            <div className="mt-3 space-y-2">
              <Toggle label="About the organisation" checked={draft.includeAbout} onChange={(v) => patch("includeAbout", v)} />
              <Toggle label="Scope of work and job description" checked={draft.includeScope} onChange={(v) => patch("includeScope", v)} />
              <Toggle label="Boundaries of the role" checked={draft.includeBoundaries} onChange={(v) => patch("includeBoundaries", v)} />
              <Toggle label="First 90 days" checked={draft.includeFirst90} onChange={(v) => patch("includeFirst90", v)} />
              <Toggle label="What you would gain" checked={draft.includeGain} onChange={(v) => patch("includeGain", v)} />
            </div>
          </fieldset>
        </div>

        <div className="bg-muted/40 p-4 sm:p-6">
          <p className="mb-3 font-display text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-navy/50 no-print">
            Preview · A4
          </p>
          <div className="jd-print print-sheet relative mx-auto w-full max-w-[820px] overflow-hidden border border-border bg-white shadow-sm">
            <DocumentWatermark className="left-1/2 top-40 w-[55%] -translate-x-1/2 opacity-50" />
            <LetterheadHeader />
            <div className="document-prose relative px-6 py-8 sm:px-9">
              <DocMarkdown content={markdown} />
            </div>
            <FooterBand
              label={draft.layout === "invitation" ? "Role invitation" : "Role description"}
              right={`${draft.department} · ${new Date(`${draft.date}T12:00:00`).getFullYear() || ""}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block font-display text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-navy/60">
        {label}
      </span>
      {hint && <span className="mt-0.5 block text-[0.62rem] text-muted-foreground">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full cursor-pointer border border-border bg-card px-2 font-sans text-[0.78rem] text-ink outline-none focus:border-navy/40"
    >
      {children}
    </select>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  list,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  list?: string;
}) {
  return (
    <input
      type={type}
      list={list}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full border border-border bg-card px-2 font-sans text-[0.78rem] text-ink outline-none focus:border-navy/40"
    />
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[0.74rem] text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 cursor-pointer accent-[#1A8F52]"
      />
      {label}
    </label>
  );
}
