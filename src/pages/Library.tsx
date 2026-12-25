/** The library by file type and by purpose, with packs that can be sent to one person. */
import { useDownloadChecker, useRecordDownload } from "@/components/download-access";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FORMATS, STAGES, STAGE_BY_KEY } from "@/lib/stages";
import { ROLE_PACKS, ROLE_PACK_BY_KEY } from "@/lib/role-packs";
import { categoryLabel, statusMeta } from "@/lib/taxonomy";
import { DocMarkdown } from "@/lib/doc-markdown";
import { cn } from "@/lib/utils";
import { BlurFade } from "@/components/velora/blur-fade";
import { Download, FileSpreadsheet, FileText, FileType2, Files, PenLine, Presentation, Search, Send, ShieldAlert, SlidersHorizontal } from "lucide-react";

type Row = {
  id: Id<"documents">;
  ref: string;
  title: string;
  description: string;
  category: string;
  status: string;
  classification: string;
  version: string;
  formats: string[];
  files: { label: string; url: string; format: string }[];
  stages: string[];
  customStages: boolean;
  needsSignature: boolean;
};

const FORMAT_ICON: Record<string, typeof FileText> = { PDF: FileText, DOCX: FileType2, PPTX: Presentation, XLSX: FileSpreadsheet, OTHER: Files };
const FORMAT_LABEL: Record<string, string> = Object.fromEntries(FORMATS.map((f) => [f.key, f.label]));

