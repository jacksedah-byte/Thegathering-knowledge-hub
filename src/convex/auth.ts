import { convexAuth } from "@convex-dev/auth/server";
import { emailOtp } from "./auth/emailOtp";

// Members sign in with a one-time code sent to their email address.
// Guest (anonymous) access is switched off: the Hub holds internal records.
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [emailOtp],
});
