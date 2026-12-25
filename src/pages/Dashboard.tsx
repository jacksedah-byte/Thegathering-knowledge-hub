import { MyActions, Shelves, SignedReturned } from "@/components/work-queue";
import { FirstLoginDialog } from "@/components/role-home";
import { WaitingForMePanel } from "@/components/my-signing";
import { SignOffQueuePanel } from "@/components/sign-off";
import { Link, Navigate } from "react-router";
import { motion } from "motion/react";
import { AppShell } from "@/components/app-shell";
import { CreateDocumentDialog } from "@/components/create-document-dialog";
import { RefreshQueue } from "@/components/refresh-queue";
import { ProgressBoard } from "@/components/progress-dashboard";
import { DashboardInsights } from "@/components/dashboard-insights";
import {
  CalendarWidget,
  MiniStats,
  RoleTasks,
  TeamProgress,
} from "@/components/dashboard-widgets";
import { PageHeader } from "@/components/institutional";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { roleLabel } from "@/lib/taxonomy";

/* Sections arrive together. Short delays only: the page is usable at once. */
const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] as const },
};

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0];

  if (user?.role === "partner") return <Navigate to="/portal" replace />;

  return (
    <AppShell>
      <PageHeader
        eyebrow={`Institutional overview · ${new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`}
        title={firstName ? `Good to see you, ${firstName}.` : "Institutional overview"}
        description={`${roleLabel(user?.role)}${user?.department ? ` · ${user.department}` : ""}. Pick an area below, or start with what needs you today.`}
        actions={
          <>
            <Button asChild variant="outline" className="rounded-none border-border">
              <Link to="/assistant">
                <Sparkles className="mr-2 size-4" /> Ask the repository
              </Link>
            </Button>
            <CreateDocumentDialog />
          </>
        }
      />

      <FirstLoginDialog />

      {/* Live progress: how you and the team are doing on reviews, signatures and policies */}
      <ProgressBoard />

      {/* Key numbers, in one line */}
      <motion.section {...fade} className="mt-7">
        <MiniStats />
      </motion.section>

      {/* Charts, circles and progress reports at a glance */}
      <DashboardInsights />

      {/* Today's date list, and the work that waits on you */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...fade.transition, delay: 0.05 }}
        className="mt-6 grid gap-4 lg:grid-cols-2"
      >
        <CalendarWidget />
        <MyActions />
      </motion.div>

      {/* Documents waiting for your signature (shows only when there are some). */}
      <WaitingForMePanel />
      <SignOffQueuePanel limit={5} />

      {/* Department progress, and your standing duties */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...fade.transition, delay: 0.09 }}
        className="mt-4 grid gap-4 lg:grid-cols-2"
      >
        <TeamProgress />
        <RoleTasks />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...fade.transition, delay: 0.13 }}
        className="mt-4"
      >
        <RefreshQueue />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...fade.transition, delay: 0.17 }}
        className="mt-4 grid gap-4 lg:grid-cols-2"
      >
        <Shelves />
        <SignedReturned />
      </motion.div>
    </AppShell>
  );
}
