/**
 * A compact map of the hub. Each area is one small tile. The dashboard shows it
 * as the main view, and the mobile menu shows the same tiles, so a person can
 * open any part of the hub without a long scroll.
 *
 * Motion: one entrance per group. The group fades in; its tiles follow on a
 * short, capped CSS delay. Nothing waits behind a long queue.
 */
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileStack,
  FolderArchive,
  FolderKanban,
  Landmark,
  LayoutTemplate,
  Library,
  Palette,
  ScrollText,
  Settings2,
  Signature,
  Sparkles,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { NumberTicker } from "@/components/velora/number-ticker";
import { SectionLabel } from "@/components/institutional";
import { fadeUp } from "@/lib/motion";

type HubArea = {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

const HUB_GROUPS: { title: string; areas: HubArea[] }[] = [
  {
    title: "Records & library",
    areas: [
      { href: "/documents", label: "Documents", hint: "Every record", icon: FileStack },
      { href: "/library", label: "Library", hint: "Browse by subject", icon: Library },
      { href: "/registers", label: "Registers", hint: "Compliance lists", icon: Landmark },
      { href: "/policies", label: "Policies", hint: "Rules and procedures", icon: ScrollText },
      { href: "/contracts", label: "Contracts", hint: "Agreements and legal", icon: ExternalLink },
      { href: "/signatures", label: "Signatures", hint: "Sign and send", icon: Signature },
      { href: "/projects", label: "Projects", hint: "Events and delivery", icon: FolderKanban },
      { href: "/templates", label: "Templates", hint: "Reusable formats", icon: LayoutTemplate },
      { href: "/archives", label: "Archives", hint: "Closed material", icon: FolderArchive },
    ],
  },
  {
    title: "Your work",
    areas: [
      { href: "/workspace", label: "My Workspace", hint: "Tasks and approvals", icon: ClipboardCheck },
      { href: "/calendar", label: "Calendar", hint: "Dates and deadlines", icon: CalendarDays },
      { href: "/onboarding", label: "Onboarding", hint: "Your starting pack", icon: Compass },
      { href: "/assistant", label: "Assistant", hint: "Ask the records", icon: Sparkles },
      { href: "/profile", label: "Your profile", hint: "Details and notices", icon: UserRound },
    ],
  },
  {
    title: "Knowledge & organisation",
    areas: [
      { href: "/knowledge", label: "Knowledge", hint: "Notices and guides", icon: BookOpen },
      { href: "/people", label: "People", hint: "Team and engagement", icon: Users },
      { href: "/finance", label: "Finance", hint: "Budgets and buying", icon: Wallet },
      { href: "/brand", label: "Brand centre", hint: "Logos and colours", icon: Palette },
      { href: "/guide", label: "How to use", hint: "Short walkthrough", icon: Compass },
    ],
  },
  {
    title: "Administration",
    areas: [
      { href: "/admin", label: "Admin Centre", hint: "People, roles, setup", icon: Settings2, adminOnly: true },
    ],
  },
];

function visibleGroups(isAdmin: boolean) {
  return HUB_GROUPS.map((group) => ({
    ...group,
    areas: group.areas.filter((area) => !area.adminOnly || isAdmin),
  })).filter((group) => group.areas.length > 0);
}

/** One grid of tiles. Small enough for a phone: two tiles per row. */
export function HubTileGrid({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="space-y-5">
      {visibleGroups(isAdmin).map((group, groupIndex) => (
        <motion.div
          key={group.title}
          {...fadeUp}
          transition={{ ...fadeUp.transition, delay: groupIndex * 0.05 }}
        >
          <p className="mb-2 flex items-center gap-2 font-display text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <span aria-hidden className="h-2 w-[2px] bg-green" />
            {group.title}
            <span className="ml-auto font-mono text-[0.55rem] text-muted-foreground/60">
              {group.areas.length}
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {group.areas.map((area, i) => (
              <Link
                key={area.href}
                to={area.href}
                style={{ "--tile-delay": `${Math.min(i * 26 + groupIndex * 34, 260)}ms` } as CSSProperties}
                className="hub-tile group relative flex items-center gap-2.5 overflow-hidden border border-border bg-card px-3 py-3 transition-[background-color,border-color,box-shadow,transform] duration-200 ease-[var(--ease-out)] hover:border-green/50 hover:bg-paper hover:shadow-[0_14px_28px_-20px_rgba(17,34,54,0.5)] active:scale-[0.98] dark:hover:bg-muted/40"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-green transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-x-100"
                />
                <span className="flex size-8 shrink-0 items-center justify-center border border-border bg-paper text-navy transition-colors duration-200 group-hover:border-green/60 group-hover:text-green-dark dark:bg-muted dark:text-paper">
                  <area.icon className="size-3.5 transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-105" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[0.72rem] font-semibold text-deep-navy">
                    {area.label}
                  </span>
                  <span className="block truncate text-[0.56rem] text-muted-foreground">{area.hint}</span>
                </span>
                <ArrowUpRight className="size-3 shrink-0 -translate-x-0.5 text-navy/25 opacity-0 transition-[transform,opacity,color] duration-200 ease-[var(--ease-out)] group-hover:translate-x-0 group-hover:text-green group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/** The dashboard map: every area of the hub, one click away. */
export function HubDirectory() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const count = visibleGroups(isAdmin).reduce((total, group) => total + group.areas.length, 0);

  return (
    <motion.section {...fadeUp} className="mt-6">
      <SectionLabel
        action={
          <span className="font-mono text-[0.58rem] text-muted-foreground">
            <NumberTicker value={count} /> areas
          </span>
        }
      >
        Open any part of the hub
      </SectionLabel>
      <div className="mt-3">
        <HubTileGrid isAdmin={isAdmin} />
      </div>
    </motion.section>
  );
}
