/** System alerts for the Hub: the same notices as the bell, shown by the device. */
import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getRegistration } from "@/lib/app-updates";

const SEEN_KEY = "tgc-hub-alerted";

type AlertsState = "unsupported" | "default" | "granted" | "denied";

function readSeen(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

/** The VAPID public key comes as URL-safe base64; the browser needs raw bytes. */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

type SaveSubscription = (args: {
  endpoint: string;
  p256dh: string;
  auth: string;
  ua?: string;
}) => Promise<unknown>;

/** Create (or reuse) the browser push subscription and save it to this member. */
async function savePushDevice(key: string, save: SaveSubscription, remember: (e: string) => void) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (!key) return;
  try {
    const registration = await getRegistration();
    if (!registration || !("pushManager" in registration)) return;
    let sub = await registration.pushManager.getSubscription();
    if (!sub) {
      sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });
    }
    const json = sub.toJSON();
    const p256dh = json.keys?.p256dh;
    const auth = json.keys?.auth;
    if (!p256dh || !auth) return;
    remember(sub.endpoint);
    await save({ endpoint: sub.endpoint, p256dh, auth, ua: navigator.userAgent.slice(0, 200) });
  } catch {
    // The browser refused a push subscription (for example private mode).
    // Notices still appear in the bell while the app is open.
  }
}

/**
 * Shows a device alert for each new unread notification. It works in the browser
 * and in the installed app, because both use the same service worker. With push
 * switched on, the Hub also sends alerts while the app is closed.
 */
export function useDesktopAlerts() {
  const notifications = useQuery(api.notifications.list);
  const config = useQuery(api.notifications.pushConfig);
  const saveSubscription = useMutation(api.notifications.saveSubscription);
  const [state, setState] = useState<AlertsState>(() =>
    typeof Notification === "undefined" ? "unsupported" : (Notification.permission as AlertsState),
  );
  const mountedAt = useRef(Date.now());
  const savedEndpoint = useRef("");
  const pushKey = config?.key ?? null;

  const saveDevice = useCallback(
    async (key: string) => {
      await savePushDevice(key, saveSubscription, (endpoint) => {
        savedEndpoint.current = endpoint;
      });
    },
    [saveSubscription],
  );

  // Permission already given on this device: make sure the push address is saved.
  useEffect(() => {
    if (!pushKey || state !== "granted") return;
    if (savedEndpoint.current) return;
    void saveDevice(pushKey);
  }, [pushKey, state, saveDevice]);

  const show = useCallback(async (title: string, body: string, link?: string) => {
    const options: NotificationOptions = {
      body,
      icon: "/icon.png",
      badge: "/icon.png",
      tag: title,
      data: { link: link ?? "/" },
    };
    try {
      const registration = await getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return;
      }
    } catch {
      // Fall through to the page notification below.
    }
    try {
      new Notification(title, options);
    } catch {
      // The device does not allow alerts; the bell still shows the notice.
    }
  }, []);

  useEffect(() => {
    if (!notifications || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const seen = new Set(readSeen());
    const fresh = notifications.filter(
      (n) => !n.read && !seen.has(n._id) && n.createdAt > mountedAt.current - 60_000,
    );
    for (const n of fresh.slice(0, 3)) {
      void show(n.title, n.body, n.link ?? undefined);
      seen.add(n._id);
    }
    try {
      sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-80)));
    } catch {
      // Storage can be full or blocked; alerts still work for this session.
    }
  }, [notifications, show]);

  const enable = useCallback(async () => {
    if (typeof Notification === "undefined") return "unsupported" as const;
    const result = await Notification.requestPermission();
    setState(result as AlertsState);
    if (result === "granted") {
      if (pushKey) await saveDevice(pushKey);
      await show("Alerts are on", "You will now see Hub notices on this device, even when the app is closed.");
    }
    return result as AlertsState;
  }, [show, pushKey, saveDevice]);

  const supported = state !== "unsupported";

  return { state, enable, supported, pushReady: Boolean(pushKey) };
}
