import { Toaster } from "@/components/ui/sonner";
import { AppUpdate } from "@/components/app-update";
import { RequireAuth } from "@/components/RequireAuth";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { MotionConfig } from "motion/react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import "./index.css";
import { initTheme } from "@/hooks/use-theme";

// Set the saved theme before the first paint.
initTheme();

// Lazy load route components for better code splitting
const Landing = lazy(() => import("./pages/Landing.tsx"));
const AuthPage = lazy(() => import("./pages/Auth.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Progress = lazy(() => import("./pages/Progress.tsx"));
const Documents = lazy(() => import("./pages/Documents.tsx"));
const Library = lazy(() => import("./pages/Library.tsx"));
const DocumentDetail = lazy(() => import("./pages/DocumentDetail.tsx"));
const KnowledgeBase = lazy(() => import("./pages/KnowledgeBase.tsx"));
const Policies = lazy(() => import("./pages/Policies.tsx"));
const Contracts = lazy(() => import("./pages/Contracts.tsx"));
const Projects = lazy(() => import("./pages/Projects.tsx"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail.tsx"));
const Templates = lazy(() => import("./pages/Templates.tsx"));
const Archives = lazy(() => import("./pages/Archives.tsx"));
const Workspace = lazy(() => import("./pages/Workspace.tsx"));
const MyDocuments = lazy(() => import("./pages/MyDocuments.tsx"));
const Welcome = lazy(() => import("./pages/Welcome.tsx"));
const Guide = lazy(() => import("./pages/Guide.tsx"));
const GetApp = lazy(() => import("./pages/GetApp.tsx").then((m) => ({ default: m.GetAppPage })));
const Offline = lazy(() => import("./pages/Offline.tsx"));
const Assistant = lazy(() => import("./pages/Assistant.tsx"));
const People = lazy(() => import("./pages/People.tsx"));
const Finance = lazy(() => import("./pages/Finance.tsx"));
const Registers = lazy(() => import("./pages/Registers.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.tsx"));
const Brand = lazy(() => import("./pages/Brand.tsx"));
const Signatures = lazy(() => import("./pages/Signatures.tsx"));
const CalendarPage = lazy(() => import("./pages/Calendar.tsx"));
const ProfilePage = lazy(() => import("./pages/Profile.tsx"));
const SignatureDetail = lazy(() => import("./pages/Signatures.tsx").then((m) => ({ default: m.SignatureDetailPage })));
const Sign = lazy(() => import("./pages/Sign.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const SharedLinkPage = lazy(() => import("./pages/External.tsx").then((m) => ({ default: m.SharedLinkPage })));
const PortalPage = lazy(() => import("./pages/External.tsx").then((m) => ({ default: m.PortalPage })));
const EventDayPage = lazy(() => import("./pages/External.tsx").then((m) => ({ default: m.EventDayPage })));
const RefRedirect = lazy(() => import("./components/role-home.tsx").then((m) => ({ default: m.RefRedirect })));

// Simple loading fallback for route transitions
function RouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="font-display text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground animate-pulse">
        Retrieving institutional record…
      </div>
    </div>
  );
}

/** Hard guard so runtime errors never leave the preview as a blank page. */
class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string; stack: string }
> {
  state = { hasError: false, message: "", stack: "" };
  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Unknown runtime error",
      stack: error.stack || "",
    };
  }
  componentDidCatch(err: Error) {
    console.error("Root crash:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-lg text-center">
            <p className="text-sm font-semibold">Something went wrong. Please reload the page.</p>
            <p className="mt-2 text-xs text-muted-foreground break-words">
              {this.state.message}
            </p>
            {this.state.stack && (
              <pre className="mt-3 text-left text-[10px] leading-4 text-muted-foreground/80 max-h-40 overflow-auto rounded border border-border/60 p-2">
                {this.state.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);



function RouteSyncer() {
  const location = useLocation();
  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ConvexAuthProvider client={convex}>
        {/* `user` honours the system setting: motion becomes a quiet cross-fade. */}
        <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <RouteSyncer />
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route
                path="/auth"
                element={<AuthPage redirectAfterAuth="/dashboard" />}
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth
                    title="Sign in to access the Knowledge Hub"
                    description="The institutional dashboard, document library and registers are available to authorised members."
                  >
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/progress"
                element={
                  <RequireAuth
                    title="Sign in to see progress"
                    description="Live progress on documents reviewed, signatures and policies for you and your team."
                  >
                    <Progress />
                  </RequireAuth>
                }
              />
              <Route
                path="/documents"
                element={
                  <RequireAuth
                    title="Sign in to search the institutional library"
                    description="Documents are only available to members with a current engagement and the appropriate classification clearance."
                  >
                    <Documents />
                  </RequireAuth>
                }
              />
              <Route
                path="/documents/:id"
                element={
                  <RequireAuth
                    title="Sign in to view this record"
                    description="Institutional records are protected by role, classification and document-level permissions."
                  >
                    <DocumentDetail />
                  </RequireAuth>
                }
              />
              <Route
                path="/knowledge"
                element={
                  <RequireAuth
                    title="Sign in to read the Knowledge Base"
                    description="Institutional guidance on how The Gathering & Co. works is available to authorised members."
                  >
                    <KnowledgeBase />
                  </RequireAuth>
                }
              />
              <Route
                path="/policies"
                element={
                  <RequireAuth
                    title="Sign in to view policies"
                    description="The policy repository and acknowledgements are available to authorised members."
                  >
                    <Policies />
                  </RequireAuth>
                }
              />
              <Route
                path="/contracts"
                element={
                  <RequireAuth
                    title="Sign in to view the contracts register"
                    description="Agreements are confidential and available only to authorised officers."
                  >
                    <Contracts />
                  </RequireAuth>
                }
              />
              <Route
                path="/projects"
                element={
                  <RequireAuth
                    title="Sign in to view project archives"
                    description="Event and project documentation is available to members associated with the work."
                  >
                    <Projects />
                  </RequireAuth>
                }
              />
              <Route
                path="/projects/:id"
                element={
                  <RequireAuth
                    title="Sign in to view this project archive"
                    description="Project archives contain operational, partner and financial records."
                  >
                    <ProjectDetail />
                  </RequireAuth>
                }
              />
              <Route
                path="/templates"
                element={
                  <RequireAuth
                    title="Sign in to use institutional templates"
                    description="The template library is available to members who are authorised to create documents."
                  >
                    <Templates />
                  </RequireAuth>
                }
              />
              <Route
                path="/onboarding"
                element={
                  <RequireAuth
                    title="Sign in to open the onboarding pack"
                    description="The information pack, policies and agreements for everyone joining The Gathering & Co."
                  >
                    <Onboarding />
                  </RequireAuth>
                }
              />
              <Route path="/sign/:token" element={<Sign />} />
              <Route path="/s/:token" element={<SharedLinkPage />} />
              <Route path="/event-day" element={<EventDayPage />} />
              <Route path="/ref/:ref" element={<RequireAuth><RefRedirect /></RequireAuth>} />
              <Route path="/portal" element={<RequireAuth title="Sign in to the partner portal" description="Documents The Gathering & Co. has shared with your organisation."><PortalPage /></RequireAuth>} />
              <Route path="/portal/:id" element={<RequireAuth title="Sign in to the partner portal" description="Documents The Gathering & Co. has shared with your organisation."><PortalPage /></RequireAuth>} />
              <Route
                path="/library"
                element={
                  <RequireAuth title="Sign in to open the library" description="Every document by file type and by purpose, ready to send as a pack.">
                    <Library />
                  </RequireAuth>
                }
              />
              <Route
                path="/calendar"
                element={
                  <RequireAuth title="Sign in to see your calendar" description="Your tasks, deadlines and meetings from the Hub and GatherOS.">
                    <CalendarPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/profile"
                element={
                  <RequireAuth title="Sign in to open your profile" description="Your details, display choices and role duties.">
                    <ProfilePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/signatures"
                element={
                  <RequireAuth
                    title="Sign in to see signatures"
                    description="Documents sent for signature and the signed documents repository."
                  >
                    <Signatures />
                  </RequireAuth>
                }
              />
              <Route
                path="/signatures/:id"
                element={
                  <RequireAuth
                    title="Sign in to see this signed document"
                    description="The signed copy and its signature certificate."
                  >
                    <SignatureDetail />
                  </RequireAuth>
                }
              />
              <Route
                path="/brand"
                element={
                  <RequireAuth
                    title="Sign in to open the brand centre"
                    description="Official logo files, colours, typeface and the letterhead."
                  >
                    <Brand />
                  </RequireAuth>
                }
              />
              <Route
                path="/archives"
                element={
                  <RequireAuth
                    title="Sign in to view archived records"
                    description="Archived institutional records remain discoverable to authorised members."
                  >
                    <Archives />
                  </RequireAuth>
                }
              />
              <Route
                path="/welcome"
                element={
                  <RequireAuth title="Sign in to see your welcome guide" description="What to read and sign before you start, and why it matters.">
                    <Welcome />
                  </RequireAuth>
                }
              />
              <Route
                path="/my-documents"
                element={
                  <RequireAuth title="Sign in to see your documents" description="The documents for your role: what to sign, what to read, and what you have signed.">
                    <MyDocuments />
                  </RequireAuth>
                }
              />
              <Route
                path="/workspace"
                element={
                  <RequireAuth
                    title="Sign in to open your workspace"
                    description="Your tasks, acknowledgements and owned records are tied to your institutional account."
                  >
                    <Workspace />
                  </RequireAuth>
                }
              />
              <Route
                path="/guide"
                element={
                  <RequireAuth
                    title="Sign in to open the site guide"
                    description="How to use the Knowledge Hub: the first steps, the map of every area, the labels and each common task."
                  >
                    <Guide />
                  </RequireAuth>
                }
              />
              <Route
                path="/assistant"
                element={
                  <RequireAuth
                    title="Sign in to use the knowledge assistant"
                    description="Retrieval is limited to the records your role is authorised to read."
                  >
                    <Assistant />
                  </RequireAuth>
                }
              />
              <Route
                path="/people"
                element={
                  <RequireAuth
                    title="Sign in to view people records"
                    description="Engagement records contain personal and contractual information and are restricted to authorised officers."
                  >
                    <People />
                  </RequireAuth>
                }
              />
              <Route
                path="/finance"
                element={
                  <RequireAuth
                    title="Sign in to view finance records"
                    description="Financial documentation is restricted to authorised officers."
                  >
                    <Finance />
                  </RequireAuth>
                }
              />
              <Route
                path="/registers"
                element={
                  <RequireAuth
                    title="Sign in to view institutional registers"
                    description="Funding, intellectual property, brand, financial and compliance registers are restricted to authorised members."
                  >
                    <Registers />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAuth
                    title="Sign in to the Administration Centre"
                    description="System administration is restricted to the organisation's Super Administrator."
                  >
                    <Admin />
                  </RequireAuth>
                }
              />
              <Route path="/app" element={<GetApp />} />
              <Route
                path="/offline"
                element={
                  <RequireAuth
                    title="Sign in to open offline reading"
                    description="Records saved on this device for reading without a network connection."
                  >
                    <Offline />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        </MotionConfig>
        <Toaster />
        <AppUpdate />
      </ConvexAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
