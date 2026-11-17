import { useMemo, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CATEGORIES } from "@/lib/taxonomy";
import { useAuth } from "@/hooks/use-auth";
import { EMPTY_SHARE, SharePicker, type ShareValue } from "@/components/share-picker";
import { FolderUp, HardDrive, Loader2 } from "lucide-react";
import { driveConfigured, pickFromDrive } from "@/lib/google-drive";
import { cn } from "@/lib/utils";

const ALLOWED = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "txt", "md", "png", "jpg", "jpeg", "webp", "svg"];
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 500;
const CONTRIBUTORS = ["admin", "ceo", "ops", "lead", "manager", "collaborator", "finance", "comms", "partnerships"];
const PUBLISHERS = ["admin", "ceo", "ops"];

type Entry = {
  key: string;
  path: string;
  name: string;
  size: number;
  load: () => Promise<Blob>;
  status: "ready" | "skipped" | "uploading" | "done" | "error";
  reason?: string;
  documentId?: Id<"documents">;
  ref?: string;
  hash?: string;
  duplicate?: { ref: string; title: string; documentId: Id<"documents"> | null; how: string };
};

async function sha256(blob: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");
const titleOf = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Why a file can't come in, or undefined when it can. */
function skipReason(path: string, size: number): string | undefined {
  const name = path.split("/").pop() ?? path;
  if (name.startsWith(".") || path.includes("__MACOSX/") || /^(thumbs\.db|desktop\.ini)$/i.test(name)) return "System file";
  const ext = extOf(name);
  if (["gdoc", "gsheet", "gslides", "gform", "gdraw"].includes(ext)) return "Google shortcut: download it from Drive as Word, Excel or PowerPoint first";
  if (ext === "zip") return "ZIP inside a ZIP: extract it first";
  if (!ALLOWED.includes(ext)) return `.${ext || "?"} files aren't supported`;
  if (size > MAX_BYTES) return "Larger than 25 MB";
  return undefined;
}

function makeEntry(path: string, size: number, load: () => Promise<Blob>): Entry {
  const clean = path.replace(/\\/g, "/").replace(/^\/+/, "");
  const reason = skipReason(clean, size);
  return { key: `${clean}#${size}#${Math.random().toString(36).slice(2, 7)}`, path: clean, name: clean.split("/").pop() ?? clean, size, load, status: reason ? "skipped" : "ready", reason };
}

/** Every file inside a ZIP. A ZIP from Google Drive keeps its folders. */
async function zipEntries(file: File): Promise<Entry[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(file);
  const base = file.name.replace(/\.zip$/i, "");
  const files = Object.values(zip.files).filter((f) => !f.dir);
  const tops = new Set(files.map((f) => f.name.split("/")[0]));
  const prefix = tops.size === 1 && files.every((f) => f.name.includes("/")) ? "" : `${base}/`;
  return files.map((f) => {
    const size = (f as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
    return makeEntry(`${prefix}${f.name}`, size, () => f.async("blob"));
  });
}

async function fromFiles(list: File[]): Promise<Entry[]> {
  const out: Entry[] = [];
  for (const file of list) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || (file as File & { relPath?: string }).relPath || file.name;
    if (extOf(file.name) === "zip") {
      try { out.push(...(await zipEntries(file))); } catch { out.push({ ...makeEntry(rel, file.size, async () => file), status: "skipped", reason: "Couldn't open this ZIP" }); }
    } else out.push(makeEntry(rel, file.size, async () => file));
  }
  return out;
}

/** Files from a drag and drop, walking into dropped folders. */
async function droppedFiles(event: DragEvent): Promise<File[]> {
  const items = Array.from(event.dataTransfer.items ?? []);
  const entries = items.map((i) => (i as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];
  if (!entries.length) return Array.from(event.dataTransfer.files);
  const files: File[] = [];
  const walk = async (entry: FileSystemEntry, path: string): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
      Object.defineProperty(file, "relPath", { value: `${path}${file.name}` });
      files.push(file);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      let batch: FileSystemEntry[] = [];
      do {
        batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
        for (const child of batch) await walk(child, `${path}${entry.name}/`);
      } while (batch.length > 0);
    }
  };
  for (const entry of entries) await walk(entry, "");
  return files;
}

