import { IdleTimeout, TwoStepGate } from "@/components/security";
import { IconTrigger, NAV_ANIMATED } from "@/components/animated-icon";
import { PrintLock } from "@/components/download-access";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Marquee } from "@/components/velora/marquee";
import { ScrollProgress } from "@/components/velora/scroll-progress";
import { ThemeToggler } from "@/components/velora/theme-toggler";
import { useTheme } from "@/hooks/use-theme";
import { OpenChip, linkButtonClass } from "@/components/institutional";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useDesktopAlerts } from "@/hooks/use-desktop-alerts";
import { toast } from "sonner";
import { LogoHorizontal, LogoMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  CheckCheck,
  Compass,
  ExternalLink,
  FileStack,
  FileText,
  FolderArchive,
  FolderKanban,
  Gauge,
  Landmark,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Palette,
  ScrollText,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { detachPush } from "@/lib/app-updates";
import {
  categoryLabel,
  relativeTime,
  roleLabel,
  statusMeta,
} from "@/lib/taxonomy";
import { navGroupsFor, navItemActive, type NavGroup } from "@/lib/nav";
import type { NotificationItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HelpMenu, TourProvider } from "@/components/tour/tour-provider";
import { AssistantChat } from "@/components/assistant-chat";

const STRIP = [
  "Documents",
  "Library",
  "Registers",
  "Knowledge",
  "Policies",
  "Contracts",
  "Signatures",
  "Projects",
  "Templates",
  "Archives",
  "People",
  "Finance",
];

function initials(name?: string | null) {
  if (!name) return "GC";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "GC";
}

/** One list of links, grouped, shared by the desktop sidebar and the phone menu. */
function SidebarNav({
  groups,
  pathname,
  search,
  onNavigate,
  idPrefix,
}: {
  groups: NavGroup[];
  pathname: string;
  search: string;
  onNavigate?: () => void;
  idPrefix: string;
}) {
  return (
    <nav aria-label="Main navigation" data-tour="nav" className="flex flex-col gap-4 px-3 py-3">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 flex items-center gap-2 px-2 font-display text-[0.54rem] font-semibold uppercase tracking-[0.18em] text-[#FAF5F0]/45">
            <span aria-hidden className="h-2 w-[2px] bg-[#33CC7A]" />
            {group.title}
            <span className="ml-auto font-mono text-[0.5rem] text-[#FAF5F0]/30">{group.items.length}</span>
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const external = /^https?:\/\//.test(item.href);
              const active = navItemActive(pathname, search, item.href);
              if (external) {
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={onNavigate}
                      title={item.hint}
                      className="group relative flex items-center gap-2.5 px-2.5 py-[7px] text-[0.76rem] font-medium text-[#FAF5F0]/68 transition-colors duration-200 hover:bg-[#1F3954]/60 hover:text-[#FAF5F0]"
                    >
                      <item.icon aria-hidden="true" className="size-4 shrink-0 text-[#FAF5F0]/45 transition-colors duration-200 group-hover:text-[#33CC7A]" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <ExternalLink aria-hidden="true" className="size-3 shrink-0 text-[#FAF5F0]/35 group-hover:text-[#33CC7A]" />
                    </a>
                  </li>
                );
              }
              const animated = NAV_ANIMATED[item.href];
              const iconClass = cn(
                "size-4 shrink-0 transition-colors duration-200",
                active ? "text-[#33CC7A]" : "text-[#FAF5F0]/45 group-hover:text-[#33CC7A]",
              );
              const link = (handlers: Record<string, unknown>, animatedIcon: React.ReactNode) => (
                  <NavLink
                    {...handlers}
                    to={item.href}
                    onClick={(event) => { (handlers.onClick as ((e: React.MouseEvent) => void) | undefined)?.(event); onNavigate?.(); }}
                    title={item.hint}
                    className={cn(
                      "group relative flex items-center gap-2.5 px-2.5 py-[7px] text-[0.76rem] font-medium transition-colors duration-200 ease-[var(--ease-out)]",
                      active
                        ? "bg-[#1F3954] text-[#FAF5F0]"
                        : "text-[#FAF5F0]/68 hover:bg-[#1F3954]/60 hover:text-[#FAF5F0]",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`${idPrefix}-active`}
                        className="absolute inset-y-1 left-0 w-[3px] bg-[#33CC7A]"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    {animatedIcon ? <span className={cn(iconClass, "grid place-items-center")}>{animatedIcon}</span> : <item.icon aria-hidden="true" className={iconClass} />}
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {active && <span className="size-1 rounded-full bg-[#33CC7A]" />}
                  </NavLink>
              );
              return (
                <li key={item.href}>
                  {animated ? <IconTrigger name={animated} size={16}>{(handlers, icon) => link(handlers, icon)}</IconTrigger> : link({}, null)}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({
  user,
  onSignOut,
}: {
  user: { name?: string | null; email?: string | null; role?: string | null; department?: string | null };
  onSignOut: () => void;
}) {
  return (
    <div className="border-t border-[#24384d] p-3">
      <div className="flex items-center gap-2.5 px-1.5 py-1.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#33CC7A] font-display text-[0.66rem] font-bold text-[#112236]">
          {initials(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[0.74rem] font-semibold text-[#FAF5F0]">
            {user.name ?? "Institutional member"}
          </p>
          <p className="truncate text-[0.58rem] text-[#33CC7A]">
            {roleLabel(user.role)}
            {user.department ? ` · ${user.department}` : ""}
          </p>
        </div>
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        <Link
          to="/profile"
          className="flex items-center justify-center gap-1.5 border border-[#FAF5F0]/15 px-2 py-1.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.08em] text-[#FAF5F0]/75 transition-colors hover:border-[#33CC7A]/60 hover:text-[#FAF5F0]"
        >
          <UserRound className="size-3" /> Profile
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex cursor-pointer items-center justify-center gap-1.5 border border-[#FAF5F0]/15 px-2 py-1.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.08em] text-[#FAF5F0]/75 transition-colors hover:border-red-300/60 hover:text-red-200"
        >
          <LogOut className="size-3" /> Sign out
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const ensureProfile = useMutation(api.accounts.ensureProfile);
  const initialise = useMutation(api.seed.initialise);

  const [searchOpen, setSearchOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const notifications = useQuery(api.notifications.list);
  const unread = useQuery(api.notifications.unreadCount);
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const removeSub = useMutation(api.notifications.removeSubscription);
  const alerts = useDesktopAlerts();

  async function enableAlerts() {
    const result = await alerts.enable();
    if (result === "granted") toast.success("Device alerts are on.");
    if (result === "denied") toast.error("Alerts are blocked. Allow them in your browser settings.");
  }

  const results = useQuery(
    api.documents.list,
    term.trim().length > 1 ? { q: term.trim(), limit: 8 } : "skip",
  );
  const finds = useQuery(
    api.search.all,
    term.trim().length > 1 ? { q: term.trim(), limit: 5 } : "skip",
  );

  const groups = navGroupsFor(user?.role);
  const isAdmin = user?.role === "admin";
  const homeHref = user?.role === "partner" ? "/portal" : "/dashboard";
  const activeItem = groups.flatMap((g) => g.items).find((item) => navItemActive(location.pathname, location.search, item.href));
  let section = activeItem?.label;
  if (!section) {
    if (location.pathname.startsWith("/documents")) section = "Documents";
    else if (location.pathname.startsWith("/signatures")) section = "Signatures";
    else if (location.pathname.startsWith("/projects")) section = "Projects";
    else if (location.pathname.startsWith("/portal")) section = "Partner portal";
    else section = "Knowledge Hub";
  }

  useEffect(() => {
    void initialise().catch(() => undefined);
  }, [initialise]);

  useEffect(() => {
    if (user) void ensureProfile().catch(() => undefined);
  }, [user, ensureProfile]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    // A shared device must stop getting this member's alerts.
    const endpoint = await detachPush();
    if (endpoint) void removeSub({ endpoint }).catch(() => undefined);
    await signOut();
    navigate("/");
  }

  async function openResult(documentId: string) {
    setSearchOpen(false);
    setTerm("");
    navigate(`/documents/${documentId}`);
  }

  function openGuide(slug: string) {
    setSearchOpen(false);
    setTerm("");
    navigate(`/knowledge?article=${slug}`);
  }

  function openPath(href: string) {
    setSearchOpen(false);
    setTerm("");
    navigate(href);
  }

  async function handleNotification(notification: NotificationItem) {
    // Marking as read must never stop the link from opening.
    if (!notification.read) {
      try {
        await markRead({ notificationId: notification._id });
      } catch {
        // The notification stays unread; the link still opens.
      }
    }
    setNotificationsOpen(false);
    if (notification.link) navigate(notification.link);
  }

  if (user?.accessRevoked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
        <LogoMark className="size-12" />
        <p className="eyebrow mt-6 text-navy/55">Access revoked</p>
        <h1 className="mt-2 max-w-lg text-2xl font-semibold text-deep-navy">
          Your institutional access has been withdrawn
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          A system administrator has revoked access to this account. If you
          believe this is in error, contact{" "}
          <a
            href="mailto:hello@thegatheringandco.online"
            className="text-navy underline underline-offset-2"
          >
            hello@thegatheringandco.online
          </a>
          .
        </p>
        <Button
          className="mt-6 rounded-none bg-deep-navy font-display text-[0.72rem] text-paper hover:bg-navy"
          onClick={() => void handleSignOut()}
        >
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <TourProvider role={user?.role} toursDone={user ? user.toursDone ?? [] : undefined} autoStart={Boolean(user && !user.accessRevoked)}>
    <div className="flex min-h-screen bg-paper">
      <TwoStepGate />
      <IdleTimeout />
      {user && <PrintLock />}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-deep-navy focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      {/* Left sidebar: every area of the Hub, shaped by the person's role. */}
      <aside className="no-print sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col border-r border-[#24384d] bg-[#112236] text-paper lg:flex">
        <div className="relative overflow-hidden border-b border-[#24384d] px-5 pb-4 pt-5">
          <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-9 -top-9 w-32 select-none opacity-40" />
          <Link to={homeHref} aria-label="The Gathering & Co. Knowledge Hub home" className="relative block">
            <LogoHorizontal variant="light" compact className="!h-9 !w-auto" />
          </Link>
          <p className="relative mt-2 font-display text-[0.54rem] font-semibold uppercase tracking-[0.2em] text-[#FAF5F0]/45">
            Knowledge Hub
          </p>
          {user && (
            <span className="relative mt-3 inline-flex items-center gap-1.5 border border-[#33CC7A]/40 bg-[#33CC7A]/10 px-2 py-1 font-display text-[0.54rem] font-semibold uppercase tracking-[0.1em] text-[#33CC7A]">
              <ShieldCheck className="size-3" /> {roleLabel(user.role)}
            </span>
          )}
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <SidebarNav groups={groups} pathname={location.pathname} search={location.search} idPrefix="side" />
        </div>
        <SidebarFooter user={user ?? {}} onSignOut={() => void handleSignOut()} />
      </aside>

      <div className="flex min-w-0 max-w-full flex-1 flex-col">
        <ScrollProgress className="h-[3px] bg-gradient-to-r from-green via-navy to-green" />

        {/* Institutional strip: the modules, always in motion, never in the way. */}
        <div className="no-print relative overflow-hidden border-b border-paper/10 bg-deep-navy text-paper">
          <div className="mx-auto flex h-8 max-w-[1440px] items-center gap-4 px-4 sm:px-7">
            <span className="hidden shrink-0 items-center gap-1.5 font-display text-[0.54rem] font-semibold uppercase tracking-[0.18em] text-green sm:inline-flex">
              <ShieldCheck className="size-3" /> Records governance
            </span>
            <span aria-hidden className="hidden h-3 w-px bg-paper/25 sm:block" />
            <Marquee
              className="[--duration:42s] [--gap:1.75rem] py-1.5"
              fade={false}
              pauseOnHover
              repeat={2}
              aria-hidden
            >
              {STRIP.map((label) => (
                <span
                  key={label}
                  className="flex shrink-0 items-center gap-1.75 font-display text-[0.56rem] font-medium uppercase tracking-[0.16em] text-paper/55"
                >
                  {label}
                  <span className="size-1 rounded-full bg-green/70" />
                </span>
              ))}
            </Marquee>
            <Link
              to="/guide"
              className="hidden shrink-0 items-center gap-1 font-display text-[0.54rem] font-semibold uppercase tracking-[0.14em] text-paper/70 transition-colors hover:text-green md:inline-flex"
            >
              How to use the Hub <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>

        <header
          className={cn(
            "no-print sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] transition-[background-color,border-color,box-shadow] duration-300",
            scrolled
              ? "border-navy/15 bg-paper/90 shadow-[0_20px_44px_-38px_rgba(17,34,54,0.65)] backdrop-blur-xl"
              : "border-transparent bg-paper/75 backdrop-blur-md",
          )}
        >
          <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-7">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-navy"
                    aria-label="Open navigation menu"
                    data-tour="menu"
                  >
                    <Menu className="size-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[86vw] max-w-sm gap-0 border-0 bg-[#112236] p-0 text-paper [&>button]:hidden"
                >
                  <div className="flex items-center justify-between border-b border-[#24384d] px-5 py-4">
                    <LogoHorizontal variant="light" compact className="!h-8 !w-auto" />
                    <SheetClose asChild>
                      <Button variant="ghost" size="icon" aria-label="Close menu" className="text-[#FAF5F0]/80 hover:bg-[#1F3954] hover:text-[#FAF5F0]">
                        <X className="size-4" />
                      </Button>
                    </SheetClose>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <SidebarNav
                      groups={groups}
                      pathname={location.pathname}
                      search={location.search}
                      idPrefix="mobile"
                      onNavigate={() => setMenuOpen(false)}
                    />
                  </div>
                  <div className="border-t border-[#24384d] px-4 py-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[0.72rem] text-[#FAF5F0]/80">Appearance</span>
                      <ThemeToggler
                        isDark={isDark}
                        onToggle={toggleTheme}
                        className="rounded-none border-[#FAF5F0]/20 bg-[#1F3954] text-[#FAF5F0]"
                      />
                    </div>
                  </div>
                  <div className="[&_a]:!text-[#FAF5F0]/75">
                    <SidebarFooter user={user ?? {}} onSignOut={() => void handleSignOut()} />
                  </div>
                </SheetContent>
              </Sheet>
              <Link to={homeHref} aria-label="The Gathering & Co. Knowledge Hub dashboard" className="min-w-0 overflow-hidden">
                <LogoHorizontal compact adaptive className="!h-7 !w-auto max-w-full sm:!h-8" />
              </Link>
            </div>

            <div className="hidden min-w-0 items-center gap-2 lg:flex">
              <span className="font-display text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                The Gathering &amp; Co.
              </span>
              <span aria-hidden className="text-border">/</span>
              <span className="truncate font-display text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-navy">
                {section}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="group hidden items-center gap-2 border border-border/90 bg-card/80 px-3 py-2 text-xs text-muted-foreground transition-all duration-300 hover:-translate-y-px hover:border-navy/30 hover:text-navy hover:shadow-[0_14px_26px_-22px_rgba(17,34,54,0.7)] sm:flex"
                aria-label="Search the institutional repository"
                data-tour="search"
              >
                <Search className="size-3.5" />
                <span className="hidden xl:inline">Search repository</span>
                <kbd className="ml-2 hidden border border-border bg-paper px-1.5 py-0.5 font-display text-[0.58rem] text-muted-foreground xl:inline-block">
                  ⌘K
                </kbd>
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="sm:hidden"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
              >
                <Search className="size-4" />
              </Button>

              <span className="hidden sm:inline-flex"><HelpMenu /></span>
              <ThemeToggler
                isDark={isDark}
                onToggle={toggleTheme}
                className="hidden rounded-none border-border bg-card text-navy hover:bg-paper sm:grid"
              />
              <Popover
                open={notificationsOpen}
                onOpenChange={setNotificationsOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative"
                    aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                    data-tour="notifications"
                  >
                    <Bell className="size-4" />
                    {Boolean(unread) && (
                      <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-green ring-2 ring-paper" />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-[min(380px,calc(100vw-2rem))] border-border bg-card p-0"
                >
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <div>
                      <p className="font-display text-sm font-semibold text-deep-navy">
                        Notifications
                      </p>
                      <p className="text-[0.68rem] text-muted-foreground">
                        {unread ? `${unread} unread` : "All caught up"}
                      </p>
                    </div>
                    {Boolean(unread) && (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="flex items-center gap-1 text-[0.68rem] font-medium text-navy hover:text-green"
                      >
                        <CheckCheck className="size-3" /> Mark all read
                      </button>
                    )}
                  </div>
                  {alerts.supported && alerts.state !== "granted" && (
                    <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
                      <p className="text-[0.64rem] leading-4 text-muted-foreground">
                        {alerts.state === "denied"
                          ? "Alerts are blocked. Allow them in your browser settings."
                          : "Get these notices on this device, in the browser or the app."}
                      </p>
                      {alerts.state === "default" && (
                        <button
                          type="button"
                          onClick={() => void enableAlerts()}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-navy px-2 py-1 font-display text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-navy transition-colors hover:bg-navy hover:text-paper"
                        >
                          <BellRing className="size-3" /> Turn on
                        </button>
                      )}
                    </div>
                  )}
                  <div className="max-h-[380px] overflow-y-auto">
                    {!notifications || notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-muted-foreground">
                        No notifications yet. Review tasks and acknowledgements
                        appear in My Workspace.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => void handleNotification(n)}
                          className={cn(
                            "flex w-full gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                            !n.read && "bg-green/[0.04]",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-1.5 size-1.5 shrink-0 rounded-full",
                              n.read ? "bg-border" : "bg-green",
                            )}
                          />
                          <span className="min-w-0">
                            <span className="block font-display text-xs font-semibold text-deep-navy">
                              {n.title}
                            </span>
                            <span className="mt-1 block text-[0.72rem] leading-5 text-muted-foreground">
                              {n.body}
                            </span>
                            <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.08em] text-muted-foreground/70">
                              {relativeTime(n.createdAt)}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="ml-1 flex size-9 items-center justify-center rounded-full bg-deep-navy font-display text-[0.68rem] font-semibold tracking-wide text-paper transition-opacity hover:opacity-90"
                    aria-label="Account menu"
                    data-tour="account"
                  >
                    {initials(user?.name)}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 border-border">
                  <DropdownMenuLabel className="font-normal">
                    <p className="font-display text-sm font-semibold text-deep-navy">
                      {user?.name ?? "Institutional member"}
                    </p>
                    <p className="mt-0.5 truncate text-[0.7rem] text-muted-foreground">
                      {user?.email ?? "No email on record"}
                    </p>
                    <p className="mt-2 inline-flex bg-navy/5 px-1.5 py-0.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-navy">
                      {roleLabel(user?.role)}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/workspace")}>
                    <UserRound className="size-4" /> My Workspace
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <UserRound className="size-4" /> Your profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/guide")}>
                    <Compass className="size-4" /> How to use the Hub
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/assistant")}>
                    <Sparkles className="size-4" /> Knowledge Assistant
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/brand")}>
                    <Palette className="size-4" /> Brand centre
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/people")}>
                    <UserRound className="size-4" /> People &amp; engagement
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/finance")}>
                    <ShieldCheck className="size-4" /> Finance &amp; procurement
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/registers")}>
                    <ScrollText className="size-4" /> Registers &amp; compliance
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => navigate("/admin")}>
                      <Settings2 className="size-4" /> Administration Centre
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void handleSignOut()}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="mx-auto w-full min-w-0 max-w-[1440px] overflow-x-clip px-4 pb-[calc(5.75rem+env(safe-area-inset-bottom))] pt-6 sm:px-7 lg:pb-8 lg:pt-8"
          >
            {children}
          </motion.div>
        </main>

        <footer className="no-print relative overflow-hidden border-t-[3px] border-green bg-navy text-paper">
          <div className="relative border-b border-paper/10">
            <Marquee
              className="[--duration:46s] [--gap:2.5rem] py-2.5"
              pauseOnHover
              repeat={2}
              aria-hidden
            >
              {[
                "Good things happen when people come together",
                "Documents",
                "Policies",
                "Registers",
                "Signatures",
                "Projects",
                "Institutional memory",
              ].map((label) => (
                <span
                  key={label}
                  className="flex shrink-0 items-center gap-2.5 font-display text-[0.56rem] font-medium uppercase tracking-[0.2em] text-paper/50"
                >
                  {label}
                  <span className="size-1 rounded-full bg-green" />
                </span>
              ))}
            </Marquee>
          </div>
          <img aria-hidden="true" alt="" src="/brand/watermark-circle-on-dark.svg" className="pointer-events-none absolute -right-24 -bottom-40 w-[420px] select-none opacity-60" />
          <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-7 sm:px-7 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              <LogoMark tone="paper" className="mt-0.5 size-14" />
              <div>
                <p className="font-display text-[0.78rem] font-bold tracking-[0.02em] text-paper">
                  The Gathering &amp; Co. — Knowledge Hub
                </p>
                <p className="mt-0.5 font-display text-[0.66rem] font-semibold text-green">
                  Good things happen when people come together.
                </p>
                <p className="mt-1.5 max-w-md text-[0.68rem] leading-5 text-paper/70">
                  Institutional document management, records governance and
                  organisational memory. Access is enforced server-side against
                  role, assignment and classification.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.66rem] text-paper/75">
              <Link to="/app" className="inline-flex items-center gap-1 hover:text-green">
                <Smartphone className="size-3" /> Get the app
              </Link>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="size-3" /> Records governance
              </span>
              <span className="inline-flex items-center gap-1">
                <Gauge className="size-3" /> Audit logged
              </span>
              <span>© {new Date().getFullYear()} The Gathering &amp; Co.</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Phone tab bar: the four places people open most, always one tap away. */}
      <nav
        aria-label="Quick navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#24384d] bg-[#112236] pb-[env(safe-area-inset-bottom)] text-[#FAF5F0] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {(user?.role === "partner"
            ? [
                { href: "/portal", label: "Portal", icon: FileStack },
                { href: "/profile", label: "Profile", icon: UserRound },
                { href: "/guide", label: "Guide", icon: Compass },
                { href: "/app", label: "App", icon: Smartphone },
              ]
            : [
                { href: homeHref, label: "Home", icon: LayoutDashboard },
                { href: "/workspace", label: "My work", icon: ListChecks },
                { href: "/documents", label: "Records", icon: FileStack },
                { href: "/calendar", label: "Calendar", icon: CalendarDays },
                { href: "/app", label: "App", icon: Smartphone },
              ]
          ).map((tab) => {
            const active = navItemActive(location.pathname, location.search, tab.href);
            return (
              <li key={tab.href}>
                <NavLink
                  to={tab.href}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 py-2.5 font-display text-[0.56rem] font-semibold uppercase tracking-[0.08em] transition-colors",
                    active ? "text-[#33CC7A]" : "text-[#FAF5F0]/60 hover:text-[#FAF5F0]",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-x-5 top-0 h-[2px] bg-[#33CC7A]" />}
                  <tab.icon className="size-[18px]" aria-hidden />
                  {tab.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <AssistantChat />

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-[12%] max-w-2xl translate-y-0 gap-0 border-border bg-card p-0">
          <DialogTitle className="sr-only">Search the repository</DialogTitle>
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <Search className="size-4 text-muted-foreground" />
            <Input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search by title, reference, content, tag or owner…"
              className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="max-h-[55vh] overflow-y-auto">
            {term.trim().length < 2 ? (
              <div className="px-4 py-6 text-[0.72rem] leading-6 text-muted-foreground">
                <p className="font-display text-xs font-semibold text-deep-navy">
                  Search the institutional repository
                </p>
                <p className="mt-1">
                  Results are limited to records your role may read. Try
                  “Rules of Engagement”, “safeguarding”, “TGC-POL-007” or
                  “Fuckup Nights”.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {[
                    { label: "Document library", href: "/documents" },
                    { label: "Knowledge Base", href: "/knowledge" },
                    { label: "Policies", href: "/policies" },
                    { label: "Contracts register", href: "/contracts" },
                    { label: "Projects & Events", href: "/projects" },
                  ].map((s) => (
                    <button
                      key={s.href}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(s.href);
                      }}
                      className={linkButtonClass}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : !results ? (
              <p className="px-4 py-6 text-xs text-muted-foreground">
                Searching authorised records…
              </p>
            ) : results.length === 0 && !finds ? (
              <p className="px-4 py-6 text-xs text-muted-foreground">
                Searching contracts, registers, projects and people…
              </p>
            ) : results.length === 0 &&
              (finds?.guides.length ?? 0) + (finds?.contracts.length ?? 0) + (finds?.registers.length ?? 0) + (finds?.projects.length ?? 0) + (finds?.people.length ?? 0) === 0 ? (
              <p className="px-4 py-6 text-xs leading-5 text-muted-foreground">
                No records match that search within your access. Restricted
                records are not listed.
              </p>
            ) : (
              <>
                {results.length > 0 && (
                  <ul>
                    {results.map((r) => (
                      <li key={r._id}>
                        <button
                          type="button"
                          onClick={() => void openResult(r._id)}
                          className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60"
                        >
                          <FileStack className="mt-0.5 size-4 shrink-0 text-navy/50" />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-xs font-semibold text-deep-navy">
                                {r.title}
                              </span>
                              <span className="font-mono text-[0.6rem] text-muted-foreground">
                                {r.ref}
                              </span>
                            </span>
                            <span className="mt-1 flex flex-wrap items-center gap-2 text-[0.64rem] text-muted-foreground">
                              <span>{categoryLabel(r.category, true)}</span>
                              <span>·</span>
                              <span>{r.owner}</span>
                              <span>·</span>
                              <span className="uppercase tracking-[0.06em]">
                                {statusMeta(r.status).label}
                              </span>
                            </span>
                          </span>
                          <OpenChip />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {((finds?.guides.length ?? 0) > 0) && (
                  <>
                    <p className="border-y border-border bg-muted/40 px-4 py-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      Guides &amp; knowledge
                    </p>
                    <ul>
                      {(finds?.guides ?? []).map((g) => (
                        <li key={g._id}>
                          <button
                            type="button"
                            onClick={() => openGuide(g.slug)}
                            className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60"
                          >
                            <BookOpen className="mt-0.5 size-4 shrink-0 text-navy/50" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-xs font-semibold text-deep-navy">
                                {g.title}
                              </span>
                              <span className="mt-1 block text-[0.7rem] leading-5 text-muted-foreground">
                                {g.summary}
                              </span>
                              <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.08em] text-muted-foreground/70">
                                {g.section}
                              </span>
                            </span>
                            <OpenChip />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {(finds?.contracts.length ?? 0) > 0 && (
                  <>
                    <p className="border-y border-border bg-muted/40 px-4 py-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      Contracts
                    </p>
                    <ul>
                      {(finds?.contracts ?? []).map((c) => (
                        <li key={c._id}>
                          <button type="button" onClick={() => openPath("/contracts")} className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60">
                            <FileText className="mt-0.5 size-4 shrink-0 text-navy/50" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-xs font-semibold text-deep-navy">{c.title}</span>
                              <span className="mt-1 block text-[0.64rem] text-muted-foreground">{c.ref} · {c.counterparty}{c.expiryDate ? ` · ends ${c.expiryDate}` : ""}</span>
                            </span>
                            <OpenChip />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {(finds?.registers.length ?? 0) > 0 && (
                  <>
                    <p className="border-y border-border bg-muted/40 px-4 py-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      Registers
                    </p>
                    <ul>
                      {(finds?.registers ?? []).map((r) => (
                        <li key={r._id}>
                          <button type="button" onClick={() => openPath(`/registers?tab=${r.register}`)} className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60">
                            <Landmark className="mt-0.5 size-4 shrink-0 text-navy/50" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-xs font-semibold text-deep-navy">{r.label}</span>
                              <span className="mt-1 block truncate text-[0.64rem] text-muted-foreground">{r.registerLabel}{r.detail ? ` · ${r.detail}` : ""}</span>
                            </span>
                            <OpenChip />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {(finds?.projects.length ?? 0) > 0 && (
                  <>
                    <p className="border-y border-border bg-muted/40 px-4 py-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      Projects &amp; events
                    </p>
                    <ul>
                      {(finds?.projects ?? []).map((p) => (
                        <li key={p._id}>
                          <button type="button" onClick={() => openPath(`/projects/${p._id}`)} className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60">
                            <FolderKanban className="mt-0.5 size-4 shrink-0 text-navy/50" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-xs font-semibold text-deep-navy">{p.title}</span>
                              <span className="mt-1 block text-[0.64rem] text-muted-foreground">{p.detail}</span>
                            </span>
                            <OpenChip />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {(finds?.people.length ?? 0) > 0 && (
                  <>
                    <p className="border-y border-border bg-muted/40 px-4 py-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-navy/60">
                      People
                    </p>
                    <ul>
                      {(finds?.people ?? []).map((u) => (
                        <li key={u._id}>
                          <button type="button" onClick={() => openPath("/people")} className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-muted/60">
                            <Users className="mt-0.5 size-4 shrink-0 text-navy/50" />
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-xs font-semibold text-deep-navy">{u.name}</span>
                              <span className="mt-1 block text-[0.64rem] text-muted-foreground">{[u.email, u.title, u.department].filter(Boolean).join(" · ")}</span>
                            </span>
                            <OpenChip />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[0.6rem] text-muted-foreground">
            <span>Only authorised records appear in results.</span>
            <span className="inline-flex items-center gap-1">
              <FolderArchive className="size-3" /> Institutional repository
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </TourProvider>
  );
}
