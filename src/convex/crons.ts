import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
// Review dates, renewals, data requests and retention: once a day at 06:00 East Africa Time.
crons.daily("daily reminders", { hourUTC: 3, minuteUTC: 0 }, internal.work.dailyReminders, {});
export default crons;