/** Text the Hub can show or search, read in the browser. */
async function readText(file: File): Promise<{ content?: string; fileText?: string }> {
  const ext = extOf(file.name);
  try {
    if (ext === "docx") {
      const { docxToMarkdown } = await import("@/components/rich-editor");
      return { content: await docxToMarkdown(file) };
    }
    if (ext === "md" || ext === "txt") return { content: await file.text() };
    if (["pdf", "xlsx", "xls", "csv"].includes(ext)) {
      const { extractFileText } = await import("@/components/file-preview");
      return { fileText: await extractFileText(file) };
    }
  } catch {
    /* The file still comes in; it just isn't searchable by its text. */
  }
  return {};
}

export function ImportDialog() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [reading, setReading] = useState(false);
  const [running, setRunning] = useState(false);
  const [category, setCategory] = useState("governance");
  const [classification, setClassification] = useState<"internal" | "confidential" | "restricted">("internal");
  const [folderTags, setFolderTags] = useState(true);
  const [publish, setPublish] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [share, setShare] = useState<ShareValue>(EMPTY_SHARE);
  const [dragging, setDragging] = useState(false);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [checking, setChecking] = useState(0);
  const convex = useConvex();
  const cancel = useRef(false);
  const folderInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const projects = useQuery(api.projects.list);
  const uploadUrl = useMutation(api.documents.generateUploadUrl);
  const importFile = useMutation(api.documents.importFile);

  const isSkippedDuplicate = (e: Entry) => skipDuplicates && Boolean(e.duplicate);
  const ready = entries.filter((e) => e.status === "ready" && !isSkippedDuplicate(e));
  const duplicates = entries.filter((e) => e.status === "ready" && e.duplicate);
  const done = entries.filter((e) => e.status === "done");
  const failed = entries.filter((e) => e.status === "error");
  const skipped = entries.filter((e) => e.status === "skipped");
  const total = ready.length + done.length + failed.length + entries.filter((e) => e.status === "uploading").length;
  const folders = useMemo(() => Array.from(new Set(entries.filter((e) => e.status !== "skipped").map((e) => folderOf(e.path) || "(top level)"))), [entries]);

  if (!CONTRIBUTORS.includes(role)) return null;

  /** Fingerprint each new file and ask the Hub which ones it already has. */
  const checkDuplicates = async (fresh: Entry[], earlier: Entry[]) => {
    const todo = fresh.filter((e) => e.status === "ready");
    if (!todo.length) return;
    setChecking(todo.length);
    const seen = new Map(earlier.filter((e) => e.hash).map((e) => [e.hash!, e]));
    const hashed: { key: string; hash: string; name: string; size: number }[] = [];
    for (const e of todo) {
      try {
        const blob = await e.load();
        const hash = await sha256(blob);
        const size = e.size || blob.size;
        const twin = seen.get(hash);
        patch(e.key, { hash, size, ...(twin ? { duplicate: { ref: "this batch", title: twin.name, documentId: null, how: "same file twice in this import" } } : {}) });
        if (!twin) seen.set(hash, e);
        hashed.push({ key: e.key, hash, name: e.name, size });
      } catch {
        /* Unreadable here; it will report its own error at import. */
      }
      setChecking((n) => Math.max(0, n - 1));
    }
    try {
      for (let i = 0; i < hashed.length; i += 100) {
        const hits = await convex.query(api.documents.findDuplicates, { files: hashed.slice(i, i + 100) });
        for (const h of hits) patch(h.key, { duplicate: { ref: h.ref, title: h.title, documentId: h.documentId, how: h.how } });
      }
    } catch {
      toast.warning("Couldn't check for duplicates; the files can still be imported.");
    }
    setChecking(0);
  };

  const addDrive = async () => {
    setReading(true);
    try {
      const files = await pickFromDrive();
      const next = files.map((f) => makeEntry(f.path, f.size, f.load));
      setEntries((prev) => [...prev, ...next]);
      void checkDuplicates(next, entries);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't open Google Drive.");
    } finally {
      setReading(false);
    }
  };

  const add = async (files: File[]) => {
    if (!files.length) return;
    setReading(true);
    try {
      const next = await fromFiles(files);
      void checkDuplicates(next, entries);
      setEntries((prev) => {
        const all = [...prev, ...next];
        if (all.filter((e) => e.status === "ready").length > MAX_FILES) toast.warning(`Up to ${MAX_FILES} files at a time; import the rest in another batch.`);
        let count = 0;
        return all.map((e) => (e.status === "ready" && ++count > MAX_FILES ? { ...e, status: "skipped", reason: "Over 500 files in this batch" } : e));
      });
    } finally {
      setReading(false);
    }
  };

  const patch = (key: string, change: Partial<Entry>) => setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, ...change } : e)));

  const run = async () => {
    cancel.current = false;
    setRunning(true);
    const batch = `${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${ready.length} files`;
    const queue = [...ready];
    const worker = async () => {
      while (queue.length && !cancel.current) {
        const entry = queue.shift()!;
        patch(entry.key, { status: "uploading" });
        try {
          const blob = await entry.load();
          if (blob.size > MAX_BYTES) throw new Error("Larger than 25 MB");
          const file = new File([blob], entry.name, { type: blob.type });
          const text = await readText(file);
          const url = await uploadUrl();
          const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
          if (!res.ok) throw new Error("Upload failed");
          const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
          const path = folderOf(entry.path);
          const tags = folderTags ? path.split("/").filter(Boolean).slice(-3) : [];
          const result = await importFile({
            batch,
            storageId,
            fileName: entry.name,
            fileSize: file.size,
            path,
            title: titleOf(entry.name),
            category,
            classification,
            tags,
            content: text.content,
            fileText: text.fileText,
            publish,
            projectId: projectId ? (projectId as Id<"projects">) : undefined,
            accessRoles: share.roles,
            accessUsers: share.users,
            accessDepartments: share.departments,
            accessUntil: share.until,
            contentHash: entry.hash,
          });
          patch(entry.key, { status: "done", documentId: result.documentId, ref: result.ref });
        } catch (error) {
          patch(entry.key, { status: "error", reason: error instanceof Error ? error.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Failed" });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setRunning(false);
    toast.success(cancel.current ? "Import stopped." : "Import finished.");
  };

  const reset = () => { setEntries([]); setShare(EMPTY_SHARE); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!running) { setOpen(o); if (!o) reset(); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="cursor-pointer rounded-none border-navy text-navy hover:bg-navy hover:text-paper">
          <FolderUp className="mr-2 size-4" /> Import folder or ZIP
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-5xl gap-0 overflow-y-auto rounded-none border-border bg-card p-0 sm:max-w-5xl">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Bulk import</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Import a folder or ZIP</DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Bring in a whole folder from your computer, or a ZIP (for example one downloaded from Google Drive). Each file becomes its own record, keeps its folder path, and can be shared with named people, departments or roles.
          </DialogDescription>
        </div>

        <div className="grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="space-y-4 px-6 py-5">
            <input ref={folderInput} type="file" multiple className="hidden" {...({ webkitdirectory: "", directory: "" } as Record<string, string>)} onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
            <input ref={fileInput} type="file" multiple className="hidden" accept={[".zip", ...ALLOWED.map((x) => `.${x}`)].join(",")} onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={async (e) => { e.preventDefault(); setDragging(false); if (!running) await add(await droppedFiles(e)); }}
              className={cn("flex flex-col items-center gap-3 border-2 border-dashed px-4 py-7 text-center transition-colors", dragging ? "border-[#33CC7A] bg-[#33CC7A]/10" : "border-border bg-paper")}
            >
              <FolderUp className="size-7 text-navy/60" />
              <p className="text-[0.78rem] font-semibold text-navy">Drop a folder, ZIP or files here</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" size="sm" disabled={running || reading} onClick={() => folderInput.current?.click()} className="cursor-pointer rounded-none bg-navy text-[0.7rem] text-paper hover:bg-deep-navy">Choose a folder</Button>
                <Button type="button" size="sm" variant="outline" disabled={running || reading} onClick={() => fileInput.current?.click()} className="cursor-pointer rounded-none border-navy text-[0.7rem] text-navy">Choose ZIP or files</Button>
                <Button type="button" size="sm" variant="outline" disabled={running || reading || !driveConfigured} title={driveConfigured ? "Pick files and folders from Google Drive" : "Google Drive isn't connected yet: an administrator adds the Google keys in Vercel"} onClick={() => void addDrive()} className="cursor-pointer rounded-none border-navy text-[0.7rem] text-navy">
                  <HardDrive className="mr-1.5 size-3.5" /> From Google Drive
                </Button>
              </div>
              {!driveConfigured && <p className="text-[0.6rem] text-muted-foreground">Google Drive isn't connected yet. Until it is, download a Drive folder as a ZIP and choose it here.</p>}
              <p className="text-[0.6rem] leading-4 text-muted-foreground">PDF, Word, Excel, PowerPoint, CSV, text and images, up to 25 MB each and 500 per batch. Google Docs shortcuts must be downloaded from Drive first.</p>
            </div>

            {reading && <p className="flex items-center gap-2 text-[0.7rem] text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Reading files…</p>}
            {checking > 0 && <p className="flex items-center gap-2 text-[0.7rem] text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Checking for files already in the Hub… {checking} left</p>}
            {duplicates.length > 0 && (
              <label className="flex items-start gap-2 border-l-2 border-amber-500 bg-amber-50 px-3 py-2 text-[0.68rem] text-navy">
                <Checkbox checked={skipDuplicates} disabled={running} onCheckedChange={(c) => setSkipDuplicates(c === true)} className="mt-0.5 size-3.5" />
                <span>{duplicates.length} {duplicates.length === 1 ? "file is" : "files are"} already in the Hub. Skip {duplicates.length === 1 ? "it" : "them"} (recommended)</span>
              </label>
            )}

            {entries.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="eyebrow text-navy/60">{entries.length} files · {folders.length} {folders.length === 1 ? "folder" : "folders"}</p>
                  <p className="text-[0.62rem] text-muted-foreground">
                    {done.length > 0 && <span className="text-[#1A8F52]">{done.length} imported · </span>}
                    {ready.length} to import{skipped.length > 0 && ` · ${skipped.length} skipped`}{failed.length > 0 && <span className="text-red-700"> · {failed.length} failed</span>}
                  </p>
                </div>
                {running && <Progress value={total ? ((done.length + failed.length) / total) * 100 : 0} className="h-1.5 rounded-none" />}
                <ul className="max-h-[22rem] divide-y divide-border overflow-y-auto border border-border bg-paper">
                  {entries.map((e) => (
                    <li key={e.key} className="flex items-start justify-between gap-3 px-3 py-2 text-[0.68rem]">
                      <div className="min-w-0">
                        <p className={cn("truncate font-medium", e.status === "skipped" ? "text-muted-foreground line-through" : "text-navy")}>{e.name}</p>
                        <p className="truncate text-[0.6rem] text-muted-foreground">{folderOf(e.path) || "Top level"}{e.size ? ` · ${kb(e.size)}` : ""}{e.reason ? ` · ${e.reason}` : ""}</p>
                        {e.duplicate && e.status !== "done" && (
                          <p className="truncate text-[0.6rem] text-amber-700">
                            Already in the Hub ({e.duplicate.how}):{" "}
                            {e.duplicate.documentId ? <Link to={`/documents/${e.duplicate.documentId}`} target="_blank" className="underline">{e.duplicate.ref} · {e.duplicate.title}</Link> : `${e.duplicate.ref === "this batch" ? "" : `${e.duplicate.ref} · `}${e.duplicate.title}`}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-[0.58rem] font-semibold uppercase tracking-[0.08em]">
                        {e.status === "done" && e.documentId ? <Link to={`/documents/${e.documentId}`} className="text-[#1A8F52] underline" target="_blank">{e.ref}</Link>
                          : e.status === "uploading" ? <Loader2 className="size-3.5 animate-spin text-navy" />
                          : e.status === "error" ? <span className="text-red-700">Failed</span>
                          : e.status === "skipped" || isSkippedDuplicate(e) ? <span className="text-muted-foreground">Skipped</span>
                          : <button type="button" disabled={running} className="cursor-pointer text-muted-foreground hover:text-navy" onClick={() => setEntries((prev) => prev.filter((x) => x.key !== e.key))}>Remove</button>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-5 border-t border-border bg-sand/40 px-6 py-5 lg:border-l lg:border-t-0">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="import-category" className="eyebrow text-navy/60">Collection</Label>
                <select id="import-category" value={category} disabled={running} onChange={(e) => setCategory(e.target.value)} className="h-9 w-full rounded-none border border-border bg-card px-2.5 text-sm">
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="import-classification" className="eyebrow text-navy/60">Classification</Label>
                <select id="import-classification" value={classification} disabled={running} onChange={(e) => setClassification(e.target.value as typeof classification)} className="h-9 w-full rounded-none border border-border bg-card px-2.5 text-sm">
                  <option value="internal">Internal</option>
                  <option value="confidential">Confidential</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="import-project" className="eyebrow text-navy/60">Project or event (optional)</Label>
                <select id="import-project" value={projectId} disabled={running} onChange={(e) => setProjectId(e.target.value)} className="h-9 w-full rounded-none border border-border bg-card px-2.5 text-sm">
                  <option value="">None</option>
                  {projects?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <label className="flex items-start gap-2 text-[0.7rem] text-navy">
              <Checkbox checked={folderTags} disabled={running} onCheckedChange={(c) => setFolderTags(c === true)} className="mt-0.5 size-3.5" />
              <span>Tag each record with its folder names, so the folder structure stays searchable</span>
            </label>
            {PUBLISHERS.includes(role) && (
              <label className="flex items-start gap-2 text-[0.7rem] text-navy">
                <Checkbox checked={publish} disabled={running} onCheckedChange={(c) => setPublish(c === true)} className="mt-0.5 size-3.5" />
                <span>Publish straight away (otherwise they come in as drafts to review)</span>
              </label>
            )}
            <div className="space-y-2 border-t border-border pt-4">
              <p className="eyebrow text-navy/60">Who can open these files</p>
              <SharePicker value={share} onChange={setShare} disabled={running} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row-reverse sm:items-center">
          {running ? (
            <Button type="button" variant="outline" className="cursor-pointer rounded-none" onClick={() => { cancel.current = true; }}>Stop after current files</Button>
          ) : (
            <Button type="button" disabled={ready.length === 0 || reading || checking > 0} onClick={() => void run()} className="cursor-pointer rounded-none bg-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-deep-navy">
              {checking > 0 ? "Checking…" : `Import ${ready.length} ${ready.length === 1 ? "file" : "files"}`}
            </Button>
          )}
          {!running && entries.length > 0 && <Button type="button" variant="ghost" className="cursor-pointer rounded-none" onClick={reset}>Clear list</Button>}
          {done.length > 0 && !running && <p className="text-[0.66rem] text-muted-foreground sm:mr-auto">{done.length} records added. Each one shows its folder path and can be shared again from its own page.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
