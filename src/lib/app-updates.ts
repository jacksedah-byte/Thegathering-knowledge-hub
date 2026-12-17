/**
 * Installed-app support: registers the service worker, reports when a new build
 * is ready, applies the update on request, and offers the browser install prompt.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const UPDATED_KEY = "tgc-hub-updated";
const INSTALLABLE = "tgc-hub-installable";

let installPrompt: InstallPromptEvent | null = null;
let registration: ServiceWorkerRegistration | null = null;
let started = false;
let reloading = false;
let updateReady = false;
const listeners = new Set<() => void>();

export const appVersion = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "";

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    window.dispatchEvent(new Event(INSTALLABLE));
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
  });
}

function tellReady() {
  if (updateReady) return;
  updateReady = true;
  listeners.forEach((fn) => fn());
}

function watch(reg: ServiceWorkerRegistration) {
  const check = () => {
    // A waiting worker with a controller means an old build is running.
    if (reg.waiting && navigator.serviceWorker.controller) tellReady();
  };
  check();
  reg.addEventListener("updatefound", () => {
    const next = reg.installing;
    if (!next) return;
    next.addEventListener("statechange", () => {
      if (next.state === "installed" && navigator.serviceWorker.controller) tellReady();
    });
  });
}

function start() {
  if (started) return;
  started = true;
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;

  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then((reg) => {
      registration = reg;
      watch(reg);
    })
    .catch(() => undefined);

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!reloading) return;
    sessionStorage.setItem(UPDATED_KEY, "1");
    window.location.reload();
  });

  // Look again when the user returns to the tab, when the window gains focus, and every 10 minutes.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void checkForUpdate();
  });
  window.addEventListener("focus", () => void checkForUpdate());
  window.setInterval(() => void checkForUpdate(), 10 * 60 * 1000);
}

/** Starts the checks once and calls `onReady` when a new build is waiting. */
export function registerForUpdates(onReady: () => void): () => void {
  listeners.add(onReady);
  start();
  if (updateReady) onReady();
  return () => listeners.delete(onReady);
}

export async function checkForUpdate(): Promise<void> {
  if (!registration) return;
  try {
    await registration.update();
  } catch {
    // Offline or the server is busy. Try again on the next check.
  }
}

/** Activates the waiting build and reloads. Falls back to a plain reload. */
export function applyUpdate(): void {
  reloading = true;
  const waiting = registration?.waiting;
  if (!waiting) {
    sessionStorage.setItem(UPDATED_KEY, "1");
    window.location.reload();
    return;
  }
  waiting.postMessage({ type: "SKIP_WAITING" });
  window.setTimeout(() => {
    if (!reloading) return;
    sessionStorage.setItem(UPDATED_KEY, "1");
    window.location.reload();
  }, 3000);
}

/** True once, right after an update reload, so the page can confirm it. */
export function takeUpdatedNotice(): boolean {
  const seen = sessionStorage.getItem(UPDATED_KEY) === "1";
  if (seen) sessionStorage.removeItem(UPDATED_KEY);
  return seen;
}

/** Stop push alerts on this device and return its endpoint, so the Hub can forget it. */
export async function detachPush(): Promise<string | null> {
  try {
    const registration = await getRegistration();
    if (!registration || !("pushManager" in registration)) return null;
    const sub = await registration.pushManager.getSubscription();
    if (!sub) return null;
    const endpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => false);
    return endpoint;
  } catch {
    return null;
  }
}

/** The active service worker registration, when the browser has one. */
export async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return registration ?? (await navigator.serviceWorker.getRegistration()) ?? null;
}

export function canInstall(): boolean {
  return installPrompt !== null;
}

export function onInstallAvailable(callback: () => void): () => void {
  window.addEventListener(INSTALLABLE, callback);
  return () => window.removeEventListener(INSTALLABLE, callback);
}

export async function promptInstall(): Promise<boolean> {
  const event = installPrompt;
  if (!event) return false;
  installPrompt = null;
  await event.prompt();
  const choice = await event.userChoice.catch(() => ({ outcome: "dismissed" as const }));
  return choice.outcome === "accepted";
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return window.matchMedia("(display-mode: standalone)").matches || iosStandalone;
}

/** iPhone and iPad Safari have no install prompt, so the page shows the steps. */
export function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome/.test(ua);
  return ios && safari;
}
