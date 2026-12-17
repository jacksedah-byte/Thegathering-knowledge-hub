import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { ProgressBoard } from "@/components/progress-dashboard";
import { useAuth } from "@/hooks/use-auth";
import { roleLabel } from "@/lib/taxonomy";

/** The full live progress board. Leaders see every member; members see their own progress. */
export default function ProgressPage() {
  const { user } = useAuth();
  return (
    <AppShell>
      <PageHeader
        eyebrow="Live progress"
        title={user?.role === "admin" || user?.role === "ceo" || user?.role === "ops" || user?.role === "lead" || user?.role === "manager" || user?.role === "finance" || user?.role === "comms" || user?.role === "partnerships" ? "Team progress" : "Your progress"}
        description="How each person is doing on reviewing documents, signing, acknowledging policies and finishing onboarding. Every number comes from the Hub's own records and updates as work is done."
      />
      {user && (
        <p className="mt-4 inline-flex items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-display text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-navy">
          Signed in as {roleLabel(user.role)}
        </p>
      )}
      <ProgressBoard />
    </AppShell>
  );
}
