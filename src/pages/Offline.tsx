import { useState } from "react";
import { Link } from "react-router";
import { BookmarkPlus, Download, Trash2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { clearDocs, removeDoc, savedDocs, type OfflineDoc } from "@/lib/offline";
import { formatDateTime } from "@/lib/taxonomy";

/** Records saved on this device for reading without a network connection. */
export default function OfflinePage() {
  const [docs, setDocs] = useState<OfflineDoc[]>(() => savedDocs());
  const [online] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  function refresh() {
    setDocs(savedDocs());
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Offline reading"
        title="Saved on this device"
        description="Records you saved for offline reading. They stay on this device only, so remove them on a shared phone or computer."
        actions={
          docs.length > 0 ? (
            <Button
              variant="outline"
              className="rounded-none border-border"
              onClick={() => {
                if (!window.confirm("Remove every saved offline copy from this device?")) return;
                clearDocs();
                refresh();
                toast.success("All offline copies removed from this device.");
              }}
            >
              <Trash2 className="mr-2 size-4" /> Remove all
            </Button>
          ) : undefined
        }
      />

      <p className="mt-4 inline-flex items-center gap-2 border border-border bg-card px-3 py-2 text-[0.72rem] text-muted-foreground">
        {online ? <Download className="size-3.5" /> : <WifiOff className="size-3.5" />}
        {online
          ? "You are online. Open any record and choose Save offline to add it here."
          : "You are offline. Saved records below still open."}
      </p>

      {docs.length === 0 ? (
        <div className="mt-6 border border-dashed border-border bg-card px-5 py-10 text-center">
          <BookmarkPlus className="mx-auto size-5 text-navy/40" />
          <p className="mt-3 font-display text-sm font-semibold text-deep-navy">
            No offline copies yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-[0.72rem] leading-5 text-muted-foreground">
            Open a document and choose Save offline. The installed app can then open that copy without a network connection.
          </p>
          <Button asChild variant="outline" className="mt-4 rounded-none border-border">
            <Link to="/documents">Open documents</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 border-t border-border">
          {docs.map((d) => (
            <li
              key={d.id}
              className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <Link
                  to={`/documents/${d.id}`}
                  className="font-display text-sm font-semibold text-deep-navy hover:text-green"
                >
                  {d.title}
                </Link>
                <p className="mt-1 text-[0.64rem] text-muted-foreground">
                  <span className="font-mono">{d.ref}</span> · v{d.version} · saved {formatDateTime(d.savedAt)}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 rounded-none border-border"
                onClick={() => {
                  removeDoc(d.id);
                  refresh();
                  toast.success("Offline copy removed from this device.");
                }}
              >
                <Trash2 className="mr-1.5 size-3.5" /> Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
