import { EMPTY_SHARE, SHARE_ROLES, SharePicker, isoDay, shareCount, type ShareValue } from "@/components/share-picker";
import { useEffect, useRef, useState, lazy, Suspense, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import type { Id } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { DocumentWatermark, FooterBand, LetterheadHeader } from "@/components/brand";
import { DemoBadge, StatusBadge } from "@/components/institutional";
import { DocMarkdown } from "@/lib/doc-markdown";
import { ReaderBar, ReaderProgress } from "@/components/reader";
import { LiveDocMarkdown } from "@/components/live-doc";
import { SignOffBlock } from "@/components/sign-off";
import { DocumentSignatures, SendForSignatureDialog } from "@/components/signatures";
import { DownloadWordButton, EditorsPanel, ShareByEmailDialog } from "@/components/doc-tools";
import { DownloadGate, PrintLock, RequestDownloadButton, useDownloadAccess, useRecordDownload } from "@/components/download-access";
const RichEditor = lazy(() => import("@/components/rich-editor").then((m) => ({ default: m.RichEditor })));
const docxToMarkdown = (f: File) => import("@/components/rich-editor").then((m) => m.docxToMarkdown(f));
import { FilePreviewDialog, extractFileText, type PreviewFile } from "@/components/file-preview";
import { ContentsPanel, FavouriteButton, FillTemplateButton, SharingPanel } from "@/components/doc-extras";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Archive,
  BellRing,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  WifiOff,
  Download,
  Eye,
  FileClock,
  FileText,
  GitCompare,
  History,
  Lock,
  MessageSquare,
  Mail,
  PencilLine,
  PenLine,
  Printer,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  categoryLabel,
  formatBytes,
  formatDate,
  formatDateTime,
  relativeTime,
  folderLabel,
  folderOf,
} from "@/lib/taxonomy";
import type { DocumentDetail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getSavedDoc, removeDoc, saveDoc } from "@/lib/offline";

