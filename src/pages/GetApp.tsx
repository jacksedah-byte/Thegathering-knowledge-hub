import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  BellRing,
  Check,
  Download,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";
import { LogoHorizontal } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  canInstall,
  isIosSafari,
  isStandalone,
  onInstallAvailable,
  promptInstall,
} from "@/lib/app-updates";

const HUB_URL = "https://hub.thegatheringandco.online";

/** Where to get the Hub on each kind of device, with a one-tap install when the browser allows it. */
export function GetAppPage() {
  const [installable, setInstallable] = useState(() => canInstall());
  const [standalone, setStandalone] = useState(() => isStandalone());
  const [working, setWorking] = useState(false);
  const [tip, setTip] = useState<"ios" | "menu" | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    const stop = onInstallAvailable(() => setInstallable(canInstall()));
    const onInstalled = () => setStandalone(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      stop();
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void import("qrcode")
      .then((QR) => QR.toDataURL(HUB_URL, { width: 320, margin: 1, color: { dark: "#112236", light: "#FAF5F0" } }))
      .then((url) => {
        if (alive) setQr(url);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  async function install() {
    if (installable) {
      setWorking(true);
      const accepted = await promptInstall();
      setWorking(false);
      if (accepted) setStandalone(true);
      else setInstallable(canInstall());
      return;
    }
    setTip(isIosSafari() ? "ios" : "menu");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(HUB_URL);
      setTip("menu");
    } catch {
      setTip("menu");
    }
  }

  return (
    <div className="min-h-screen bg-paper text-foreground">
      <header className="border-b border-border bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-7">
          <Link to="/" aria-label="The Gathering & Co. Knowledge Hub home">
            <LogoHorizontal compact adaptive className="!h-8 !w-auto" />
          </Link>
          <Link
            to="/"
            className="font-display text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-navy"
          >
            Back to the Hub
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-7">
        <section className="relative overflow-hidden border border-border bg-card px-5 py-8 sm:px-9 sm:py-10">
          <img
            aria-hidden
            alt=""
            src="/brand/watermark-circle-on-light.svg"
            className="pointer-events-none absolute -right-16 -top-16 w-56 select-none opacity-50"
          />
          <div className="relative max-w-2xl">
            <p className="eyebrow flex items-center gap-1.5 text-navy/60">
              <Smartphone className="size-3.5 text-green-dark" /> The Hub as an app
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-deep-navy sm:text-3xl">
              Keep the Knowledge Hub on your phone and computer.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
              The Hub installs like an app. It gets its own icon, opens full screen, and tells
              you when notices and new versions arrive. No app store is needed.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              {standalone ? (
                <span className="inline-flex items-center gap-1.5 border border-green-dark/40 bg-green/10 px-3 py-2 font-display text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-green-dark">
                  <Check className="size-3.5" /> Already installed on this device
                </span>
              ) : (
                <Button
                  onClick={() => void install()}
                  disabled={working}
                  className="rounded-none bg-navy font-display text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-paper hover:bg-deep-navy"
                >
                  <Download className="size-4" />
                  {working ? "Opening…" : installable ? "Install the app" : "How to install"}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => void copyLink()}
                className="rounded-none border-navy/25 font-display text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-navy hover:bg-paper"
              >
                Copy the link
              </Button>
            </div>

            {tip && (
              <div className="mt-4 flex items-start gap-2 border border-green-dark/30 bg-green/5 px-3 py-2.5 text-[0.78rem] leading-5 text-deep-navy">
                <Share className="mt-0.5 size-3.5 shrink-0 text-green-dark" />
                <span className="flex-1">
                  {tip === "ios"
                    ? "On iPhone or iPad: open this page in Safari, tap the Share button, then choose Add to Home Screen."
                    : "Open your browser menu (the three dots) and choose Install app or Add to Home screen."}
                </span>
                <button type="button" aria-label="Dismiss hint" onClick={() => setTip(null)} className="cursor-pointer text-muted-foreground">
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: BellRing,
              title: "Alerts on your device",
              text: "Turn on alerts once in the bell menu. New notices reach you even when the app is closed.",
            },
            {
              icon: Download,
              title: "Updates in the app",
              text: "When a new version is ready, the app shows a notice with a Reload now button. Your work is saved.",
            },
            {
              icon: WifiOff,
              title: "Works on weak signal",
              text: "The app shell is kept on the device, so the Hub still opens when the network drops.",
            },
          ].map((f) => (
            <article key={f.title} className="border border-border bg-card p-4">
              <span className="flex size-9 items-center justify-center bg-navy text-paper">
                <f.icon className="size-4" />
              </span>
              <h2 className="mt-3 font-display text-sm font-semibold text-deep-navy">{f.title}</h2>
              <p className="mt-1.5 text-[0.78rem] leading-5 text-muted-foreground">{f.text}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
          <div className="grid gap-4 sm:grid-cols-2">
            <article className="border border-border bg-card p-4">
              <p className="eyebrow flex items-center gap-1.5 text-navy/60">
                <Smartphone className="size-3.5 text-green-dark" /> Android
              </p>
              <ol className="mt-2.5 space-y-1.5 text-[0.8rem] leading-5 text-muted-foreground">
                <li>1. Open {HUB_URL.replace("https://", "")} in Chrome.</li>
                <li>2. Tap the menu (three dots).</li>
                <li>3. Choose <strong className="text-deep-navy">Install app</strong> or <strong className="text-deep-navy">Add to Home screen</strong>.</li>
                <li>4. Tap Install. The Hub icon appears on your home screen.</li>
              </ol>
            </article>
            <article className="border border-border bg-card p-4">
              <p className="eyebrow flex items-center gap-1.5 text-navy/60">
                <Smartphone className="size-3.5 text-green-dark" /> iPhone and iPad
              </p>
              <ol className="mt-2.5 space-y-1.5 text-[0.8rem] leading-5 text-muted-foreground">
                <li>1. Open the Hub in Safari.</li>
                <li>2. Tap the Share button.</li>
                <li>3. Choose <strong className="text-deep-navy">Add to Home Screen</strong>.</li>
                <li>4. Tap Add. The Hub opens full screen from its icon.</li>
              </ol>
            </article>
            <article className="border border-border bg-card p-4 sm:col-span-2">
              <p className="eyebrow flex items-center gap-1.5 text-navy/60">
                <Monitor className="size-3.5 text-green-dark" /> Windows, Mac and Chromebook
              </p>
              <ol className="mt-2.5 space-y-1.5 text-[0.8rem] leading-5 text-muted-foreground">
                <li>1. Open the Hub in Chrome or Edge.</li>
                <li>2. Click the install icon in the address bar, or open the browser menu.</li>
                <li>3. Choose <strong className="text-deep-navy">Install Knowledge Hub</strong>. It opens in its own window and can be pinned to the taskbar or dock.</li>
              </ol>
            </article>
          </div>

          <aside className="flex flex-col items-center border border-border bg-card p-5 text-center md:w-64">
            <p className="eyebrow text-navy/60">Scan to open on your phone</p>
            {qr ? (
              <img src={qr} alt="QR code that opens the Knowledge Hub" className="mt-3 size-44 border border-border bg-paper p-1" />
            ) : (
              <div className="mt-3 flex size-44 items-center justify-center border border-border bg-paper text-[0.7rem] text-muted-foreground">
                Preparing code…
              </div>
            )}
            <p className="mt-3 break-all font-mono text-[0.62rem] text-muted-foreground">{HUB_URL.replace("https://", "")}</p>
            <p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">
              Open the camera on your phone and point it at the code. Then follow the steps for your phone.
            </p>
          </aside>
        </section>

        <p className="mt-8 text-center text-[0.72rem] leading-5 text-muted-foreground">
          Already installed? Open the app, sign in, then open the bell menu and choose{" "}
          <strong className="text-deep-navy">Turn on</strong> device alerts.{" "}
          <Link to="/guide" className="underline underline-offset-2 hover:text-navy">
            Read the guide
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
