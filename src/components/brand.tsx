import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The Gathering & Co. brand marks.
 *
 * These are the official logo files (the same artwork used on the website,
 * the letterhead, the information pack and the decks), served from
 * /public/brand. Navy versions sit on light backgrounds; the white-and-green
 * versions sit on navy.
 */

const ASSET = {
  horizontalNavy: "/brand/logo-horizontal-navy.svg",
  horizontalLight: "/brand/logo-horizontal-white-green.svg",
  circleNavy: "/brand/logo-circle-navy.svg",
  circleLight: "/brand/logo-circle-white-green.svg",
} as const;

/** The circular logo. `tone="paper"` gives the white-and-green version for navy backgrounds. */
export function LogoMark({
  className,
  tone = "navy",
  title = "The Gathering & Co.",
}: {
  className?: string;
  tone?: "green" | "navy" | "paper";
  title?: string;
}) {
  return (
    <img
      src={tone === "paper" ? ASSET.circleLight : ASSET.circleNavy}
      alt={title}
      className={cn("block shrink-0 object-contain", className)}
      draggable={false}
    />
  );
}

/** Horizontal lockup used in the navigation, document headers and exports. */
export function LogoHorizontal({
  variant = "dark",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  return (
    <img
      src={variant === "light" ? ASSET.horizontalLight : ASSET.horizontalNavy}
      alt="The Gathering & Co."
      className={cn("block w-auto object-contain", compact ? "h-11" : "h-14", className)}
      draggable={false}
    />
  );
}

/** The circular logo on a navy disc with a green ring, as on the pack covers. */
export function LogoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative block aspect-square rounded-full bg-navy p-[9%] ring-1 ring-green/70 ring-offset-4 ring-offset-transparent",
        className,
      )}
    >
      <img
        src={ASSET.circleLight}
        alt="The Gathering & Co. — Events, Experiences, Partnerships"
        className="block size-full object-contain"
        draggable={false}
      />
    </span>
  );
}

/**
 * The circular logo as a faint watermark, centred behind a document page the
 * way it sits on the letterhead, NDA and policy documents.
 */
export function DocumentWatermark({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <img
      aria-hidden="true"
      alt=""
      src={tone === "dark" ? "/brand/watermark-circle-on-dark.svg" : "/brand/watermark-circle-on-light.svg"}
      className={cn("pointer-events-none absolute select-none object-contain", className)}
      draggable={false}
    />
  );
}

/** The navy band with a green top edge that runs along the foot of every branded page. */
export function FooterBand({
  label,
  right,
  className,
}: {
  label?: string;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-1 border-t-[3px] border-green bg-navy px-6 py-3 text-[0.62rem] text-paper sm:flex-row sm:items-center sm:justify-between sm:px-9",
        className,
      )}
    >
      <span>
        <em className="not-italic opacity-90">Good things happen when people come together.</em>
        {label && <b className="ml-2 font-display font-semibold text-green">· {label}</b>}
      </span>
      {right && <span className="font-mono text-paper/85">{right}</span>}
    </div>
  );
}

/** Letterhead header: logo left, contact block right, green rule underneath. */
export function LetterheadHeader({ meta }: { meta?: ReactNode }) {
  return (
    <div className="relative flex flex-col gap-4 border-b-2 border-green px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
      <LogoHorizontal compact className="h-12" />
      <div className="text-[0.62rem] leading-[1.55] sm:text-right">
        <p className="font-display font-bold text-navy">The Gathering &amp; Co.</p>
        <p className="text-muted-foreground">Nairobi, Kenya</p>
        <p className="font-display font-semibold text-[#1A8F52]">hello@thegatheringandco.online</p>
        <p className="text-muted-foreground">thegatheringandco.online</p>
        {meta}
      </div>
    </div>
  );
}
