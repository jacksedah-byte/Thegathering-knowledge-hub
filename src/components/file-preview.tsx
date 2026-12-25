/** View PDF, Word, Excel and PowerPoint files in the browser without downloading them. */
import { useEffect, useState } from "react";
import type { Id } from "@/convex/_generated/dataModel";
import { DownloadGate, useDownloadAccess, useRecordDownload } from "@/components/download-access";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";

export type PreviewFile = { url: string; format: string; label: string; siblings?: { url: string; format: string; label: string }[] };

function useFileBuffer(url: string, enabled: boolean) {
  const [state, setState] = useState<{ buf?: ArrayBuffer; error?: string }>({});
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((buf) => !cancelled && setState({ buf }))
      .catch((e) => !cancelled && setState({ error: e instanceof Error ? e.message : "Could not load the file." }));
    return () => {
      cancelled = true;
    };
  }, [url, enabled]);
  return state;
}

function WordPreview({ url }: { url: string }) {
  const { buf, error } = useFileBuffer(url, true);
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    if (!buf) return;
    import("mammoth").then(({ default: mammoth }) => mammoth.convertToHtml({ arrayBuffer: buf })).then((r) => setHtml(r.value)).catch(() => setHtml("<p>Could not display this file.</p>"));
  }, [buf]);
  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (html === null) return <Loading />;
  return <div className="document-prose rich-editor-area mx-auto my-6 max-w-4xl bg-white px-10 py-10 shadow-sm" dangerouslySetInnerHTML={{ __html: html }} />;
}

function SheetPreview({ url }: { url: string }) {
  const { buf, error } = useFileBuffer(url, true);
  const [sheets, setSheets] = useState<{ name: string; html: string }[] | null>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!buf) return;
    import("xlsx").then((XLSX) => {
      const wb = XLSX.read(buf, { type: "array" });
      setSheets(wb.SheetNames.map((name) => ({ name, html: XLSX.utils.sheet_to_html(wb.Sheets[name], { header: "", footer: "" }) })));
    }).catch(() => setSheets([]));
  }, [buf]);
  if (error) return <p className="p-6 text-sm text-destructive">{error}</p>;
  if (!sheets) return <Loading />;
  if (!sheets.length) return <p className="p-6 text-sm">Could not display this workbook.</p>;
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 border-b border-border bg-paper px-3 py-2" role="tablist">
        {sheets.map((s, i) => (
          <button key={s.name} role="tab" aria-selected={i === active} onClick={() => setActive(i)} className={`cursor-pointer px-3 py-1 font-display text-[0.64rem] font-semibold ${i === active ? "bg-navy text-paper" : "text-navy hover:bg-sand"}`}>
            {s.name}
          </button>
        ))}
      </div>
      <div className="sheet-preview flex-1 overflow-auto bg-white p-3" dangerouslySetInnerHTML={{ __html: sheets[active].html }} />
    </div>
  );
}

const Loading = () => (
  <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
    <Loader2 className="mr-2 size-4 animate-spin" /> Loading preview…
  </div>
);

export function FilePreviewDialog({ file, onClose, documentId }: { file: PreviewFile; onClose: () => void; documentId?: Id<"documents"> }) {
  // Decks are shown through their PDF copy when one is attached.
  const pdfTwin = file.format === "PPTX" ? file.siblings?.find((s) => s.format === "PDF") : undefined;
  const format = pdfTwin ? "PDF" : file.format;
  const url = pdfTwin ? pdfTwin.url : file.url;
  const { allowed } = useDownloadAccess(documentId);
  const record = useRecordDownload();
  // Without download access the PDF viewer's own download and print buttons are hidden.
  const pdfUrl = allowed ? url : `${url}#toolbar=0&navpanes=0`;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[96dvh] w-[98vw] max-w-none flex-col gap-0 rounded-none border-border bg-card p-0">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="min-w-0">
            <DialogTitle className="truncate text-sm font-semibold text-deep-navy">{file.label}</DialogTitle>
            <DialogDescription className="text-[0.66rem] text-muted-foreground">
              {pdfTwin ? "Slides shown from the PDF copy of this deck" : `${format} preview`}
            </DialogDescription>
          </div>
          <DownloadGate documentId={documentId} title={file.label} className="mr-8">
            <Button asChild size="sm" variant="outline" className="mr-8 rounded-none">
              <a href={file.url} download onClick={() => void record(`${file.format} file`, documentId)}>
                <Download className="mr-1.5 size-3.5" /> Download {file.format}
              </a>
            </Button>
          </DownloadGate>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-sand/40">
          {format === "PDF" && <iframe key={pdfUrl} title={file.label} src={pdfUrl} className="h-full w-full border-0 bg-white" />}
          {format === "DOCX" && <WordPreview url={url} />}
          {format === "XLSX" && <SheetPreview url={url} />}
          {format === "PPTX" && <p className="p-6 text-sm text-navy">This deck has no PDF copy to preview yet.</p>}
          {!["PDF", "DOCX", "XLSX", "PPTX"].includes(format) && <p className="p-6 text-sm text-navy">Preview isn't available for this file type.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Pull searchable text out of an uploaded file, in the browser: PDF, Word, Excel/CSV and text files. */
export async function extractFileText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = await file.arrayBuffer();
  if (name.endsWith(".pdf")) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join(" ") : text;
  }
  if (name.endsWith(".docx")) {
    const { default: mammoth } = await import("mammoth");
    return (await mammoth.extractRawText({ arrayBuffer: buf })).value;
  }
  if (/\.(xlsx|xls|csv)$/.test(name)) {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buf, { type: "array" });
    return wb.SheetNames.map((n) => XLSX.utils.sheet_to_csv(wb.Sheets[n])).join("\n");
  }
  if (/\.(txt|md)$/.test(name)) return new TextDecoder().decode(buf);
  return "";
}
