import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
// Review dates, renewals, data requests and retention: once a day at 06:00 East Africa Time.
crons.daily("daily reminders", { hourUTC: 3, minuteUTC: 0 }, internal.work.dailyReminders, {});
// Late items and approvals that have waited too long: every three hours, into the notice bar.
crons.interval("calendar watch", { hours: 3 }, internal.work.calendarWatch, {});
// Access shared with a person until a set date: removed once the date has passed.
crons.daily("expire shared access", { hourUTC: 21, minuteUTC: 5 }, internal.documents.expireAccess, {});
// The website's public organisation facts (team, roles, contacts, services): read every 15 minutes.
crons.interval("sync from website", { minutes: 15 }, internal.orgSync.pull, {});
// Messages to GatherOS and the website that are due for another try.
crons.interval("deliver to connected systems", { minutes: 5 }, internal.tgc.retryDue, {});
// Each person's morning summary from both systems: 06:30 East Africa Time.
crons.daily("morning digest", { hourUTC: 3, minuteUTC: 30 }, internal.digest.send, {});
// One-time updates to saved content: each runs once, then this is a quick no-op.
crons.interval("apply one-time updates", { minutes: 10 }, internal.hubUpdates.apply, {});
// Push alerts to installed devices: every minute, for notices created since the last run.
crons.interval("push alerts", { minutes: 1 }, internal.push.sendPending, {});
crons.daily("joining deadlines", { hourUTC: 5, minuteUTC: 0 }, internal.joining.remind, {});

export default crons;
