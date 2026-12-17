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
import { GridPattern } from "@/components/velora/grid-pattern";
import { BorderBeam } from "@/components/velora/border-beam";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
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

const ASSURANCES = [
  {
    title: "Least privilege by default",
    body: "Access follows your role, project and engagement. Nothing more.",
  },
  {
    title: "Controlled versions",
    body: "An approved document is never silently rewritten.",
  },
  {
    title: "Every action logged",
    body: "Decisions, downloads and access attempts are recorded.",
  },
];

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirectAfterAuth(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );
  // Email links open /auth?email=…&step=code so the code box is ready at once.
  const linkEmail = (searchParams.get("email") ?? "").trim();
  const linkStep = searchParams.get("step");
  const [step, setStep] = useState<"signIn" | { email: string }>(
    linkStep === "code" && linkEmail ? { email: linkEmail } : "signIn",
  );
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

  const onCodeStep = step !== "signIn";

  return (
    <div className="relative min-h-screen bg-paper">
      <div aria-hidden className="h-[3px] bg-green" />

      <div className="grid min-h-[calc(100vh-3px)] lg:grid-cols-[1.02fr_1fr]">
        {/* Brand panel */}
        <aside className="relative hidden overflow-hidden bg-deep-navy text-paper lg:flex lg:flex-col lg:justify-between">
          <GridPattern
            width={64}
            height={64}
            className="fill-transparent stroke-paper/15 opacity-70 [mask-image:radial-gradient(ellipse_at_35%_25%,#000_10%,transparent_78%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 top-1/4 size-[520px] rounded-full border border-green/15"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-1/4 size-[340px] rounded-full border border-green/20"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-16 size-[300px] rounded-full border border-paper/10"
          />

          <header className="relative flex items-center justify-between gap-4 border-b border-paper/15 px-10 py-6 xl:px-14">
            <Link to="/" aria-label="Back to the public site">
              <LogoHorizontal variant="light" compact className="h-10" />
            </Link>
            <span className="inline-flex items-center gap-2 border border-green/40 px-2.5 py-1 font-display text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-green">
              <Lock className="size-2.5" /> By invitation
            </span>
          </header>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative px-10 py-12 xl:px-14"
          >
            <div className="flex items-center gap-5">
              <LogoBadge className="w-24 shrink-0" />
              <div>
                <p className="eyebrow text-green">The Gathering &amp; Co.</p>
                <p className="mt-2 text-[0.68rem] leading-5 text-paper/55">
                  Events · Experiences · Partnerships
                  <br />
                  Nairobi, Kenya
                </p>
              </div>
            </div>

            <h1 className="mt-10 max-w-[22ch] text-[2.35rem] leading-[1.06] font-medium tracking-tight text-paper">
              The record of the organisation, kept in one place.
            </h1>
            <p className="mt-5 max-w-sm text-[0.84rem] leading-7 text-paper/60">
              Documents, policies, agreements, project archives and institutional
              knowledge — governed by role, version and classification.
            </p>

            <ul className="mt-10 max-w-md">
              {ASSURANCES.map((item, index) => (
                <li
                  key={item.title}
                  className="flex gap-4 border-t border-paper/15 py-4 first:border-t-2 first:border-green/60"
                >
                  <span className="mt-0.5 font-mono text-[0.6rem] font-semibold text-green">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="font-display text-[0.72rem] font-semibold text-paper">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[0.7rem] leading-5 text-paper/50">
                      {item.body}
                    </p>
                  </div>
                  <ShieldCheck className="ml-auto mt-0.5 size-4 shrink-0 text-green/70" />
                </li>
              ))}
            </ul>
          </motion.div>

          <footer className="relative flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 px-10 py-5 text-[0.6rem] text-paper/40 xl:px-14">
            <span>Internal organisational infrastructure · Confidential</span>
            <span className="font-mono uppercase tracking-[0.14em]">
              Hub v2.0
            </span>
          </footer>
        </aside>

        {/* Form panel */}
        <main className="relative flex flex-col">
          <div className="flex items-center justify-between border-b border-border bg-paper/80 px-5 py-4 backdrop-blur lg:hidden">
            <LogoHorizontal compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-display text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-navy/70"
            >
              <ArrowLeft className="size-3.5" /> Public site
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
            <div className="w-full max-w-[440px]">
              {/* Card */}
              <div className="relative overflow-hidden border border-border bg-card shadow-[0_30px_60px_-45px_rgba(17,34,54,0.55)]">
                <BorderBeam size={90} duration={9} colorFrom="#33cc7a" colorTo="#1f3954" />
                <div aria-hidden className="h-1 w-full bg-gradient-to-r from-deep-navy via-navy to-green" />

                <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-5 sm:px-7">
                  <div className="flex items-center gap-3">
                    <LogoMark className="size-10" />
                    <div>
                      <p className="eyebrow text-navy/50">The Gathering &amp; Co.</p>
                      <p className="font-display text-[0.86rem] font-semibold text-deep-navy">
                        Knowledge Hub
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 border border-border px-2 py-1 font-display text-[0.54rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                    <Lock className="size-2.5" /> Secure
                  </span>
                </div>

                {/* Steps */}
                <div className="grid grid-cols-2 border-b border-border">
                  {[
                    { key: "email", label: "Email address" },
                    { key: "code", label: "Verification code" },
                  ].map((item, index) => {
                    const active = item.key === "code" ? onCodeStep : !onCodeStep;
                    return (
                      <div
                        key={item.key}
                        aria-current={active ? "step" : undefined}
                        className={`relative flex items-center gap-2 px-6 py-3 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 ${
                          active
                            ? "text-deep-navy"
                            : "text-navy/35"
                        }`}
                      >
                        <span className={active ? "text-green" : "text-navy/30"}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {item.label}
                        {active && (
                          <motion.span
                            layoutId="auth-step"
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-green"
                            transition={{ type: "spring", stiffness: 400, damping: 34 }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="px-6 py-6 sm:px-7 sm:py-7">
                  {step === "signIn" ? (
                    <>
                      <h2 className="text-[1.5rem] leading-tight font-medium tracking-tight text-deep-navy">
                        Sign in to the repository
                      </h2>
                      <p className="mt-2.5 text-[0.8rem] leading-6 text-muted-foreground">
                        The Hub is open by invitation only, and only to company
                        addresses. Use your{" "}
                        <b className="font-semibold text-deep-navy">
                          @thegatheringandco.online
                        </b>{" "}
                        email and we will send you a one-time code. Personal
                        addresses will not receive a code.
                      </p>

                      <form onSubmit={handleEmailSubmit} className="mt-6">
                        <label htmlFor="email" className="eyebrow text-navy/60">
                          Company email
                        </label>
                        <div className="relative mt-2">
                          <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-navy/40" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="yourname@thegatheringandco.online"
                            autoComplete="email"
                            defaultValue={linkEmail || undefined}
                            required
                            disabled={isLoading}
                            className="h-12 rounded-none border-input bg-paper pl-10 text-[0.86rem] focus-visible:bg-card"
                          />
                        </div>

                        <Button
                          type="submit"
                          disabled={isLoading}
                          className="mt-3 h-12 w-full rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-paper hover:bg-navy"
                        >
                          {isLoading ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <>
                              Send my code
                              <ArrowRight className="ml-2 size-4" />
                            </>
                          )}
                        </Button>

                        {error && (
                          <p className="mt-4 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[0.72rem] leading-5 text-destructive">
                            {error}
                          </p>
                        )}

                        <p className="mt-4 flex items-start gap-2 text-[0.66rem] leading-5 text-muted-foreground">
                          <Mail className="mt-0.5 size-3 shrink-0 text-navy/40" />
                          <span>
                            A six-digit code arrives by email. No password is
                            kept or needed.
                          </span>
                        </p>
                      </form>
                    </>
                  ) : (
                    <>
                      <h2 className="text-[1.5rem] leading-tight font-medium tracking-tight text-deep-navy">
                        Check your email
                      </h2>
                      <p className="mt-2.5 text-[0.8rem] leading-6 text-muted-foreground">
                        If{" "}
                        <span className="font-semibold text-navy">
                          {step.email}
                        </span>{" "}
                        has been invited, a six-digit code is on its way. No
                        email? The address has not been invited, or the
                        invitation has expired.
                      </p>

                      <form onSubmit={handleOtpSubmit} className="mt-6">
                        <input type="hidden" name="email" value={step.email} />
                        <input type="hidden" name="code" value={otp} />
                        <label className="eyebrow text-navy/60">
                          Six-digit code
                        </label>
                        <div className="mt-3 flex justify-start">
                          <InputOTP
                            value={otp}
                            onChange={setOtp}
                            maxLength={6}
                            disabled={isLoading}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                otp.length === 6 &&
                                !isLoading
                              ) {
                                const form = (
                                  e.target as HTMLElement
                                ).closest("form");
                                form?.requestSubmit();
                              }
                            }}
                          >
                            <InputOTPGroup>
                              {Array.from({ length: 6 }).map((_, index) => (
                                <InputOTPSlot
                                  key={index}
                                  index={index}
                                  className="size-11 rounded-none border-input bg-paper text-[1rem]"
                                />
                              ))}
                            </InputOTPGroup>
                          </InputOTP>
                        </div>

                        {error && (
                          <p className="mt-4 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[0.72rem] leading-5 text-destructive">
                            {error}
                          </p>
                        )}

                        <Button
                          type="submit"
                          className="mt-5 h-12 w-full rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-paper hover:bg-navy"
                          disabled={isLoading || otp.length !== 6}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="mr-2 size-4 animate-spin" />
                              Verifying…
                            </>
                          ) : (
                            <>
                              Verify and enter
                              <ArrowRight className="ml-2 size-4" />
                            </>
                          )}
                        </Button>

                        <div className="mt-4 flex items-center justify-between text-[0.68rem]">
                          <button
                            type="button"
                            onClick={() => {
                              setStep("signIn");
                              setError(null);
                              setOtp("");
                            }}
                            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-navy"
                          >
                            <ArrowLeft className="size-3" /> Different email
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOtp("");
                              setError(null);
                            }}
                            className="font-semibold text-navy hover:text-green"
                          >
                            Enter a new code
                          </button>
                        </div>
                      </form>
                    </>
                  )}
                </div>

                <div className="flex items-start gap-2 border-t border-border bg-paper px-6 py-4 text-[0.64rem] leading-5 text-muted-foreground sm:px-7">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-green" />
                  <span>
                    Access is granted by the administrator according to role and
                    engagement. If you believe you should have access, write to{" "}
                    <a
                      href="mailto:hello@thegatheringandco.online"
                      className="font-medium text-navy underline underline-offset-2"
                    >
                      hello@thegatheringandco.online
                    </a>
                    .
                  </span>
                </div>
              </div>

              <p className="mt-5 flex items-center justify-between text-[0.6rem] uppercase tracking-[0.12em] text-navy/40">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 hover:text-navy"
                >
                  <ArrowLeft className="size-3" /> Public site
                </Link>
                <span>Confidential · Internal system</span>
              </p>
            </div>
          </div>
        </main>
      </div>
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
