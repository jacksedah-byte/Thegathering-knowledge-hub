import { useEffect, useState } from "react";
import { Download, RefreshCw, Share, X } from "lucide-react";
import { toast } from "sonner";
import {
  applyUpdate,
  canInstall,
  isIosSafari,
  isStandalone,
  onInstallAvailable,
  promptInstall,
  registerForUpdates,
  takeUpdatedNotice,
} from "@/lib/app-updates";

/**
 * One small card for installed-app upkeep: it offers to install the Hub, and it
 * tells the user when a new build is ready so they reload instead of running an
 * old copy.
 */
export function AppUpdate() {
  const [updateReady, setUpdateReady] = useState(false);
  const [installable, setInstallable] = useState(() => canInstall());
  const [standalone, setStandalone] = useState(() => isStandalone());
  const [showIosTip, setShowIosTip] = useState(false);
  const [closed, setClosed] = useState(false);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (takeUpdatedNotice()) toast.success("The Hub is updated to the newest version.");
    const stop = registerForUpdates(() => setUpdateReady(true));
    const stopInstall = onInstallAvailable(() => setInstallable(canInstall()));
    return () => {
      stop();
      stopInstall();
    };
  }, []);

  // A ready update also raises an in-app notice, so it is seen on any page.
  useEffect(() => {
    if (!updateReady) return;
    const id = toast("A new version of the Hub is ready.", {
      id: "hub-update-ready",
      description: "Reload to get the newest features.",
      duration: 15000,
      action: {
        label: "Reload now",
        onClick: () => {
          setWorking(true);
          applyUpdate();
        },
      },
    });
    return () => {
      toast.dismiss(id);
    };
  }, [updateReady]);

  // Every browser gets the install card: some offer the prompt, the rest need the menu steps.
  const showInstall = !updateReady && !standalone;
  if (closed || (!updateReady && !showInstall)) return null;

  async function install() {
    if (installable) {
      setWorking(true);
      const accepted = await promptInstall();
      setWorking(false);
      if (accepted) setClosed(true);
      else setInstallable(canInstall());
      return;
    }
    setShowIosTip((open) => !open);
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(4.85rem+env(safe-area-inset-bottom))] z-[70] sm:inset-x-auto sm:right-5 sm:w-[23rem] lg:bottom-5">
      <div className="flex items-start gap-3 border border-border bg-card p-4 shadow-[0_18px_45px_-20px_rgba(17,34,54,0.45)]">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-navy text-paper">
          {updateReady ? <RefreshCw className="size-4" /> : <Download className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[0.6rem] uppercase tracking-[0.18em] text-green-dark">
            {updateReady ? "App update" : "Install the Hub"}
          </p>
          <p className="mt-1 font-display text-sm font-semibold text-card-foreground">
            {updateReady ? "A new version is ready." : "Keep the Hub on this device."}
          </p>
          <p className="mt-1 text-[0.72rem] leading-5 text-muted-foreground">
            {updateReady
              ? "Reload to get the newest features. Your records stay as they are."
              : "Open it like an app: its own icon, full screen, and quick access."}
          </p>

          {showIosTip && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.7rem] leading-5 text-muted-foreground">
              <Share className="mt-0.5 size-3.5 shrink-0 text-green-dark" />
              {isIosSafari()
                ? "Tap the Share button in Safari, then choose Add to Home Screen."
                : "Open the browser menu, then choose Install app or Add to Home screen."}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {updateReady ? (
              <button
                type="button"
                onClick={() => {
                  setWorking(true);
                  applyUpdate();
                }}
                disabled={working}
                className="cursor-pointer border border-navy bg-navy px-3 py-1.5 font-display text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-paper transition-colors hover:bg-deep-navy disabled:opacity-60"
              >
                {working ? "Updating…" : "Reload now"}
              </button>
            ) : (
              <button
                type="button"
                onClick={install}
                disabled={working}
                className="cursor-pointer border border-navy bg-navy px-3 py-1.5 font-display text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-paper transition-colors hover:bg-deep-navy disabled:opacity-60"
              >
                {working ? "Opening…" : installable ? "Install" : "How to install"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setClosed(true)}
              className="cursor-pointer px-1 font-display text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground hover:text-deep-navy"
            >
              Later
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setClosed(true)}
          className="cursor-pointer text-muted-foreground transition-colors hover:text-deep-navy"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