export default function LibraryPage() {
  const data = useQuery(api.docLibrary.list);
  const [view, setView] = useState<"role" | "purpose" | "format">("role");
  const [role, setRole] = useState(ROLE_PACKS[0].key);
  const [group, setGroup] = useState<string>("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [organising, setOrganising] = useState<Row | null>(null);
  const canDownload = useDownloadChecker();
  const recordFile = useRecordDownload();

  const docs = useMemo(() => (data?.documents ?? []) as Row[], [data]);
  const pack = ROLE_PACK_BY_KEY[role];
  const groups =
    view === "role"
      ? pack.steps.map((s) => ({ key: s.key, label: s.label, hint: s.hint }))
      : view === "purpose"
        ? STAGES.map((s) => ({ key: s.key, label: s.label, hint: s.short }))
        : FORMATS.map((f) => ({ key: f.key, label: f.plural, hint: f.label }));
  const inGroup = (d: Row, key: string) =>
    view === "role" ? (pack.steps.find((s) => s.key === key)?.refs.includes(d.ref) ?? false) : view === "purpose" ? d.stages.includes(key) : d.formats.includes(key);
  const packRows = docs.filter((d) => pack.steps.some((s) => s.refs.includes(d.ref)));
  const term = q.trim().toLowerCase();
  const matches = (d: Row) => !term || d.title.toLowerCase().includes(term) || d.ref.toLowerCase().includes(term) || d.description.toLowerCase().includes(term);
  const shown = groups.filter((g) => group === "all" || g.key === group);
  const pickedRows = docs.filter((d) => picked.has(d.id));
  const stage = view === "purpose" && group !== "all" ? STAGE_BY_KEY[group] : undefined;

  function toggle(id: string) {
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Document library"
        title="Library"
        description="Choose a role to see only the documents that role receives, or browse everything by purpose or file type. Tick the documents you need and send them to one person together; each opens through its own private link that expires."
      />

      <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex border border-border" role="tablist" aria-label="Group the library by">
          {([["role", "By role"], ["purpose", "By purpose"], ["format", "By file type"]] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              onClick={() => { setView(key); setGroup("all"); }}
              className={cn("cursor-pointer px-4 py-2 font-display text-[0.72rem] font-semibold", view === key ? "bg-navy text-paper" : "bg-card text-navy hover:bg-muted")}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or reference" aria-label="Search the library" className="h-10 rounded-none pl-9" />
        </div>
      </div>

      {view === "role" && (
        <div className="mt-5 border border-border border-t-[3px] border-t-green bg-card p-4">
          <label htmlFor="role-pick" className="eyebrow text-navy/60">Who are you sending to?</label>
          <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <select id="role-pick" value={role} onChange={(e) => { setRole(e.target.value); setGroup("all"); setPicked(new Set()); }} className="h-11 w-full border border-input bg-paper px-3 font-display text-[0.86rem] font-semibold text-navy lg:w-[26rem]">
              {[...new Set(ROLE_PACKS.map((p) => p.group))].map((g) => (
                <optgroup key={g} label={g}>
                  {ROLE_PACKS.filter((p) => p.group === g).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                </optgroup>
              ))}
            </select>
            {data?.canSend && (
              <Button variant="outline" className="h-10 cursor-pointer rounded-none border-navy text-[0.7rem] font-semibold text-navy hover:bg-navy hover:text-paper" onClick={() => setPicked(new Set(packRows.map((d) => d.id)))}>
                Select all {packRows.length} for this role
              </Button>
            )}
          </div>
          <p className="mt-3 text-[0.74rem] leading-5 text-muted-foreground">
            <span className="font-semibold text-navy">{pack.label}.</span> {pack.summary} The documents below are in the order you send them: introduce, appoint and sign, onboard, then the working documents for the role.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {[{ key: "all", label: view === "role" ? "Whole pack" : "Everything", hint: "" }, ...groups].map((g) => {
          const n = g.key === "all" ? (view === "role" ? packRows.length : docs.length) : docs.filter((d) => inGroup(d, g.key)).length;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => setGroup(g.key)}
              aria-pressed={group === g.key}
              className={cn("cursor-pointer border px-3 py-1.5 font-display text-[0.68rem] font-semibold transition-colors", group === g.key ? "border-navy bg-navy text-paper" : "border-border bg-card text-navy hover:border-navy")}
            >
              {g.label} <span className={group === g.key ? "text-paper/70" : "text-muted-foreground"}>{n}</span>
            </button>
          );
        })}
      </div>

      {data === undefined ? (
        <div className="mt-8 h-40 animate-pulse bg-muted/40" />
      ) : (
        <div className="mt-8 space-y-10 pb-28">
          {shown.map((g, groupIndex) => {
            const rows = docs.filter((d) => inGroup(d, g.key) && matches(d));
            if (rows.length === 0) return null;
            const s = view === "purpose" ? STAGE_BY_KEY[g.key] : view === "role" ? pack.steps.find((step) => step.key === g.key) : undefined;
            const allPicked = rows.every((d) => picked.has(d.id));
            return (
              <BlurFade key={g.key} inView delay={Math.min(groupIndex, 6) * 0.05}>
              <section aria-labelledby={`group-${g.key}`}>
                <div className="group/head relative flex flex-col gap-2 border-b-2 border-navy pb-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="eyebrow text-green-dark">{g.hint}</p>
                    <h2 id={`group-${g.key}`} className="mt-1 font-display text-lg font-bold text-deep-navy">{g.label} <span className="text-[0.8rem] font-semibold text-muted-foreground">{rows.length}</span></h2>
                    {s && <p className="mt-1 max-w-2xl text-[0.74rem] leading-5 text-muted-foreground">{s.description}</p>}
                  </div>
                  {data?.canSend && (
                    <Button
                      variant="outline"
                      className="h-8 cursor-pointer rounded-none border-navy text-[0.66rem] font-semibold text-navy hover:bg-navy hover:text-paper"
                      onClick={() => setPicked((p) => { const next = new Set(p); for (const d of rows) { if (allPicked) next.delete(d.id); else next.add(d.id); } return next; })}
                    >
                      {allPicked ? "Clear these" : `Select all ${rows.length}`}
                    </Button>
                  )}
                  <span aria-hidden className="absolute -bottom-[2px] left-0 h-[2px] w-0 bg-green transition-all duration-500 ease-out group-hover/head:w-28" />
                </div>
                <ul className="divide-y divide-border border-x border-b border-border bg-card">
                  {rows.map((d, index) => (
                    <li
                      key={d.id}
                      style={{ animationDelay: `${Math.min(index, 12) * 0.03}s` }}
                      className={cn("hub-row-in flex flex-col gap-3 px-4 py-3.5 transition-colors duration-200 hover:bg-paper/60 lg:flex-row lg:items-center", picked.has(d.id) && "bg-[#33CC7A]/[0.07] hover:bg-[#33CC7A]/[0.09]")}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {data?.canSend && (
                          <input type="checkbox" checked={picked.has(d.id)} onChange={() => toggle(d.id)} aria-label={`Select ${d.title}`} className="mt-1 size-4 shrink-0 cursor-pointer accent-[#1F3954]" />
                        )}
                        <div className="min-w-0">
                          <Link to={`/documents/${d.id}`} className="font-display text-[0.84rem] font-semibold text-deep-navy underline-offset-4 hover:underline">{d.title}</Link>
                          <p className="mt-0.5 text-[0.66rem] text-muted-foreground">
                            {d.ref} · v{d.version} · {categoryLabel(d.category, true)} · {statusMeta(d.status).label}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[0.72rem] leading-5 text-ink/80">{d.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {d.stages.map((key) => (
                              <span key={key} className="border border-border bg-paper px-1.5 py-0.5 text-[0.58rem] font-semibold text-navy">{STAGE_BY_KEY[key]?.label ?? key}</span>
                            ))}
                            {d.needsSignature && (
                              <span className="inline-flex items-center gap-1 border border-[#1A8F52]/40 bg-[#33CC7A]/10 px-1.5 py-0.5 text-[0.58rem] font-semibold text-[#136B3C]"><PenLine className="size-3" /> Needs a signature</span>
                            )}
                            {data?.canOrganise && (
                              <button type="button" onClick={() => setOrganising(d)} className="inline-flex cursor-pointer items-center gap-1 px-1 text-[0.6rem] font-semibold text-navy underline underline-offset-2">
                                <SlidersHorizontal className="size-3" /> Change purpose
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:max-w-[19rem] lg:justify-end">
                        {canDownload(String(d.id)) && d.files.map((f) => {
                          const Icon = FORMAT_ICON[f.format] ?? Files;
                          return (
                            <a key={f.url} href={f.url} download onClick={() => void recordFile(`${f.format} file`, d.id as Id<"documents">)} className="inline-flex h-8 items-center gap-1.5 border border-border bg-paper px-2.5 font-display text-[0.62rem] font-semibold text-navy hover:border-navy">
                              <Icon className="size-3.5" /> {FORMAT_LABEL[f.format] ?? f.format} <Download className="size-3 text-muted-foreground" />
                            </a>
                          );
                        })}
                        <Link to={`/documents/${d.id}`} className="inline-flex h-8 items-center border border-navy px-2.5 font-display text-[0.62rem] font-semibold text-navy hover:bg-navy hover:text-paper">
                          {d.needsSignature ? "Open to send for signature" : "Open"}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
              </BlurFade>
            );
          })}
          {shown.every((g) => docs.filter((d) => inGroup(d, g.key) && matches(d)).length === 0) && (
            <p className="border border-dashed border-border bg-card px-5 py-8 text-center text-[0.78rem] text-muted-foreground">No documents match. Try a different search, or choose Everything.</p>
          )}
        </div>
      )}

      {picked.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-green bg-navy px-4 py-3 text-paper shadow-lg">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[0.76rem]"><span className="font-display font-bold">{picked.size}</span> {picked.size === 1 ? "document" : "documents"} selected</p>
            <div className="flex gap-2">
              <Button variant="outline" className="h-9 cursor-pointer rounded-none border-paper/40 bg-transparent text-[0.7rem] text-paper hover:bg-paper/10 hover:text-paper" onClick={() => setPicked(new Set())}>Clear</Button>
              <Button className="h-9 cursor-pointer rounded-none bg-green font-display text-[0.72rem] font-bold text-deep-navy hover:bg-green/90" onClick={() => setSending(true)}>
                <Send className="mr-2 size-3.5" /> Send to one person
              </Button>
            </div>
          </div>
        </div>
      )}

      {sending && <SendPackDialog rows={pickedRows} purpose={stage?.key} packLabel={view === "role" ? pack.label : undefined} onClose={(sent) => { setSending(false); if (sent) setPicked(new Set()); }} />}
      {organising && <PurposeDialog row={organising} onClose={() => setOrganising(null)} />}
    </AppShell>
  );
}

function SendPackDialog({ rows, purpose, packLabel, onClose }: { rows: Row[]; purpose?: string; packLabel?: string; onClose: (sent: boolean) => void }) {
  const send = useMutation(api.sharing.sendPack);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [days, setDays] = useState(14);
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [teamPick, setTeamPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewId, setPreviewId] = useState("");
  const team = useQuery(api.sharing.teamRecipients);
  const ready = name.trim().length >= 2 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  // Shown before sending: every document with this person's details filled in.
  const preview = useQuery(
    api.sharing.previewPack,
    ready ? { documentIds: rows.map((r) => r.id), recipientName: name, recipientEmail: email } : "skip",
  );
  const previewDoc = preview?.documents.find((d) => String(d.id) === previewId) ?? preview?.documents[0];
  const afterNda = rows.filter((d) => !d.stages.some((s) => STAGE_BY_KEY[s]?.beforeNda));
  const toSign = rows.filter((d) => d.needsSignature);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="max-h-[90vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">{packLabel ? `${packLabel} pack` : purpose ? `${STAGE_BY_KEY[purpose].label} pack` : "Document pack"}</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Send {rows.length} {rows.length === 1 ? "document" : "documents"} to one person</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            They get one email from The Gathering &amp; Co. with a private link to each document. Every document is filled in with their details from when they signed; the preview below shows this before you send. Pick a team member to also update their Hub calendar, or a calendar invite is attached for anyone else. You can forward this pack to more people later from Signatures → Sent emails. Every open is recorded on the document's Sharing panel.
          </DialogDescription>
        </div>
        <form
          className="space-y-5 px-6 py-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await send({ documentIds: rows.map((r) => r.id), recipientName: name, recipientEmail: email, purpose, packLabel, message: message || undefined, days, addToCalendar });
              toast.success(`Sent ${res.sent} ${res.sent === 1 ? "document" : "documents"} to ${name}${res.calendarAdded ? " and added them to their calendar" : addToCalendar ? ", with a calendar invite attached" : ""}.`);
              onClose(true);
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not send the pack.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {(team?.length ?? 0) > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="pack-team" className="eyebrow text-navy/60">Send to a team member</Label>
              <select
                id="pack-team"
                value={teamPick}
                onChange={(e) => {
                  const id = e.target.value;
                  setTeamPick(id);
                  const m = (team ?? []).find((t) => String(t.id) === id);
                  if (m) { setName(m.name); setEmail(m.email); }
                }}
                className="h-10 w-full border border-input bg-card px-3 text-sm"
              >
                <option value="">Choose from the team (optional)</option>
                {team?.map((t) => (
                  <option key={t.id} value={String(t.id)}>{t.name} · {t.roleLabel}{t.department ? ` · ${t.department}` : ""} · {t.email}</option>
                ))}
              </select>
              <p className="text-[0.6rem] text-muted-foreground">Choosing a team member fills their name and email, puts the pack on their Hub calendar, and sends them a bell notice.</p>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pack-name" className="eyebrow text-navy/60">Their name</Label>
              <Input id="pack-name" required value={name} onChange={(e) => setName(e.target.value)} className="rounded-none" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pack-email" className="eyebrow text-navy/60">Their email</Label>
              <Input id="pack-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-none" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pack-message" className="eyebrow text-navy/60">Message (optional)</Label>
            <Textarea id="pack-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-none" placeholder="A short note that goes in the email." />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pack-days" className="eyebrow text-navy/60">Links expire after</Label>
              <select id="pack-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-10 w-full border border-input bg-card px-3 text-sm">
                {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </div>
            <label className="flex cursor-pointer items-start gap-2 self-end border border-border bg-paper px-3 py-2 text-[0.68rem] leading-5 text-navy">
              <input type="checkbox" checked={addToCalendar} onChange={(e) => setAddToCalendar(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[#1F3954]" />
              <span><b>Add to their calendar.</b> Attach a calendar invite to the email and add the pack to their Hub calendar with a reminder.</span>
            </label>
          </div>

          <div>
            <p className="eyebrow text-navy/60">In this pack</p>
            <ul className="mt-2 max-h-48 divide-y divide-border overflow-y-auto border border-border bg-paper">
              {rows.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.72rem]">
                  <span className="min-w-0 truncate text-navy"><span className="font-semibold">{d.title}</span> <span className="text-muted-foreground">· {d.ref}</span></span>
                  <span className="shrink-0 text-[0.6rem] text-muted-foreground">{d.formats.map((f) => FORMAT_LABEL[f] ?? f).join(", ")}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-navy/60">Preview with their details</p>
            {!ready ? (
              <p className="mt-2 border border-dashed border-border bg-paper px-3 py-3 text-[0.7rem] text-muted-foreground">Add their name and email to see each document filled in with their information.</p>
            ) : preview === undefined || preview === null ? (
              <p className="mt-2 text-[0.7rem] text-muted-foreground">Preparing the preview…</p>
            ) : (
              <>
                <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
                  {preview.person.signed
                    ? `Filled with what ${preview.person.name} gave when they signed${preview.person.title ? ` (${preview.person.title})` : ""}${preview.person.signedAt ? `, on ${new Date(preview.person.signedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : ""}.`
                    : `No signed document found for this email yet, so the documents use the name you typed${preview.person.name ? ` (${preview.person.name})` : ""}.`}
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-[13rem_minmax(0,1fr)]">
                  <ul className="max-h-56 divide-y divide-border overflow-y-auto border border-border bg-paper">
                    {preview.documents.map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setPreviewId(String(d.id))}
                          aria-pressed={String(previewDoc?.id) === String(d.id)}
                          className={cn("w-full cursor-pointer px-3 py-2 text-left text-[0.68rem] leading-4", String(previewDoc?.id) === String(d.id) ? "bg-navy text-paper" : "text-navy hover:bg-card")}
                        >
                          {d.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="max-h-56 overflow-y-auto border border-border bg-white px-4 py-3 text-[0.74rem]">
                    {previewDoc ? (
                      previewDoc.content ? (
                        <DocMarkdown content={previewDoc.content} />
                      ) : (
                        <p className="text-[0.7rem] text-muted-foreground">This document has no text to fill in.</p>
                      )
                    ) : null}
                  </div>
                </div>
              </>
            )}
          </div>

          {afterNda.length > 0 && (
            <div className="flex gap-2.5 border border-amber-300 bg-amber-50 p-3 text-[0.7rem] leading-5 text-amber-900">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              <p><span className="font-semibold">Check the NDA first.</span> {afterNda.length === 1 ? "One document is" : `${afterNda.length} documents are`} meant to be shared only after the NDA is signed: {afterNda.map((d) => d.title).join("; ")}.</p>
            </div>
          )}
          {toSign.length > 0 && (
            <div className="flex gap-2.5 border border-[#1A8F52]/40 bg-[#33CC7A]/10 p-3 text-[0.7rem] leading-5 text-[#136B3C]">
              <PenLine className="mt-0.5 size-4 shrink-0" />
              <p>{toSign.length === 1 ? "One document needs" : `${toSign.length} documents need`} a signature ({toSign.map((d) => d.title).join("; ")}). This pack sends a copy to read. To collect the signature, open the document and choose Send for signature.</p>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button type="submit" disabled={busy} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              <Send className="mr-2 size-3.5" /> Send the pack
            </Button>
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={() => onClose(false)}>Cancel</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PurposeDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const save = useMutation(api.docLibrary.setStages);
  const [chosen, setChosen] = useState<Set<string>>(new Set(row.stages));
  const [busy, setBusy] = useState(false);
  async function run(stages: string[]) {
    setBusy(true);
    try {
      await save({ documentId: row.id, stages });
      toast.success("Purpose updated.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg gap-0 border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">What this document is for</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{row.title}</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">Choose every purpose that applies. This decides which packs the document appears in.</DialogDescription>
        </div>
        <div className="space-y-2 px-6 py-5">
          {STAGES.map((s) => (
            <label key={s.key} className="flex cursor-pointer items-start gap-2.5 border border-border bg-paper p-3">
              <input
                type="checkbox"
                checked={chosen.has(s.key)}
                onChange={() => setChosen((c) => { const next = new Set(c); if (next.has(s.key)) next.delete(s.key); else next.add(s.key); return next; })}
                className="mt-0.5 size-4 shrink-0 accent-[#1F3954]"
              />
              <span>
                <span className="block font-display text-[0.76rem] font-semibold text-navy">{s.label}</span>
                <span className="block text-[0.66rem] leading-5 text-muted-foreground">{s.description}</span>
              </span>
            </label>
          ))}
          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row-reverse">
            <Button disabled={busy || chosen.size === 0} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy" onClick={() => run([...chosen])}>Save</Button>
            {row.customStages && <Button disabled={busy} variant="outline" className="cursor-pointer rounded-none" onClick={() => run([])}>Back to the default</Button>}
            <Button variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
