/** The sidebar map of the Hub. Each role sees only the areas that concern it. */
import type { LucideIcon } from "lucide-react";
import { FileSignature,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Compass,
  ExternalLink,
  FileStack,
  FileText,
  FolderArchive,
  FolderKanban,
  History,
  Landmark,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  ListChecks,
  Mail,
  Map,
  Palette,
  PenLine,
  ScrollText,
  Send,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  WifiOff,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see this item. Missing means every internal member. */
  roles?: string[];
  /** Extra note shown in the role-based menu. */
  hint?: string;
};

export type NavGroup = { title: string; items: NavItem[] };

export const GATHEROS_URL = "https://os.thegatheringandco.online/dashboard";

export const LEADERSHIP = ["admin", "ceo", "ops", "lead", "manager", "finance", "comms", "partnerships"];
export const REVIEWERS = ["admin", "ceo", "ops", "lead"];

const ALL_GROUPS: NavGroup[] = [
  {
    title: "Home",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, hint: "Your live overview" },
      { href: "/progress", label: "Team progress", icon: TrendingUp, roles: LEADERSHIP, hint: "Members and reviews" },
      { href: "/calendar", label: "Calendar", icon: CalendarDays, hint: "Dates and deadlines" },
      { href: "/workspace", label: "My workspace", icon: ListChecks, hint: "Tasks for you" },
      { href: "/assistant", label: "Assistant", icon: Sparkles, hint: "Ask the records" },
      { href: GATHEROS_URL, label: "GatherOS", icon: ExternalLink, hint: "Operations system (opens in a new tab)" },
    ],
  },
  {
    title: "Documents & records",
    items: [
      { href: "/my-documents", label: "My documents", icon: FileSignature, hint: "To sign and read for your role" },
      { href: "/documents", label: "Documents", icon: FileStack, hint: "Every record" },
      { href: "/library", label: "Library & packs", icon: Library, hint: "Send a pack" },
      { href: "/signatures", label: "Signatures", icon: PenLine, hint: "Sign and send" },
      { href: "/policies", label: "Policies", icon: ScrollText, hint: "Rules and procedures" },
      { href: "/contracts", label: "Contracts", icon: FileText, roles: ["admin", "ceo", "ops", "lead", "manager", "finance", "partnerships"], hint: "Agreements" },
      { href: "/registers", label: "Registers", icon: Landmark, roles: LEADERSHIP, hint: "Compliance lists" },
      { href: "/projects", label: "Projects & events", icon: FolderKanban, hint: "Delivery archives" },
      { href: "/templates", label: "Templates", icon: LayoutTemplate, hint: "Reusable formats" },
      { href: "/archives", label: "Archives", icon: FolderArchive, roles: ["admin", "ceo", "ops", "lead", "manager"], hint: "Closed records" },
    ],
  },
  {
    title: "Organisation",
    items: [
      { href: "/onboarding", label: "Onboarding", icon: Compass, hint: "Your starting pack" },
      { href: "/knowledge", label: "Knowledge base", icon: BookOpen, hint: "Guides and notices" },
      { href: "/people", label: "People", icon: Users, roles: ["admin", "ceo", "ops", "lead", "manager", "partnerships"], hint: "Team and roles" },
      { href: "/finance", label: "Finance", icon: Wallet, roles: ["admin", "ceo", "finance", "ops"], hint: "Budgets and buying" },
      { href: "/brand", label: "Brand centre", icon: Palette, hint: "Logos and colours" },
      { href: "/profile", label: "Your profile", icon: UserRound, hint: "Details and duties" },
      { href: "/guide", label: "How to use the Hub", icon: Map, hint: "Short walkthrough" },
      { href: "/app", label: "Get the app", icon: Smartphone, hint: "Install on your phone or computer" },
      { href: "/offline", label: "Offline reading", icon: WifiOff, hint: "Records saved on this device" },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/admin", label: "Admin centre", icon: Settings2, roles: ["admin"], hint: "System setup" },
      { href: "/admin?tab=members", label: "Members & roles", icon: Users, roles: ["admin"], hint: "Invite and change roles" },
      { href: "/admin?tab=access", label: "Access levels", icon: ShieldCheck, roles: ["admin"], hint: "Who reads what" },
      { href: "/admin?tab=sent", label: "Documents sent out", icon: Send, roles: ["admin"], hint: "Edit a sent record" },
      { href: "/admin?tab=audit", label: "Audit trail", icon: History, roles: ["admin"], hint: "Every action" },
      { href: "/signatures?tab=emails", label: "Sent emails", icon: Mail, roles: ["admin", "ceo", "ops", "partnerships", "lead"], hint: "Forward a pack" },
      { href: "/signatures?tab=starters", label: "New starters", icon: ClipboardList, roles: ["admin", "ceo", "ops", "partnerships", "lead"], hint: "NDA-signed people" },
    ],
  },
];

/** The groups for a role. The Super Administrator sees everything. */
export function navGroupsFor(role?: string | null) {
  if (role === "partner") {
    return [
      {
        title: "Partner",
        items: [
          { href: "/portal", label: "Partner portal", icon: FileStack, hint: "Shared with you" },
          { href: "/profile", label: "Your profile", icon: UserRound },
          { href: "/guide", label: "How to use the Hub", icon: Map },
        ],
      },
    ] satisfies NavGroup[];
  }
  const r = role === "user" || role === "member" ? "collaborator" : (role ?? "");
  return ALL_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => !item.roles || r === "admin" || item.roles.includes(r)),
  })).filter((g) => g.items.length > 0);
}

export function navItemActive(pathname: string, search: string, href: string) {
  if (/^https?:\/\//.test(href)) return false;
  const [path, query] = href.split("?");
  if (query) {
    if (pathname !== path) return false;
    const want = new URLSearchParams(query);
    const have = new URLSearchParams(search);
    for (const [k, v] of want.entries()) if (have.get(k) !== v) return false;
    return true;
  }
  if (path === "/dashboard") return pathname === "/dashboard";
  if (path === "/signatures" || path === "/admin") return pathname === path && !new URLSearchParams(search).get("tab");
  if (path === "/profile" || path === "/guide" || path === "/assistant") return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}
