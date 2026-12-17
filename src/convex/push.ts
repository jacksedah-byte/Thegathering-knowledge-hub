"use node";
/**
 * Sends system notices as push alerts to installed devices, even when the app is closed.
 * Runs every minute; only notices created since the last run are sent.
 */
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { sendNotification, setVapidDetails } from "web-push";

type Target = { id: string; endpoint: string; p256dh: string; auth: string };
type Item = { id: string; title: string; body: string; link: string; targets: Target[] };

export const sendPending = internalAction({
  args: {},
  handler: async (ctx) => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) return { sent: 0, skipped: "no-keys" };

    setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:hello@thegatheringandco.online",
      publicKey,
      privateKey,
    );

    const batch = (await ctx.runMutation(internal.notifications.pushPending, {})) as {
      items: Item[];
      at: number;
    };
    let sent = 0;

    for (const item of batch.items) {
      const payload = JSON.stringify({
        title: item.title,
        body: item.body,
        link: item.link,
        tag: `hub-${item.id}`,
      });
      for (const t of item.targets) {
        try {
          await sendNotification(
            { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
            payload,
            { TTL: 60 * 60 * 24, urgency: "normal" },
          );
          sent++;
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          // 404 or 410: the browser dropped the subscription. Remove the device.
          if (status === 404 || status === 410) {
            await ctx.runMutation(internal.notifications.dropSubscription, {
              id: t.id as Id<"pushSubscriptions">,
            });
          }
        }
      }
    }
    return { sent };
  },
});
