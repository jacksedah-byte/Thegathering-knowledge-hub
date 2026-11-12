import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "@/hooks/use-auth";
import { LogoBadge, LogoHorizontal, LogoMark } from "@/components/brand";
import {
  ArrowLeft,
  ArrowRight,
  Fingerprint,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";

interface AuthProps {
  redirectAfterAuth?: string;
}

function resolveRedirectAfterAuth(
  returnTo: string | null,
  fallback = "/dashboard",
) {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return fallback;
}

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirectAfterAuth(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );
  const [step, setStep] = useState<"signIn" | { email: string }>("signIn");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect);
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      setStep({ email: formData.get("email") as string });
      setIsLoading(false);
    } catch (err) {
      console.error("Email sign-in error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "The verification code could not be sent. Please try again.",
      );
      setIsLoading(false);
    }
  }

  async function handleOtpSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      navigate(redirect);
    } catch (err) {
      console.error("OTP verification error:", err);
      setError("The verification code is incorrect. Please try again.");
      setIsLoading(false);
      setOtp("");
    }
  }

  async function handleGuestLogin() {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("anonymous");
      navigate(redirect);
    } catch (err) {
      console.error("Guest login error:", err);
      setError("Guest access could not be started. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[0.95fr_1.05fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-deep-navy px-10 py-10 text-paper lg:flex lg:flex-col lg:justify-between xl:px-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-1/3 size-[420px] rounded-full border border-green/20"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 top-1/3 size-[260px] rounded-full border border-green/25"
        />
        <Link to="/" aria-label="Back to the public site">
          <LogoHorizontal variant="light" compact />
        </Link>

        <div className="relative max-w-md">
          <LogoBadge className="w-36" />
          <p className="mt-10 eyebrow text-green">Institutional access</p>
          <h1 className="mt-4 text-[2.3rem] leading-[1.08] font-medium tracking-tight">
            The record of the organisation, kept in one place.
          </h1>
          <p className="mt-5 text-[0.86rem] leading-7 text-paper/65">
            Documents, policies, agreements, project archives and institutional
            knowledge — governed by role, version and classification.
          </p>
          <ul className="mt-9 space-y-4 text-[0.76rem]">
            {[
              ["Least privilege by default", "Access follows role, project and engagement."],
              ["Controlled versions", "Approved documents are not silently rewritten."],
              ["Audit logged", "Decisions, downloads and access attempts are recorded."],
            ].map(([title, body]) => (
              <li key={title} className="flex gap-3 border-t border-paper/15 pt-4">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green" />
                <div>
                  <p className="font-display text-xs font-semibold">{title}</p>
                  <p className="mt-1 leading-5 text-paper/55">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[0.62rem] leading-5 text-paper/40">
          The Gathering &amp; Co. · Events, Experiences, Partnerships
          <br />
          Internal organisational infrastructure · Nairobi, Kenya
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-col">
        <div className="flex items-center justify-between border-b border-border px-5 py-5 lg:hidden">
          <LogoHorizontal compact />
          <Link to="/" className="text-muted-foreground" aria-label="Back to landing page">
            <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center border border-border bg-card">
                <LogoMark className="size-6" />
              </div>
              <div>
                <p className="eyebrow text-navy/55">Knowledge Hub</p>
                <p className="font-display text-[0.82rem] font-semibold text-deep-navy">
                  Institutional sign-in
                </p>
              </div>
            </div>

            {step === "signIn" ? (
              <div className="mt-9">
                <h2 className="text-[1.75rem] leading-tight font-medium tracking-tight text-deep-navy">
                  Access the institutional repository
                </h2>
                <p className="mt-3 text-[0.82rem] leading-6 text-muted-foreground">
                  Use the email associated with your work with The Gathering
                  &amp; Co. A one-time code will be sent to verify your identity.
                </p>

                <form onSubmit={handleEmailSubmit} className="mt-7">
                  <label
                    htmlFor="email"
                    className="eyebrow text-navy/60"
                  >
                    Email address
                  </label>
                  <div className="mt-2 flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="name@organisation.com"
                        autoComplete="email"
                        required
                        disabled={isLoading}
                        className="h-11 rounded-none border-border bg-card pl-9"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={isLoading}
                      aria-label="Send verification code"
                      className="h-11 rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
                    >
                      {isLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <>
                          Continue <ArrowRight className="ml-2 size-3.5" />
                        </>
                      )}
                    </Button>
                  </div>
                  {error && (
                    <p className="mt-3 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-xs text-destructive">
                      {error}
                    </p>
                  )}
                </form>

                <div className="my-7 flex items-center gap-4">
                  <span className="h-px flex-1 bg-border" />
                  <span className="font-display text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground">
                    or
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-none border-border font-display text-[0.72rem] font-medium text-navy hover:bg-muted"
                  onClick={() => void handleGuestLogin()}
                  disabled={isLoading}
                >
                  <Fingerprint className="mr-2 size-4" />
                  Continue as guest
                </Button>
                <p className="mt-3 text-center text-[0.65rem] leading-5 text-muted-foreground">
                  A demonstration account. The first account to enter the
                  workspace becomes Super Administrator; later accounts receive
                  least-privilege collaborator access.
                </p>

                <div className="mt-8 border-t border-border pt-5 text-[0.66rem] leading-5 text-muted-foreground">
                  <p className="flex items-start gap-2">
                    <Lock className="mt-0.5 size-3 shrink-0" />
                    <span>
                      Institutional access is granted by the system
                      administrator according to role and engagement. If you
                      believe you should have access, contact{" "}
                      <a
                        href="mailto:info@thegatheringandco.online"
                        className="text-navy underline underline-offset-2"
                      >
                        info@thegatheringandco.online
                      </a>
                      .
                    </span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-9">
                <h2 className="text-[1.75rem] leading-tight font-medium tracking-tight text-deep-navy">
                  Check your email
                </h2>
                <p className="mt-3 text-[0.82rem] leading-6 text-muted-foreground">
                  We sent a six-digit verification code to{" "}
                  <span className="font-medium text-navy">{step.email}</span>.
                </p>

                <form onSubmit={handleOtpSubmit} className="mt-7">
                  <input type="hidden" name="email" value={step.email} />
                  <input type="hidden" name="code" value={otp} />
                  <label className="eyebrow text-navy/60">Verification code</label>
                  <div className="mt-3 flex justify-start">
                    <InputOTP
                      value={otp}
                      onChange={setOtp}
                      maxLength={6}
                      disabled={isLoading}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && otp.length === 6 && !isLoading) {
                          const form = (e.target as HTMLElement).closest("form");
                          form?.requestSubmit();
                        }
                      }}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot
                            key={index}
                            index={index}
                            className="size-11 rounded-none border-border"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {error && (
                    <p className="mt-3 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-xs text-destructive">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    className="mt-6 h-11 w-full rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
                    disabled={isLoading || otp.length !== 6}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Verifying…
                      </>
                    ) : (
                      <>
                        Verify and continue <ArrowRight className="ml-2 size-4" />
                      </>
                    )}
                  </Button>
                  <div className="mt-4 flex items-center justify-between text-[0.7rem]">
                    <button
                      type="button"
                      onClick={() => setStep("signIn")}
                      className="text-muted-foreground hover:text-navy"
                    >
                      Use a different email
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtp("");
                        setError(null);
                      }}
                      className="text-navy hover:text-green"
                    >
                      Enter a new code
                    </button>
                  </div>
                </form>
              </div>
            )}

            <p className="mt-10 flex items-center justify-between border-t border-border pt-5 text-[0.62rem] text-muted-foreground">
              <Link to="/" className="inline-flex items-center gap-1.5 hover:text-navy">
                <ArrowLeft className="size-3" /> Public site
              </Link>
              <span>Confidential · Internal system</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage(props: AuthProps) {
  return (
    <Suspense>
      <Auth {...props} />
    </Suspense>
  );
}
