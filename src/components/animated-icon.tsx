/**
 * Animated icons (react-useanimations). Each icon is its own small module, so only the ones listed
 * here are bundled. Icons follow the text colour and stay still for people who prefer less motion.
 *
 * Use <AnimatedIcon name="mail" /> for an icon that animates when it is pointed at, or
 * <IconTrigger> to make a whole link or button play the icon when it is hovered or focused.
 */

import UseAnimations, { type Interaction } from "react-useanimations";
import type { ReactElement } from "react";
import activity from "react-useanimations/lib/activity";
import archive from "react-useanimations/lib/archive";
import award from "react-useanimations/lib/award";
import barChart from "react-useanimations/lib/barChart";
import bookOpen from "react-useanimations/lib/bookOpen";
import bookmark from "react-useanimations/lib/bookmark";
import briefcase from "react-useanimations/lib/briefcase";
import calendar from "react-useanimations/lib/calendar";
import checkCircle from "react-useanimations/lib/checkCircle";
import clipboard from "react-useanimations/lib/clipboard";
import dollarSign from "react-useanimations/lib/dollarSign";
import download from "react-useanimations/lib/download";
import edit from "react-useanimations/lib/edit";
import fileText from "react-useanimations/lib/fileText";
import folder from "react-useanimations/lib/folder";
import help from "react-useanimations/lib/help";
import home from "react-useanimations/lib/home";
import inbox from "react-useanimations/lib/inbox";
import layers from "react-useanimations/lib/layers";
import lock from "react-useanimations/lib/lock";
import logOut from "react-useanimations/lib/logOut";
import mail from "react-useanimations/lib/mail";
import notification from "react-useanimations/lib/notification";
import penTool from "react-useanimations/lib/penTool";
import send from "react-useanimations/lib/send";
import settings from "react-useanimations/lib/settings";
import shield from "react-useanimations/lib/shield";
import smartphone from "react-useanimations/lib/smartphone";
import star from "react-useanimations/lib/star";
import trendingUp from "react-useanimations/lib/trendingUp";
import user from "react-useanimations/lib/user";
import users from "react-useanimations/lib/users";
import wifiOff from "react-useanimations/lib/wifiOff";
import zap from "react-useanimations/lib/zap";
import checkBox from "react-useanimations/lib/checkBox";
import loading2 from "react-useanimations/lib/loading2";
import globe from "react-useanimations/lib/globe";
import externalLink from "react-useanimations/lib/externalLink";
import messageCircle from "react-useanimations/lib/messageCircle";
import trash2 from "react-useanimations/lib/trash2";

export const ICONS = {
  activity, archive, award, barChart, bookOpen, bookmark, briefcase, calendar, checkCircle, clipboard, dollarSign, download, edit, fileText, folder, help, home, inbox, layers, lock, logOut, mail, notification, penTool, send, settings, shield, smartphone, star, trendingUp, user, users, wifiOff, zap, checkBox, loading2, globe, externalLink, messageCircle, trash2,
};
export type IconName = keyof typeof ICONS;

export function AnimatedIcon({ name, size = 20, interaction, className, label }: { name: IconName; size?: number | string; interaction?: Interaction; className?: string; label?: string }) {
  return (
    <UseAnimations
      animation={ICONS[name]}
      size={size}
      interaction={interaction}
      className={className}
      {...(label ? { "aria-label": label, role: "img" } : { "aria-hidden": true })}
    />
  );
}

type EventHandlers = Record<string, ((event: never) => void) | undefined>;

/** Merges the icon's hover/focus/click handlers with your own on the element you render. */
function merge(mine: EventHandlers, theirs: EventHandlers) {
  const out: EventHandlers = { ...theirs };
  for (const [key, fn] of Object.entries(mine)) {
    const other = theirs[key];
    out[key] = other ? (event: never) => { (other as (e: never) => void)(event); (fn as (e: never) => void)?.(event); } : fn;
  }
  return out;
}

/**
 * Plays the icon when the whole element (a link, a button, a nav item) is hovered or focused.
 * `children` receives the props to spread on that element and the icon to place inside it.
 */
export function IconTrigger({ name, size = 20, interaction = "hover-replay", handlers = {}, children }: {
  name: IconName;
  size?: number | string;
  interaction?: Interaction;
  handlers?: EventHandlers;
  children: (props: EventHandlers, icon: ReactElement) => ReactElement;
}) {
  return (
    <UseAnimations
      animation={ICONS[name]}
      size={size}
      interaction={interaction}
      render={(eventProps, animationProps) => children(merge(eventProps as unknown as EventHandlers, handlers), <span {...animationProps} aria-hidden="true" />)}
    />
  );
}

/** Animated icon for each Hub page in the sidebar (the lucide icon is the fallback). */
export const NAV_ANIMATED: Record<string, IconName> = {
  "/dashboard": "home", "/progress": "trendingUp", "/calendar": "calendar", "/workspace": "checkBox", "/assistant": "zap",
  "/my-documents": "folder", "/documents": "fileText", "/library": "layers", "/signatures": "penTool", "/policies": "shield",
  "/contracts": "briefcase", "/registers": "clipboard", "/projects": "star", "/templates": "edit", "/archives": "archive",
  "/onboarding": "award", "/knowledge": "bookOpen", "/people": "users", "/finance": "dollarSign", "/brand": "bookmark",
  "/profile": "user", "/guide": "help", "/app": "smartphone", "/offline": "wifiOff", "/admin": "settings",
  "/admin?tab=members": "users", "/admin?tab=access": "lock", "/admin?tab=sent": "send", "/admin?tab=audit": "activity",
  "/signatures?tab=emails": "mail", "/signatures?tab=starters": "inbox", "/portal": "globe",
};