const CLASSIFICATION_NOTE = {
  internal: "Internal — for authorised personnel with a current engagement.",
  confidential:
    "Confidential — client, financial or engagement material. Do not circulate outside the authorised group.",
  restricted:
    "Restricted — held to a named group. Do not quote, copy or attach to email.",
};

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const documentId = id as Id<"documents">;
  const { user } = useAuth();
  const navigate = useNavigate();
  const data = useQuery(api.documents.get, { documentId });
  const signOff = useQuery(api.signOff.forDocument, { documentId });
  const fileUrl = useQuery(api.documents.fileUrl, { documentId });
  const recordAccess = useMutation(api.documents.recordAccessAttempt);
  const recordDownload = useMutation(api.documents.recordDownload);
  const downloads = useDownloadAccess(documentId);
  const recordFile = useRecordDownload();
  const recordView = useMutation(api.personal.recordView);
  const pack = useQuery(api.onboarding.pack);
  const setPackDone = useMutation(api.onboarding.setDone);
  const acknowledgeDoc = useMutation(api.documents.acknowledge);
  const [packBusy, setPackBusy] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [saved, setSaved] = useState(() => getSavedDoc(typeof id === "string" ? id : ""));

  const [tab, setTab] = useState("document");
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [preview, setPreview] = useState<PreviewFile | null>(null);
  const [readerSize, setReaderSize] = useState(1);
  const [focusMode, setFocusMode] = useState(false);
  const readingPrefs = useQuery(api.profile.me);
  const prefsApplied = useRef(false);
  const articleRef = useRef<HTMLElement | null>(null);

  // Start with the reading choices saved on the person's profile, once.
  useEffect(() => {
    if (!readingPrefs || prefsApplied.current) return;
    prefsApplied.current = true;
    const sizes: Record<string, number> = { normal: 1, large: 1.12, xlarge: 1.25 };
    setReaderSize(sizes[readingPrefs.prefs.readerSize ?? "normal"] ?? 1);
    if (readingPrefs.prefs.focus) setFocusMode(true);
  }, [readingPrefs]);
  const accessLogged = useRef(false);

  useEffect(() => {
    if (accessLogged.current) return;
    accessLogged.current = true;
    void recordAccess({ documentId }).catch(() => undefined);
    void recordView({ documentId }).catch(() => undefined);
  }, [documentId, recordAccess, recordView]);

  useEffect(() => {
    setSaved(getSavedDoc(documentId));
  }, [documentId]);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  if (data === undefined) {
    if (saved && !online) {
      return (
        <AppShell>
          <div className="mx-auto max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link to="/offline" className="inline-flex items-center gap-1.5 font-display text-[0.68rem] font-medium text-navy hover:text-green">
                <ArrowLeft className="size-3.5" /> Offline reading
              </Link>
              <span className="inline-flex items-center gap-1.5 border border-chart-3/50 bg-chart-3/10 px-2 py-1 font-display text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-ink">
                <WifiOff className="size-3" /> Offline copy
              </span>
            </div>
            <article className="mt-5 border border-border bg-card p-6 sm:p-9">
              <p className="eyebrow text-navy/55">
                {saved.classification} · {saved.ref} · v{saved.version}
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-deep-navy sm:text-3xl">{saved.title}</h1>
              <p className="mt-2 text-[0.66rem] leading-5 text-muted-foreground">
                Saved on this device {formatDateTime(saved.savedAt)}. You are offline. This is the saved copy. Open the Hub again to see the live record.
              </p>
              <div className="mt-6">
                <DocMarkdown content={saved.content} />
              </div>
            </article>
          </div>
        </AppShell>
      );
    }
    return (
      <AppShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <p className="font-display text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Retrieving authorised record…
          </p>
        </div>
      </AppShell>
    );
  }

  if (data === null) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl py-16 text-center">
          <div className="mx-auto flex size-14 items-center justify-center border border-border bg-card">
            <Lock className="size-5 text-navy/60" />
          </div>
          <p className="eyebrow mt-6 text-navy/55">Access restricted</p>
          <h1 className="mt-2 text-2xl font-semibold text-deep-navy">
            This record is not available to your role
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            The record either does not exist or is classified above your access
            level. Restricted records do not appear in search, the library or
            the knowledge assistant, and cannot be retrieved by changing the URL.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button variant="outline" className="rounded-none" onClick={() => navigate(-1)}>
              <ArrowLeft className="mr-2 size-4" /> Go back
            </Button>
            <Button
              className="rounded-none bg-deep-navy text-paper hover:bg-navy"
              onClick={() => setAccessOpen(true)}
            >
              Request access
            </Button>
          </div>
        </div>

        <Dialog open={accessOpen} onOpenChange={setAccessOpen}>
          <DialogContent className="max-w-lg border-border bg-card">
            <DialogTitle className="text-lg font-semibold text-deep-navy">
              Request access to a restricted record
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 text-muted-foreground">
              The request is logged and reviewed by a Super Administrator. If
              approved, access is extended to members with your role.
            </DialogDescription>
            <AccessRequestForm
              documentId={documentId}
              userName={user?.name ?? user?.email ?? "Member"}
              onDone={() => {
                setAccessOpen(false);
                toast.success("Access request submitted for review.");
              }}
            />
          </DialogContent>
        </Dialog>
      </AppShell>
    );
  }

  const doc = data.doc;
  const permissions = data.permissions;
  const isReadOnlyPrint = doc.status === "published" || doc.status === "approved";

  // Guided reading through the onboarding pack, when this record is part of it.
  const packItems = pack?.folders.flatMap((f) => f.items) ?? [];
  const packIndex = packItems.findIndex((i) => i._id === documentId);
  const inPack = packIndex >= 0;
  const packItem = inPack ? packItems[packIndex] : null;
  const packNext = inPack && packIndex < packItems.length - 1 ? packItems[packIndex + 1] : null;
  const packPrev = inPack && packIndex > 0 ? packItems[packIndex - 1] : null;
  const packDone = packItem ? (packItem.requiresAck ? Boolean(packItem.acknowledged) : Boolean(packItem.done)) : false;

  function handlePrint() {
    if (!downloads.allowed) {
      toast.error("Printing and Save as PDF need download access. Use Request download to ask the Super Administrator.");
      return;
    }
    window.print();
  }

  async function handleDownload() {
    const header = [
      doc.title,
      "",
      `Reference: ${doc.ref}`,
      `Collection: ${categoryLabel(doc.category)}`,
      `Classification: ${doc.classification}`,
      `Version: ${doc.version}`,
      `Owner: ${doc.owner}`,
      `Status: ${doc.status.replace(/_/g, " ")}`,
      `Review date: ${formatDate(doc.reviewDate)}`,
      "",
      "---",
      "",
    ].join("\n");
    const blob = new Blob([`${header}${doc.content}\n\nThe Gathering & Co. · ${doc.ref} · v${doc.version}\n`], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${doc.ref}-v${doc.version}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
    try {
      await recordDownload({ documentId });
      toast.success("Record downloaded with its reference and classification.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed.");
    }
  }

  return (
    <AppShell>
      <PrintLock documentId={documentId} />
      <div className="no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/documents"
            className="inline-flex items-center gap-1.5 font-display text-[0.68rem] font-medium text-navy hover:text-green"
          >
            <ArrowLeft className="size-3.5" /> Institutional library
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {doc.content && (
              <Button
                variant="outline"
                className="rounded-none border-border"
                onClick={() => {
                  if (saved) {
                    removeDoc(documentId);
                    setSaved(null);
                    toast.success("Offline copy removed from this device.");
                  } else {
                    const next = {
                      id: documentId,
                      ref: doc.ref,
                      title: doc.title,
                      version: doc.version,
                      classification: doc.classification,
                      content: doc.content ?? "",
                      savedAt: Date.now(),
                    };
                    saveDoc(next);
                    setSaved(next);
                    toast.success("Saved on this device for offline reading.");
                  }
                }}
              >
                {saved ? <BookmarkCheck className="mr-2 size-4" /> : <BookmarkPlus className="mr-2 size-4" />}
                {saved ? "Saved offline" : "Save offline"}
              </Button>
            )}
            <Button
              variant="outline"
              className="rounded-none border-border"
              onClick={() => navigate(`/assistant?q=${encodeURIComponent(doc.title)}`)}
            >
              Ask about this record
            </Button>
            <DownloadGate documentId={documentId} title={doc.ref} className="h-10 px-4 text-[0.74rem]">
              <Button
                variant="outline"
                className="rounded-none border-border"
                onClick={() => void handleDownload()}
              >
                <Download className="mr-2 size-4" /> Download record
              </Button>
              <Button
                variant="outline"
                className="rounded-none border-border"
                onClick={() => void handlePrint()}
              >
                <Printer className="mr-2 size-4" /> Print / Save PDF
              </Button>
            </DownloadGate>
          </div>
        </div>

        <header className="mt-6 border-b border-border pb-7">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
            <Link to="/documents" className="font-display text-[0.62rem] uppercase tracking-[0.12em] text-navy/60 hover:text-navy hover:underline">Documents</Link>
            <span className="text-border">/</span>
            <Link to={`/documents?folder=${folderOf(doc)}`} className="font-display text-[0.62rem] uppercase tracking-[0.12em] text-navy/60 hover:text-navy hover:underline">
              {folderLabel(folderOf(doc))}
            </Link>
            <span className="text-border">/</span>
            <span className="font-mono text-[0.68rem] text-muted-foreground" aria-current="page">{doc.ref}</span>
            <span className="text-border">·</span>
            <span className="font-display text-[0.62rem] uppercase tracking-[0.12em] text-navy/60">
              {categoryLabel(doc.category)}
            </span>
            {doc.subcategory && (
              <>
                <span className="text-border">/</span>
                <span className="font-display text-[0.62rem] uppercase tracking-[0.12em] text-navy/60">
                  {doc.subcategory}
                </span>
              </>
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl leading-tight font-semibold tracking-tight text-deep-navy sm:text-[2.3rem]">
                  {doc.title}
                </h1>
                {doc.demo && <DemoBadge />}
                <FavouriteButton documentId={documentId} />
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                {doc.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <StatusBadge status={doc.status} />
                <ClassificationBadgeInline classification={doc.classification} />
                <span className="font-display text-[0.62rem] uppercase tracking-[0.1em] text-muted-foreground">
                  Version {doc.version}
                </span>
                <span className="text-border">·</span>
                <span className="text-[0.66rem] text-muted-foreground">
                  Updated {relativeTime(doc.lastModifiedAt)} by {doc.lastModifiedBy}
                </span>
              </div>
            </div>
            <ActionBar
              data={data}
              onRevise={() => setRevisionOpen(true)}
              onDecide={() => setDecisionOpen(true)}
              documentId={documentId}
              hasFile={doc.hasFile}
            />
          </div>
        </header>

        {inPack && packItem && (
          <div className="no-print mt-6 flex flex-col gap-3 border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-[0.62rem] text-muted-foreground">
                Onboarding pack · {packIndex + 1} of {packItems.length}
                {pack?.percent !== undefined && ` · ${pack.percent}% complete`}
              </p>
              <p className="mt-0.5 font-display text-xs font-semibold text-deep-navy">{packItem.title}</p>
              <p className="mt-0.5 text-[0.66rem] text-muted-foreground">
                {packDone ? "You have read and understood this document." : "Read this document, then confirm you have understood it."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!packDone && (
                <Button
                  size="sm"
                  disabled={packBusy}
                  className="rounded-none bg-deep-navy font-display text-[0.68rem] font-semibold text-paper hover:bg-navy"
                  onClick={async () => {
                    setPackBusy(true);
                    try {
                      if (packItem.requiresAck) {
                        await acknowledgeDoc({ documentId });
                      } else {
                        await setPackDone({ ref: packItem.ref, done: true });
                      }
                      toast.success("Marked as read and understood.");
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "Could not save.");
                    } finally {
                      setPackBusy(false);
                    }
                  }}
                >
                  I have read and understood
                </Button>
              )}
              {packPrev && (
                <Button asChild size="sm" variant="outline" className="rounded-none">
                  <Link to={`/documents/${packPrev._id}`}>← Previous</Link>
                </Button>
              )}
              {packDone && packNext && (
                <Button asChild size="sm" className="rounded-none bg-green font-display text-[0.68rem] font-semibold text-deep-navy hover:bg-green/90">
                  <Link to={`/documents/${packNext._id}`}>Next document →</Link>
                </Button>
              )}
              <Button asChild size="sm" variant="ghost" className="rounded-none">
                <Link to="/onboarding">Back to pack</Link>
              </Button>
            </div>
          </div>
        )}

        {doc.requiresAck && doc.status === "published" && (
            <AckBanner
              documentId={documentId}
              version={doc.version}
              acknowledged={data.acknowledgements.current}
              acknowledgedAt={data.acknowledgements.mine?.acknowledgedAt}
            />
          )}
      </div>

      <ReaderProgress target={articleRef} />
      <div className={cn("mt-7 grid gap-9", focusMode ? "xl:grid-cols-1" : "xl:grid-cols-[1fr_320px]")}>
        <div className="min-w-0">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="no-print h-auto justify-start gap-1 rounded-none border-b border-border bg-transparent p-0">
              {[
                ["document", "Document", FileText],
                ["versions", `Versions (${data.versions.length})`, History],
                ["approvals", `Approvals (${data.approvals.length})`, CheckCircle2],
                ["comments", `Discussion (${data.comments.length})`, MessageSquare],
                ["record", "Record details", FileClock],
              ].map(([value, label, Icon]) => {
                const TabIcon = Icon as typeof FileText;
                return (
                  <TabsTrigger
                    key={value as string}
                    value={value as string}
                    className="rounded-none border-b-2 border-transparent bg-transparent px-3 py-2.5 font-display text-[0.72rem] font-medium text-muted-foreground data-[state=active]:border-green data-[state=active]:bg-transparent data-[state=active]:text-deep-navy data-[state=active]:shadow-none"
                  >
                    <TabIcon className="mr-1.5 size-3.5" /> {label as string}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <TabsContent value="document" className="mt-6">
              {doc.currentFile?.url && (
                <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-green bg-deep-navy px-4 py-3 text-paper">
                  <span className="inline-flex items-center gap-2 text-[0.72rem]">
                    <FileText className="size-4 text-green" />
                    <span>
                      <b className="font-display">Current version · v{doc.currentFile.version}</b>
                      <span className="text-paper/70"> · branded Word file, refreshed automatically on approval</span>
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" className="rounded-none border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper" onClick={() => setPreview({ url: doc.currentFile!.url!, format: "DOCX", label: `${doc.title} v${doc.currentFile!.version}` })}>
                      <Eye className="mr-1.5 size-3.5" /> Preview
                    </Button>
                    {downloads.allowed ? (
                      <Button asChild size="sm" variant="outline" className="rounded-none border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper">
                        <a href={doc.currentFile.url} download={`${doc.ref} ${doc.title} v${doc.currentFile.version}.docx`} onClick={() => void recordFile("Current Word file", documentId)}>
                          <Download className="mr-1.5 size-3.5" /> DOCX
                        </a>
                      </Button>
                    ) : (
                      <RequestDownloadButton documentId={documentId} title={doc.ref} pending={downloads.pending} tone="dark" />
                    )}
                  </span>
                </div>
              )}
              {doc.files.length > 0 && (
                <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-green bg-navy px-4 py-3 text-paper">
                  <span className="inline-flex items-center gap-2 text-[0.72rem]">
                    <FileText className="size-4 text-green" />
                    <span>
                      <b className="font-display">{doc.currentFile ? "Files as first issued" : "Original files"}</b>
                      <span className="text-paper/70"> · {doc.currentFile ? "the branded files from the first approved version" : "the issued, branded version of this record"}</span>
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {doc.files.map((f) => (
                      <span key={f.url} className="inline-flex">
                        {["PDF", "DOCX", "XLSX", "PPTX"].includes(f.format) && (
                          <Button size="sm" variant="outline" aria-label={`Preview ${f.format}`} className="rounded-none border-r-0 border-paper/30 bg-transparent px-2 text-paper hover:bg-paper/10 hover:text-paper" onClick={() => setPreview({ url: f.url, format: f.format, label: f.label, siblings: doc.files })}>
                            <Eye className="size-3.5" />
                          </Button>
                        )}
                        {downloads.allowed ? (
                          <Button asChild size="sm" variant="outline" className="rounded-none border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper">
                            <a href={f.url} download onClick={() => void recordFile(`${f.format} file`, documentId)}>
                              <Download className="mr-1.5 size-3.5" /> {f.format}
                            </a>
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" className="rounded-none border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper" onClick={() => setPreview({ url: f.url, format: f.format, label: f.label, siblings: doc.files })} disabled={!["PDF", "DOCX", "XLSX", "PPTX"].includes(f.format)}>
                            {f.format}
                          </Button>
                        )}
                      </span>
                    ))}
                    {!downloads.allowed && <RequestDownloadButton documentId={documentId} title={doc.ref} pending={downloads.pending} tone="dark" />}
                  </span>
                </div>
              )}
              {preview && <FilePreviewDialog file={preview} documentId={documentId} onClose={() => setPreview(null)} />}

              {doc.hasFile && fileUrl && (
                <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-[0.72rem] text-navy">
                    <FileText className="size-4" />
                    {doc.fileName ?? "Attached file"} · {doc.fileFormat}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {["PDF", "DOCX", "XLSX", "PPTX"].includes((doc.fileFormat ?? "").toUpperCase()) && (
                      <Button size="sm" variant="outline" className="rounded-none" onClick={() => setPreview({ url: fileUrl, format: (doc.fileFormat ?? "").toUpperCase(), label: doc.fileName ?? "Attached file" })}>
                        <Eye className="mr-1.5 size-3.5" /> View
                      </Button>
                    )}
                    <DownloadGate documentId={documentId} title={doc.ref}>
                      <Button asChild size="sm" variant="outline" className="rounded-none">
                        <a href={fileUrl} target="_blank" rel="noreferrer" onClick={() => void recordFile("Attached file", documentId)}>
                          <Download className="mr-1.5 size-3.5" /> Open attachment
                        </a>
                      </Button>
                    </DownloadGate>
                  </span>
                </div>
              )}

              <ReaderBar
                content={doc.content}
                size={readerSize}
                onSize={setReaderSize}
                focus={focusMode}
                onFocus={() => setFocusMode((on) => !on)}
                onPrint={handlePrint}
              />
              <article
                ref={articleRef}
                className="reader-body print-sheet doc-surface relative overflow-hidden border border-border bg-white"
                style={{ "--reader-scale": readerSize } as CSSProperties}
              >
                <DocumentWatermark className="left-1/2 top-[260px] w-[min(78%,560px)] -translate-x-1/2 opacity-[0.55] print:fixed print:top-1/2 print:-translate-y-1/2" />
                <LetterheadHeader
                  meta={
                    <p className="mt-1.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-navy">
                      <span className="font-mono normal-case tracking-normal text-muted-foreground">{doc.ref}</span> · {doc.classification} · v{doc.version}
                    </p>
                  }
                />

                <div className="relative px-6 py-9 sm:px-9 sm:py-11">
                  <p className="eyebrow text-green">
                    {categoryLabel(doc.category)}
                    {doc.subcategory ? ` · ${doc.subcategory}` : ""}
                  </p>
                  <h2 className="mt-3 max-w-2xl text-[1.8rem] leading-[1.15] font-semibold tracking-tight text-deep-navy sm:text-[2.1rem]">
                    {doc.title}
                  </h2>
                  <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
                    {doc.description}
                  </p>

                  <dl className="mt-7 grid gap-x-6 gap-y-3 border-y border-border py-4 text-[0.68rem] sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="eyebrow text-muted-foreground">Owner</dt>
                      <dd className="mt-1 text-navy">{doc.owner}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-muted-foreground">Department</dt>
                      <dd className="mt-1 text-navy">{doc.department}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-muted-foreground">Review date</dt>
                      <dd className="mt-1 text-navy">{formatDate(doc.reviewDate)}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-muted-foreground">Approval</dt>
                      <dd className="mt-1 text-navy">
                        {data.approval
                          ? `${data.approval.reviewer} · ${formatDate(data.approval.createdAt)}`
                          : "No approval decision recorded"}
                      </dd>
                    </div>
                  </dl>

                  {doc.demo && (
                    <div className="mt-6 border-l-2 border-chart-3 bg-chart-3/5 px-4 py-2.5 text-[0.7rem] leading-5 text-ink">
                      <strong className="font-display">DEMONSTRATION DATA.</strong>{" "}
                      This record demonstrates the platform. It is not a real
                      agreement, event outcome, financial record or organisational
                      decision, and must be replaced before operational use.
                    </div>
                  )}

                  <div className="mt-8">
                    {doc.content ? (
                      <LiveDocMarkdown content={doc.content} docRef={doc.ref} signOff={signOff?.signOff ?? null} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No text content has been entered for this record. Attach
                        a file or record the content against a new version.
                      </p>
                    )}
                  </div>
                  {signOff && <div id="sign-off" className="scroll-mt-24"><SignOffBlock documentId={documentId} title={doc.title} data={signOff} /></div>}
                </div>

                <FooterBand label={doc.title} right={`${doc.ref} · v${doc.version}`} />
              </article>

              <p className="mt-3 text-[0.66rem] leading-5 text-muted-foreground">
                {CLASSIFICATION_NOTE[
                  doc.classification as keyof typeof CLASSIFICATION_NOTE
                ]}{" "}
                The print layout is the document export; use the browser print
                dialogue to save a branded PDF.
              </p>
            </TabsContent>

            <TabsContent value="versions" className="mt-6">
              <VersionHistory data={data} documentId={documentId} />
            </TabsContent>

            <TabsContent value="approvals" className="mt-6">
              <ApprovalChainPanel documentId={documentId} canReview={data.permissions.canReview} />
              {data.approvals.length === 0 ? (
                <div className="border border-border bg-card px-6 py-10 text-center">
                  <CheckCircle2 className="mx-auto size-5 text-navy/40" />
                  <p className="mt-3 font-display text-sm font-semibold text-deep-navy">
                    No approval decisions recorded in this system
                  </p>
                  <p className="mx-auto mt-2 max-w-md text-[0.72rem] leading-6 text-muted-foreground">
                    {doc.approvedBy
                      ? "This record was imported from the organisation's existing source material. Future approval decisions are recorded here with reviewer, version, comments and timestamp."
                      : "This record has not yet been through the approval workflow. Reviewers may approve, request a revision or reject with comments."}
                  </p>
                </div>
              ) : (
                <ol className="border-t border-border">
                  {data.approvals.map((approval) => (
                    <li key={approval._id} className="border-b border-border py-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 border px-2 py-0.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em]",
                              approval.decision === "approved"
                                ? "border-green/50 bg-green/10 text-navy"
                                : approval.decision === "rejected"
                                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                                  : "border-chart-3/40 bg-chart-3/10 text-ink",
                            )}
                          >
                            {approval.decision.replace("_", " ")}
                          </span>
                          <span className="font-display text-xs font-semibold text-deep-navy">
                            {approval.reviewer}
                          </span>
                        </div>
                        <span className="text-[0.62rem] text-muted-foreground">
                          v{approval.version} · {formatDateTime(approval.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-[0.76rem] leading-6 text-muted-foreground">
                        {approval.comments}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-4 text-[0.64rem] leading-5 text-muted-foreground">
                An internal approval decision is an administrative record. It is
                not presented as a legally binding electronic signature.
              </p>
            </TabsContent>

            <TabsContent value="comments" className="mt-6">
              <CommentThread documentId={documentId} comments={data.comments} />
            </TabsContent>

            <TabsContent value="record" className="mt-6">
              <RecordDetails data={data} />
            </TabsContent>
          </Tabs>
        </div>

        <aside className={cn("no-print space-y-8", focusMode && "hidden")}>
          <ContentsPanel content={doc.content} />
          <AckPanel data={data} documentId={documentId} />

          <section>
            <h3 className="eyebrow text-navy/60">Record metadata</h3>
            <dl className="mt-3 divide-y divide-border border-y border-border text-[0.7rem]">
              {[
                ["Owner", doc.owner],
                ["Department", doc.department],
                ["Project", doc.projectName ?? "Not associated"],
                ["Version", `v${doc.version}`],
                ["Status", doc.status.replace(/_/g, " ")],
                ["Classification", doc.classification],
                ["Retention", `${doc.retentionCategory} · ${doc.retentionYears} years`],
                ["Review date", formatDate(doc.reviewDate)],
                ["Approved by", data.approval?.reviewer ?? "No decision recorded"],
                ["Last modified", `${formatDate(doc.lastModifiedAt)} · ${doc.lastModifiedBy}`],
                ["Format", doc.fileFormat],
                ["Legal hold", doc.legalHold ? "Active — no disposal" : "None"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="max-w-[62%] text-right capitalize text-navy">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {doc.tags.length > 0 && (
            <section>
              <h3 className="eyebrow text-navy/60">Tags</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {doc.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/documents?q=${encodeURIComponent(tag)}`}
                    className="border border-border bg-card px-2 py-0.5 text-[0.64rem] text-navy hover:border-navy/30"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="eyebrow text-navy/60">Related records</h3>
            <div className="mt-3 space-y-2">
              {data.related.length === 0 ? (
                <p className="text-[0.7rem] text-muted-foreground">
                  No related records within your access.
                </p>
              ) : (
                data.related.map((r) => (
                  <Link
                    key={r._id}
                    to={`/documents/${r._id}`}
                    className="block border border-border bg-card p-3 transition-colors hover:border-navy/25"
                  >
                    <p className="font-mono text-[0.58rem] text-muted-foreground">{r.ref}</p>
                    <p className="mt-0.5 font-display text-[0.72rem] font-medium leading-5 text-deep-navy">
                      {r.title}
                    </p>
                    <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                      {categoryLabel(r.category, true)} · v{r.version}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </section>

          <DocumentSignatures documentId={documentId} />
          <SharingPanel doc={doc} />
          <EditorsPanel doc={data.doc} isAdmin={data.viewer.role === "admin"} />

          <section className="border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              <Users className="size-3.5 text-navy/60" />
              <h3 className="eyebrow text-navy/60">Access</h3>
            </div>
            <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">
              Governed by the {doc.classification} classification unless shared below. You are signed in as{" "}
              <span className="font-medium text-navy">{data.viewer.role}</span>.
            </p>
            <DocumentSharing
              documentId={documentId}
              canManage={["admin", "ceo"].includes(data.viewer.role)}
            />
            <LegalHoldToggle
              documentId={documentId}
              current={doc.legalHold}
              canManage={["admin", "ceo"].includes(data.viewer.role)}
            />
            {!doc.hasFile && permissions.canEdit && (
              <UploadAttachment documentId={documentId} />
            )}
            {doc.hasFile && (
              <p className="mt-2 inline-flex items-center gap-1 text-[0.62rem] text-green">
                <Lock className="size-3" /> Attachment stored privately
              </p>
            )}
          </section>
        </aside>
      </div>

      <RevisionDialog
        open={revisionOpen}
        onOpenChange={setRevisionOpen}
        documentId={documentId}
        initialContent={doc.content}
        initialTitle={doc.title}
        documentRef={doc.ref}
      />
      <DecisionDialog
        open={decisionOpen}
        onOpenChange={setDecisionOpen}
        documentId={documentId}
        documentTitle={doc.title}
        version={doc.version}
      />
    </AppShell>
  );
}

/* -------------------------------------------------------------- subcomponents */


function ClassificationBadgeInline({ classification }: { classification: string }) {
  return (
    <span className="inline-flex items-center gap-1 border border-border bg-paper px-2 py-0.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-navy">
      {classification}
    </span>
  );
}

function ActionBar({
  data,
  onRevise,
  onDecide,
  documentId,
  hasFile,
}: {
  data: DocumentDetail;
  onRevise: () => void;
  onDecide: () => void;
  documentId: Id<"documents">;
  hasFile: boolean;
}) {
  const submit = useMutation(api.documents.submit);
  const signOffData = useQuery(api.signOff.forDocument, { documentId });
  const signOffForWord = signOffData?.signOff
    ? { ...signOffData.signOff, preparedBy: signOffData.preparedBy, reviewers: signOffData.reviewers }
    : null;
  const publish = useMutation(api.documents.publish);
  const archive = useMutation(api.documents.archive);
  const remove = useMutation(api.admin.deleteDocument);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [signing, setSigning] = useState(() => new URLSearchParams(window.location.search).get("sign") === "1");
  const location = useLocation();
  /** Details typed in the "Fill in" dialog, carried into the signature dialog. */
  const [signaturePrefill] = useState<{ label: string; value: string }[] | undefined>(
    () => (location.state as { signaturePrefill?: { label: string; value: string }[] } | null)?.signaturePrefill,
  );
  const [sharing, setSharing] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const doc = data.doc;
  const permissions = data.permissions;

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {["draft", "revision_requested"].includes(doc.status) && permissions.canEdit && (
        <>
          <Button
            variant="outline"
            className="rounded-none border-border"
            onClick={onRevise}
          >
            <PencilLine className="mr-2 size-3.5" /> Edit / new version
          </Button>
          <Button
            disabled={busy}
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={() =>
              void run(() => submit({ documentId }), "Submitted for review.")
            }
          >
            <Send className="mr-2 size-3.5" /> Submit for review
          </Button>
        </>
      )}

      {["approved", "published", "superseded"].includes(doc.status) &&
        permissions.canEdit && (
          <Button
            variant="outline"
            className="rounded-none border-border"
            onClick={onRevise}
          >
            <PencilLine className="mr-2 size-3.5" /> Revise (new version)
          </Button>
        )}

      {["submitted", "under_review"].includes(doc.status) && permissions.canReview && (
        <Button
          className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
          onClick={onDecide}
        >
          <CheckCircle2 className="mr-2 size-3.5" /> Record decision
        </Button>
      )}

      {doc.status === "approved" && permissions.canPublish && (
        <Button
          disabled={busy}
          className="rounded-none bg-green font-display text-[0.72rem] font-semibold text-deep-navy hover:bg-green/90"
          onClick={() =>
            void run(() => publish({ documentId }), "Published to the institutional library.")
          }
        >
          Publish
        </Button>
      )}

      {permissions.canArchive && doc.status !== "archived" && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="rounded-none border-border">
              <Archive className="mr-2 size-3.5" /> Archive
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="border-border bg-card">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-deep-navy">
                Archive this record?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-[0.8rem] leading-6 text-muted-foreground">
                The record remains searchable to authorised users, with its
                metadata, versions and approval trail intact. A record under legal
                hold cannot be archived for disposal.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="rounded-none bg-deep-navy text-paper hover:bg-navy"
                onClick={() => void run(() => archive({ documentId }), "Record archived.")}
              >
                Archive record
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      <DownloadGate documentId={doc._id} title={doc.ref} className="h-9 px-3 font-display text-[0.72rem]" label="Request Word download">
        <DownloadWordButton doc={doc} signOff={signOffForWord} />
      </DownloadGate>
      <FillTemplateButton doc={doc} />
      <Button
        variant="outline"
        className="rounded-none border-navy font-display text-[0.72rem] font-semibold text-navy hover:bg-navy hover:text-paper"
        onClick={() => setSharing(true)}
      >
        <Mail className="mr-2 size-3.5" /> Share by email
      </Button>
      {sharing && <ShareByEmailDialog doc={doc} onClose={() => setSharing(false)} />}
      {permissions.canSendForSignature && doc.status !== "archived" && (
        <Button
          variant="outline"
          className="rounded-none border-navy font-display text-[0.72rem] font-semibold text-navy hover:bg-navy hover:text-paper"
          onClick={() => setSigning(true)}
        >
          <PenLine className="mr-2 size-3.5" /> Send for signature
        </Button>
      )}
      {signing && (
        <SendForSignatureDialog
          documentId={documentId}
          title={doc.title}
          version={doc.version}
          prefill={signaturePrefill}
          onClose={() => setSigning(false)}
        />
      )}

      {permissions.canDelete && (
        <AlertDialog onOpenChange={(open) => !open && setDeleteText("")}>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="rounded-none border-destructive/40 text-destructive hover:bg-destructive/5">
              <Trash2 className="mr-2 size-3.5" /> Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="border-border bg-card">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-deep-navy">
                Delete this record permanently?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-[0.8rem] leading-6 text-muted-foreground">
                The record, all its versions, comments and attached file are removed and
                can't be recovered. Archiving keeps it instead. Type DELETE to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} placeholder="DELETE" className="rounded-none" />
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={deleteText !== "DELETE"}
                className="rounded-none bg-destructive text-white hover:bg-destructive/90"
                onClick={() =>
                  void run(async () => {
                    await remove({ documentId, confirmation: deleteText });
                    navigate("/documents");
                  }, "Record deleted.")
                }
              >
                Delete permanently
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {!hasFile && (
        <span className="hidden text-[0.62rem] text-muted-foreground lg:inline">
          {data.viewer.role === "volunteer"
            ? "Volunteer access is limited to assigned material."
            : ""}
        </span>
      )}
    </div>
  );
}

function AckBanner({
  documentId,
  version,
  acknowledged,
  acknowledgedAt,
}: {
  documentId: Id<"documents">;
  version: string;
  acknowledged: boolean;
  acknowledgedAt?: number;
}) {
  const acknowledge = useMutation(api.documents.acknowledge);
  const [busy, setBusy] = useState(false);

  return (
    <div
      className={cn(
        "no-print mt-6 flex flex-col gap-3 border px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
        acknowledged
          ? "border-green/40 bg-green/5"
          : "border-navy/20 bg-navy/[0.04]",
      )}
    >
      <div className="flex items-start gap-3">
        {acknowledged ? (
          <CheckCircle2 className="mt-0.5 size-4 text-green" />
        ) : (
          <BellRing className="mt-0.5 size-4 text-navy" />
        )}
        <div>
          <p className="font-display text-xs font-semibold text-deep-navy">
            {acknowledged
              ? `Acknowledged for version ${version}`
              : "Acknowledgement required"}
          </p>
          <p className="mt-0.5 text-[0.68rem] leading-5 text-muted-foreground">
            {acknowledged
              ? `Recorded ${formatDate(acknowledgedAt)}. A substantive revision will require renewed acknowledgement.`
              : `Confirm that you have read and understood version ${version}. This is an acknowledgement, not a signature.`}
          </p>
        </div>
      </div>
      {!acknowledged && (
        <Button
          size="sm"
          disabled={busy}
          className="rounded-none bg-deep-navy font-display text-[0.68rem] font-semibold text-paper hover:bg-navy"
          onClick={async () => {
            setBusy(true);
            try {
              await acknowledge({ documentId });
              toast.success("Acknowledgement recorded.");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Acknowledgement failed.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Acknowledge this version
        </Button>
      )}
    </div>
  );
}

function AckPanel({
  data,
  documentId,
}: {
  data: DocumentDetail;
  documentId: Id<"documents">;
}) {
  const doc = data.doc;
  if (!doc.requiresAck) return null;
  return (
    <section className="border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <BellRing className="size-3.5 text-navy/60" />
        <h3 className="eyebrow text-navy/60">Acknowledgement</h3>
      </div>
      <p className="mt-2 font-display text-[1.5rem] leading-none font-semibold text-deep-navy">
        {data.acknowledgements.count}
      </p>
      <p className="mt-1 text-[0.66rem] text-muted-foreground">
        member{data.acknowledgements.count === 1 ? "" : "s"} recorded
      </p>
      <div className="mt-3 border-t border-border pt-3 text-[0.66rem] leading-5 text-muted-foreground">
        {data.acknowledgements.current ? (
          <span className="inline-flex items-center gap-1 text-green">
            <CheckCircle2 className="size-3" /> You acknowledged v{doc.version}
          </span>
        ) : (
          "Your acknowledgement for the current version is outstanding."
        )}
      </div>
      {!data.acknowledgements.current && (
        <p className="mt-2 text-[0.6rem] leading-5 text-muted-foreground">
          Use the panel above the document content to record it.
        </p>
      )}
    </section>
  );
}

function VersionHistory({
  data,
  documentId,
}: {
  data: DocumentDetail;
  documentId: Id<"documents">;
}) {
  const [viewId, setViewId] = useState<Id<"documentVersions"> | null>(null);
  const [compareId, setCompareId] = useState<Id<"documentVersions"> | null>(null);
  const version = useQuery(
    api.documents.versionContent,
    viewId ? { versionId: viewId } : "skip",
  );
  const comparison = useQuery(
    api.documents.versionContent,
    compareId ? { versionId: compareId } : "skip",
  );
  const restore = useMutation(api.documents.restoreVersion);
  const [restoreTarget, setRestoreTarget] =
    useState<Id<"documentVersions"> | null>(null);

  return (
    <>
      <ol className="border-t border-border">
        {data.versions.map((v) => (
          <li
            key={v._id}
            className="flex flex-col gap-2 border-b border-border py-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono text-[0.68rem] font-medium",
                    v.version === data.doc.version ? "text-green" : "text-navy",
                  )}
                >
                  v{v.version}
                </span>
                {v.version === data.doc.version && (
                  <span className="border border-green/40 bg-green/10 px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy">
                    Current
                  </span>
                )}
                {v.status && <StatusBadge status={v.status} />}
              </div>
              <p className="mt-1.5 text-[0.74rem] leading-5 text-muted-foreground">
                {v.notes}
              </p>
              <p className="mt-1 text-[0.62rem] text-muted-foreground">
                {v.changedBy} · {formatDateTime(v.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="rounded-none border-border text-[0.68rem]"
                onClick={() => setViewId(v._id)}
              >
                <Eye className="mr-1.5 size-3" /> View
              </Button>
              {v.version !== data.doc.version && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-none border-border text-[0.68rem]"
                  onClick={() => setCompareId(v._id)}
                >
                  <GitCompare className="mr-1.5 size-3" /> Compare
                </Button>
              )}
              {data.permissions.canRestore && v.version !== data.doc.version && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-none border-border text-[0.68rem]"
                  onClick={() => setRestoreTarget(v._id)}
                >
                  <RotateCcw className="mr-1.5 size-3" /> Restore
                </Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[0.66rem] leading-5 text-muted-foreground">
        Previous versions are preserved. Restoring an earlier version creates a
        new draft version; it never overwrites the record or deletes history.
      </p>

      <Dialog open={Boolean(viewId)} onOpenChange={(open) => !open && setViewId(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl gap-0 overflow-y-auto border-border bg-card p-0">
          <div className="border-b border-border px-6 py-4">
            <p className="eyebrow text-navy/55">Version {version?.version ?? ""}</p>
            <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
              Version content
            </DialogTitle>
            <DialogDescription className="mt-1 text-[0.7rem] text-muted-foreground">
              {version
                ? `${version.changedBy} · ${formatDateTime(version.createdAt)} · ${version.notes}`
                : "Retrieving version…"}
            </DialogDescription>
          </div>
          <div className="px-6 py-6">
            {version?.content ? (
              <DocMarkdown content={version.content} />
            ) : (
              <p className="text-xs text-muted-foreground">
                No textual content stored for this version.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(compareId)}
        onOpenChange={(open) => !open && setCompareId(null)}
      >
        <DialogContent className="max-h-[88vh] max-w-5xl gap-0 overflow-y-auto border-border bg-card p-0">
          <div className="border-b border-border px-6 py-4">
            <p className="eyebrow text-navy/55">Version comparison</p>
            <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
              v{comparison?.version ?? "…"} compared with current v{data.doc.version}
            </DialogTitle>
            <DialogDescription className="mt-1 text-[0.7rem] text-muted-foreground">
              Line-level comparison. Removed lines are shown in red, additions
              in green. Formatting changes may appear as additions or removals.
            </DialogDescription>
          </div>
          <div className="max-h-[64vh] overflow-auto bg-paper/60 px-4 py-4">
            {!comparison ? (
              <p className="px-2 py-6 text-xs text-muted-foreground">
                Retrieving version…
              </p>
            ) : (
              <div className="min-w-[520px] border border-border bg-card font-mono text-[0.68rem] leading-5">
                {diffLines(
                  comparison.content ?? "",
                  data.doc.content ?? "",
                ).map((line, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex gap-3 border-b border-border/40 px-3 py-0.5 last:border-b-0",
                      line.type === "add" && "bg-green/10 text-navy",
                      line.type === "remove" &&
                        "bg-destructive/10 text-destructive",
                      line.type === "same" && "text-muted-foreground",
                    )}
                  >
                    <span className="w-3 shrink-0 select-none text-right">
                      {line.type === "add" ? "+" : line.type === "remove" ? "−" : " "}
                    </span>
                    <span className="whitespace-pre-wrap break-words">
                      {line.text || " "}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
      >
        <AlertDialogContent className="border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-deep-navy">
              Restore this version?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[0.8rem] leading-6 text-muted-foreground">
              A new draft version will be created from the selected version's
              content and routed through review. Existing versions remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-none bg-deep-navy text-paper hover:bg-navy"
              onClick={async () => {
                if (!restoreTarget) return;
                try {
                  await restore({
                    documentId,
                    versionId: restoreTarget,
                    notes: "Administrator restoration of an earlier version.",
                  });
                  toast.success("Version restored as a new draft.");
                  setRestoreTarget(null);
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Restore failed.",
                  );
                }
              }}
            >
              Restore version
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

type DiffLine = { type: "same" | "add" | "remove"; text: string };

/** Small LCS line diff for the document comparison view. */
function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r\n/g, "\n").split("\n").slice(0, 600);
  const b = after.replace(/\r\n/g, "\n").split("\n").slice(0, 600);
  const n = a.length;
  const m = b.length;
  const dp: Uint16Array[] = Array.from(
    { length: n + 1 },
    () => new Uint16Array(m + 1),
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: "same", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: "remove", text: a[i] });
      i++;
    } else {
      out.push({ type: "add", text: b[j] });
      j++;
    }
  }
  while (i < n) out.push({ type: "remove", text: a[i++] });
  while (j < m) out.push({ type: "add", text: b[j++] });
  return out.slice(0, 1200);
}

function RecordDetails({
  data,
}: {
  data: DocumentDetail;
}) {
  const doc = data.doc;
  const fields: [string, string][] = [
    ["Document title", doc.title],
    ["Reference", doc.ref],
    ["Collection", categoryLabel(doc.category)],
    ["Subcategory", doc.subcategory ?? "—"],
    ["Description", doc.description],
    ["Owner", doc.owner],
    ["Department", doc.department],
    ["Related project", doc.projectName ?? "—"],
    ["Version", doc.version],
    ["Status", doc.status.replace(/_/g, " ")],
    ["Classification", doc.classification],
    ["Retention category", doc.retentionCategory],
    ["Retention period", `${doc.retentionYears} years (minimum)`],
    ["Folder", folderLabel(folderOf(doc))],
    ["Approval authority", doc.approvalAuthority ?? "—"],
    ["Effective date", formatDate(doc.effectiveDate)],
    ["Scheduled review", formatDate(doc.reviewDate)],
    ["Approved by", data.approval?.reviewer ?? "No decision recorded"],
    [
      "Approval date",
      data.approval
        ? formatDate(data.approval.createdAt)
        : "No decision recorded in this system",
    ],
    ["Last modified", `${formatDateTime(doc.lastModifiedAt)} · ${doc.lastModifiedBy}`],
    ["File format", doc.fileFormat],
    [
      "File size",
      doc.fileSize ? formatBytes(doc.fileSize) : "Text record — no attachment",
    ],
    ["Legal hold", doc.legalHold ? "Active" : "None"],
    ["Acknowledgement", doc.requiresAck ? "Required" : "Not required"],
    ["Related references", doc.relatedRefs.join(", ") || "—"],
    ["Explicit role grants", doc.accessRoles.join(", ") || "None — classification default"],
  ];

  return (
    <div>
      <dl className="divide-y divide-border border-y border-border">
        {fields.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
            <dt className="eyebrow text-muted-foreground">{label}</dt>
            <dd className="text-[0.78rem] leading-6 capitalize text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 flex items-start gap-2 text-[0.66rem] leading-5 text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
        Retention periods are minimums, not automatic disposal dates. Records
        subject to audit, investigation or legal hold must not be disposed of.
      </p>
    </div>
  );
}

function CommentThread({
  documentId,
  comments,
}: {
  documentId: Id<"documents">;
  comments: { _id: string; author: string; body: string; createdAt: number }[];
}) {
  const addComment = useMutation(api.documents.addComment);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!body.trim()) return;
          setBusy(true);
          try {
            await addComment({ documentId, body });
            setBody("");
            toast.success("Comment added to the record.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Comment failed.");
          } finally {
            setBusy(false);
          }
        }}
        className="border border-border bg-card p-4"
      >
        <Label htmlFor="comment" className="eyebrow text-navy/60">
          Add a review comment
        </Label>
        <Textarea
          id="comment"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Record a review note, question or decision context. Comments are attributed and retained with the record."
          rows={3}
          className="mt-2 rounded-none"
        />
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[0.62rem] text-muted-foreground">
            Comments are visible to members who can read this record.
          </p>
          <Button
            type="submit"
            size="sm"
            disabled={busy || !body.trim()}
            className="rounded-none bg-deep-navy text-paper hover:bg-navy"
          >
            <MessageSquare className="mr-1.5 size-3.5" /> Post comment
          </Button>
        </div>
      </form>

      <ol className="mt-4 border-t border-border">
        {comments.length === 0 ? (
          <li className="py-8 text-center text-[0.72rem] text-muted-foreground">
            No comments on this record yet.
          </li>
        ) : (
          comments.map((comment) => (
            <li key={comment._id} className="border-b border-border py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display text-xs font-semibold text-deep-navy">
                  {comment.author}
                </p>
                <span className="text-[0.62rem] text-muted-foreground">
                  {formatDateTime(comment.createdAt)}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-[0.78rem] leading-6 text-muted-foreground">
                {comment.body}
              </p>
            </li>
          ))
        )}
      </ol>
    </div>
  );
}

function RevisionDialog({
  open,
  onOpenChange,
  documentId,
  initialContent,
  initialTitle,
  documentRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: Id<"documents">;
  initialContent: string;
  initialTitle: string;
  documentRef: string;
}) {
  const save = useMutation(api.documents.saveRevision);
  const [content, setContent] = useState(initialContent);
  const [notes, setNotes] = useState("");
  const [bump, setBump] = useState<"minor" | "major">("minor");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"visual" | "markdown">("visual");

  useEffect(() => {
    if (open) {
      setContent(initialContent);
      setNotes("");
    }
  }, [open, initialContent]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] max-w-5xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">{documentRef} · New version</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
            Revise {initialTitle}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            A new version is created alongside the existing history. The record
            returns to draft and must be resubmitted for review. Approved and
            published records cannot be silently altered.
          </DialogDescription>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="revision-content" className="eyebrow text-navy/60">
                Content
              </Label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-border" role="group" aria-label="Editor mode">
                  {(["visual", "markdown"] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setMode(m)} className={`cursor-pointer px-3 py-1.5 font-display text-[0.64rem] font-semibold ${mode === m ? "bg-navy text-paper" : "text-navy hover:bg-sand"}`}>
                      {m === "visual" ? "Visual" : "Markdown"}
                    </button>
                  ))}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-navy px-3 py-1.5 font-display text-[0.64rem] font-semibold text-navy hover:bg-navy hover:text-paper">
                  <Upload className="size-3" /> Upload edited Word file
                  <input
                    type="file"
                    accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      try {
                        const md = await docxToMarkdown(file);
                        setContent(md);
                        if (!notes.trim()) setNotes(`Updated from Word file ${file.name}`);
                        toast.success("Word file loaded. Check it, then create the new version.");
                      } catch {
                        toast.error("Could not read that Word file.");
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            {mode === "visual" ? (
              <Suspense fallback={<div className="h-80 animate-pulse bg-muted/40" />}><RichEditor value={content} onChange={setContent} /></Suspense>
            ) : (
              <Textarea
                id="revision-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={18}
                className="rounded-none font-mono text-xs"
              />
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div className="space-y-2">
              <Label htmlFor="revision-notes" className="eyebrow text-navy/60">
                Revision notes
              </Label>
              <Input
                id="revision-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What changed and why?"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="revision-bump" className="eyebrow text-navy/60">
                Version type
              </Label>
              <select
                id="revision-bump"
                value={bump}
                onChange={(e) => setBump(e.target.value as "minor" | "major")}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                <option value="minor">Minor revision (1.x)</option>
                <option value="major">Substantive (x.0)</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
          <Button variant="outline" className="rounded-none" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={busy || !notes.trim()}
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={async () => {
              setBusy(true);
              try {
                const result = await save({ documentId, content, notes, bump });
                toast.success(`New draft version ${result.version} created.`);
                onOpenChange(false);
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Revision failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Create new version
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Ordered approval steps: shows who must approve and in what order. Reviewers can change the list. */
function ApprovalChainPanel({ documentId, canReview }: { documentId: Id<"documents">; canReview: boolean }) {
  const chain = useQuery(api.approvals.chain, { documentId });
  const people = useQuery(api.approvals.reviewers);
  const setChain = useMutation(api.approvals.setChain);
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (!chain) return null;
  const rows = chain;

  async function save() {
    setBusy(true);
    try {
      await setChain({ documentId, userIds: picked as never });
      toast.success(picked.length ? "Approval steps saved." : "Approval steps cleared.");
      setEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the approval steps.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-deep-navy">Approval steps</h3>
          <p className="mt-1 text-[0.64rem] leading-5 text-muted-foreground">
            {rows.length === 0
              ? "No steps set: any reviewer can approve in one step."
              : "Each person approves in order. The record is approved only when the last step approves."}
          </p>
        </div>
        {canReview && !editing && (
          <Button
            size="sm"
            variant="outline"
            className="rounded-none text-[0.64rem]"
            onClick={() => {
              setPicked(rows.map((r) => r.userId));
              setEditing(true);
            }}
          >
            {rows.length ? "Change steps" : "Set steps"}
          </Button>
        )}
      </div>

      {rows.length > 0 && !editing && (
        <ol className="mt-3 space-y-1.5">
          {rows.map((r, i) => (
            <li key={r.userId} className="flex flex-wrap items-center gap-2 text-[0.7rem]">
              <span className="font-mono text-[0.6rem] text-muted-foreground">{i + 1}.</span>
              <span className="font-medium text-navy">{r.name}{r.mine ? " (you)" : ""}</span>
              <span
                className={cn(
                  "border px-1.5 py-0.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.06em]",
                  r.status === "approved"
                    ? "border-green/50 bg-green/10 text-navy"
                    : r.status === "changes_requested"
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : "border-border bg-paper text-muted-foreground",
                )}
              >
                {r.status === "approved" ? "Approved" : r.status === "changes_requested" ? "Changes asked" : "Waiting"}
              </span>
              {r.at && <span className="text-[0.58rem] text-muted-foreground">{formatDateTime(r.at)}</span>}
            </li>
          ))}
        </ol>
      )}

      {editing && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-[0.62rem] text-muted-foreground">Tick people in the order they should approve. Untick all to clear the steps.</p>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            {(people ?? []).map((p) => {
              const idx = picked.indexOf(p._id as string);
              return (
                <label key={p._id} className="flex cursor-pointer items-center gap-2 text-[0.68rem] text-navy">
                  <input
                    type="checkbox"
                    checked={idx >= 0}
                    onChange={(e) => {
                      if (e.target.checked) setPicked([...picked, p._id as string]);
                      else setPicked(picked.filter((x) => x !== p._id));
                    }}
                    className="size-3.5 accent-[#33cc7a]"
                  />
                  {p.name}
                  {idx >= 0 && <span className="font-mono text-[0.58rem] text-muted-foreground">step {idx + 1}</span>}
                </label>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={busy} className="rounded-none bg-deep-navy text-paper hover:bg-navy" onClick={() => void save()}>
              Save steps
            </Button>
            <Button size="sm" variant="outline" className="rounded-none" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function DecisionDialog({
  open,
  onOpenChange,
  documentId,
  documentTitle,
  version,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: Id<"documents">;
  documentTitle: string;
  version: string;
}) {
  const decide = useMutation(api.documents.decide);
  const [decision, setDecision] = useState<
    "approved" | "revision_requested" | "rejected"
  >("approved");
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-border bg-card">
        <DialogTitle className="text-lg font-semibold text-deep-navy">
          Record a review decision
        </DialogTitle>
        <DialogDescription className="text-xs leading-5 text-muted-foreground">
          {documentTitle} · version {version}. The decision, your identity,
          comments and timestamp are preserved in the approval trail.
        </DialogDescription>
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-3 gap-1 border border-border p-1">
            {[
              ["approved", "Approve"],
              ["revision_requested", "Revision"],
              ["rejected", "Reject"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setDecision(value as typeof decision)}
                className={cn(
                  "px-2 py-2 font-display text-[0.66rem] font-semibold uppercase tracking-[0.06em] transition-colors",
                  decision === value
                    ? "bg-deep-navy text-paper"
                    : "bg-transparent text-muted-foreground hover:text-navy",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="decision-comments" className="eyebrow text-navy/60">
              Decision note (required)
            </Label>
            <Textarea
              id="decision-comments"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={4}
              placeholder="Record the basis for the decision, any conditions, or the revisions required."
              className="rounded-none"
            />
          </div>
          <p className="text-[0.62rem] leading-5 text-muted-foreground">
            Approving does not publish the record. Publication is a separate,
            permissioned action. This approval is not a legally binding
            electronic signature.
          </p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" className="rounded-none" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={busy || !comments.trim()}
            className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            onClick={async () => {
              setBusy(true);
              try {
                const res = await decide({ documentId, decision, comments });
                toast.success(
                  decision === "approved" && res?.waitingOn
                    ? `Step recorded. Waiting for ${res.waitingOn} to approve next.`
                    : decision === "approved"
                      ? "Document approved."
                      : decision === "rejected"
                        ? "Submission rejected and returned to draft."
                        : "Revision requested.",
                );
                setComments("");
                onOpenChange(false);
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "Decision failed.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Record decision
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AccessRequestForm({
  documentId,
  userName,
  onDone,
}: {
  documentId: Id<"documents">;
  userName: string;
  onDone: () => void;
}) {
  const request = useMutation(api.documents.requestAccess);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await request({ documentId, reason });
          onDone();
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Request failed.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-[0.7rem] leading-5 text-muted-foreground">
        Requesting as <span className="font-medium text-navy">{userName}</span>.
        Your request and its outcome are audit logged.
      </p>
      <div className="space-y-2">
        <Label htmlFor="access-reason" className="eyebrow text-navy/60">
          Reason for access
        </Label>
        <Textarea
          id="access-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          required
          placeholder="Your role, project and why this record is required."
          className="rounded-none"
        />
      </div>
      <Button
        type="submit"
        disabled={busy || !reason.trim()}
        className="w-full rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
      >
        Submit access request
      </Button>
    </form>
  );
}

function LegalHoldToggle({
  documentId,
  current,
  canManage,
}: {
  documentId: Id<"documents">;
  current: boolean;
  canManage: boolean;
}) {
  const setHold = useMutation(api.documents.setLegalHold);
  const [hold, setHold_] = useState(current);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHold_(current);
  }, [current]);

  if (!canManage) return null;

  async function update(next: boolean) {
    setHold_(next);
    setBusy(true);
    try {
      await setHold({ documentId, legalHold: next });
      toast.success(
        next
          ? "Legal hold applied. Archiving and disposal are blocked."
          : "Legal hold lifted.",
      );
    } catch (error) {
      setHold_(current);
      toast.error(
        error instanceof Error ? error.message : "The legal hold could not be updated.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-[0.64rem] leading-5 text-navy">
      <Checkbox
        checked={hold}
        disabled={busy}
        onCheckedChange={(checked) => void update(checked === true)}
        className="mt-0.5 size-3.5"
      />
      <span>
        Legal hold
        <span className="block text-[0.6rem] text-muted-foreground">
          Blocks archiving and deletion until lifted. Use only for litigation,
          audit, investigation or preservation requirements.
        </span>
      </span>
    </label>
  );
}

function UploadAttachment({ documentId }: { documentId: Id<"documents"> }) {
  const createUploadUrl = useMutation(api.documents.generateUploadUrl);
  const setFileText = useMutation(api.personal.setFileText);
  const attach = useMutation(api.documents.attachFile);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    try {
      const url = await createUploadUrl({});
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!response.ok) throw new Error("The file could not be uploaded.");
      const payload = (await response.json()) as { storageId: Id<"_storage"> };
      await attach({
        documentId,
        storageId: payload.storageId,
        fileName: file.name,
        fileSize: file.size,
      });
      void extractFileText(file).then((text) => (text ? setFileText({ documentId, text }) : undefined)).catch(() => undefined);
      toast.success("Supporting file attached to the record.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 border-t border-border pt-3">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp,.svg"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full rounded-none border-border text-[0.66rem]"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="mr-1.5 size-3" /> {busy ? "Uploading…" : "Attach supporting file"}
      </Button>
      <p className="mt-1.5 text-[0.6rem] leading-4 text-muted-foreground">
        PDF, Office, CSV, text and images. Maximum 25 MB. Unsupported types are
        rejected server-side.
      </p>
    </div>
  );
}

/** Who can open this record: named people, departments and roles. */
function DocumentSharing({ documentId, canManage }: { documentId: Id<"documents">; canManage: boolean }) {
  const details = useQuery(api.documents.accessDetails, { documentId });
  const save = useMutation(api.documents.setAccess);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<ShareValue>(EMPTY_SHARE);
  const [busy, setBusy] = useState(false);
  if (!details) return null;
  const current: ShareValue = {
    roles: details.roles,
    users: details.people.filter((p) => !p.expired).map((p) => p._id),
    departments: details.departments,
    until: Object.fromEntries(details.people.filter((p) => p.until && !p.expired).map((p) => [p._id, p.until as number])),
  };
  const shared = shareCount(current) > 0;
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3">
      {details.sourcePath && <p className="text-[0.62rem] text-muted-foreground">Imported from <span className="font-medium text-navy">{details.sourcePath}</span></p>}
      <p className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-navy/60">Shared with</p>
      {shared ? (
        <ul className="space-y-1 text-[0.64rem] text-navy">
          {details.people.map((p) => (
            <li key={p._id} className={p.expired ? "text-muted-foreground line-through" : undefined}>
              {p.name}
              <span className="text-muted-foreground"> · {p.until ? `${p.expired ? "ended" : "until"} ${isoDay(p.until)}` : p.email}</span>
            </li>
          ))}
          {details.departments.map((d) => <li key={d}>{d} department</li>)}
          {details.roles.map((r) => <li key={r}>{SHARE_ROLES.find(([k]) => k === r)?.[1] ?? r}</li>)}
        </ul>
      ) : (
        <p className="text-[0.62rem] text-muted-foreground">No one specific: the classification default applies.</p>
      )}
      {details.canManage && shared && (
        <div className="space-y-1 pt-1">
          <p className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-navy/60">Opened by</p>
          {details.receipts.length === 0 ? (
            <p className="text-[0.62rem] text-muted-foreground">No one it was shared with has opened it yet.</p>
          ) : (
            <ul className="space-y-1 text-[0.62rem] text-navy">
              {details.receipts.map((r) => (
                <li key={r.userId}>
                  {r.name}
                  <span className="text-muted-foreground"> · first {formatDateTime(r.firstOpenedAt)}{r.opens > 1 ? ` · ${r.opens} times, last ${formatDateTime(r.lastOpenedAt)}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {canManage && !editing && (
        <Button size="sm" variant="outline" className="w-full cursor-pointer rounded-none border-navy text-[0.62rem] text-navy hover:bg-navy hover:text-paper" onClick={() => { setValue(current); setEditing(true); }}>
          {shared ? "Change who can open it" : "Share with people or departments"}
        </Button>
      )}
      {canManage && editing && (
        <div className="space-y-3 border border-border bg-paper p-3">
          <SharePicker value={value} onChange={setValue} disabled={busy} />
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} className="flex-1 cursor-pointer rounded-none bg-deep-navy text-[0.62rem] text-paper hover:bg-navy" onClick={async () => {
              setBusy(true);
              try {
                await save({ documentIds: [documentId], accessRoles: value.roles, accessUsers: value.users, accessDepartments: value.departments, accessUntil: value.until });
                toast.success("Sharing updated.");
                setEditing(false);
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not update sharing.");
              } finally {
                setBusy(false);
              }
            }}>{busy ? "Saving…" : "Save"}</Button>
            <Button size="sm" variant="ghost" disabled={busy} className="cursor-pointer rounded-none text-[0.62rem]" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
