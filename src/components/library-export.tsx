/** Full library backup: every document as Markdown, registers as CSV, and a manifest, in one ZIP. */
import { useState } from "react";
import { useConvex, useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { DatabaseBackup, Loader2 } from "lucide-react";
import { FOLDERS, folderOf } from "@/lib/taxonomy";

const safe = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 120);
const csv = (rows: Record<string, unknown>[]) => {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [keys.map(esc).join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
};

export function LibraryExport() {
  const convex = useConvex();
  const record = useMutation(api.personal.recordExport);
  const [busy, setBusy] = useState(false);
  return (
    <section className="border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <DatabaseBackup className="size-4 text-navy" />
        <h3 className="font-display text-sm font-bold text-deep-navy">Back up the library</h3>
      </div>
      <p className="mt-2 text-[0.72rem] leading-5 text-muted-foreground">
        Downloads a ZIP with every document (Markdown, in its folder), templates, knowledge articles, the live registers as CSV, and a manifest of attached files. Keep it somewhere safe and offline. The export is logged.
      </p>
      <Button
        size="sm"
        disabled={busy}
        className="mt-3 cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy"
        onClick={async () => {
          setBusy(true);
          try {
            const data = await convex.query(api.personal.exportLibrary, {});
            if (!data) throw new Error("Administrators only.");
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            const date = new Date(data.exportedAt).toISOString().slice(0, 10);
            for (const d of data.documents) {
              const f = folderOf({ folder: d.folder, category: d.category, status: d.status });
              const dir = `documents/${f} ${FOLDERS.find((x) => x.key === f)?.label ?? ""}`.trim();
              const head = `---\nref: ${d.ref}\ntitle: ${d.title}\nversion: ${d.version}\nstatus: ${d.status}\nclassification: ${d.classification}\nowner: ${d.owner}\nreviewDate: ${d.reviewDate ?? ""}\napprovedBy: ${d.approvedBy ?? ""}\n---\n\n`;
              zip.file(`${safe(dir)}/${safe(`${d.ref} ${d.title}`)}.md`, head + (d.content || `# ${d.title}\n\n${d.description}\n`));
            }
            for (const t of data.templates) zip.file(`templates/${safe(t.title)}.md`, t.body);
            for (const a of data.articles) zip.file(`knowledge/${safe(a.slug)}.md`, `# ${a.title}\n\n${a.body}`);
            for (const [k, rows] of Object.entries(data.registers)) zip.file(`registers/${k}.csv`, csv(rows as Record<string, unknown>[]));
            zip.file("manifest.json", JSON.stringify({ exportedAt: data.exportedAt, exportedBy: data.exportedBy, documents: data.documents.map((d) => ({ ...d, content: undefined })) }, null, 1));
            const blob = await zip.generateAsync({ type: "blob" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `Knowledge Hub backup ${date}.zip`;
            a.click();
            URL.revokeObjectURL(a.href);
            await record({ documents: data.documents.length });
            toast.success(`Backup downloaded: ${data.documents.length} documents.`);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "The export failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <DatabaseBackup className="mr-2 size-4" />} Download backup (ZIP)
      </Button>
    </section>
  );
}
