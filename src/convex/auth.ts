import { convexAuth } from "@convex-dev/auth/server";
import { emailOtp } from "./auth/emailOtp";

// Members sign in with a one-time code sent to their email address.
// Guest (anonymous) access is switched off: the Hub holds internal records.
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [emailOtp],
  // Sessions end after 12 hours without activity, and after 7 days in any case.
  session: { inactiveDurationMs: 12 * 60 * 60 * 1000, totalDurationMs: 7 * 24 * 60 * 60 * 1000 },
});
