import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { holidayLogo } from "@/lib/holiday";

/**
 * The Gathering & Co. brand marks.
 *
 * These are the official logo files (the same artwork used on the website,
 * the letterhead, the information pack and the decks), served from
 * /public/brand. Navy versions sit on light backgrounds; the white-and-green
 * versions sit on navy.
 */

/** Worked out each time a logo is drawn, so the holiday version ends on time even in a tab left open. */
const ASSET = {
  get horizontalNavy() { return holidayLogo("/brand/logo-horizontal-navy.svg"); },
  get horizontalLight() { return holidayLogo("/brand/logo-horizontal-white-green.svg"); },
  get circleNavy() { return holidayLogo("/brand/logo-circle-navy.svg"); },
  get circleLight() { return holidayLogo("/brand/logo-circle-white-green.svg"); },
};

/**
 * The circular logo. `tone="paper"` forces the white-and-green version for navy
 * backgrounds. The default follows the theme: navy on light, white on dark.
 */
export function LogoMark({
  className,
  tone = "navy",
  title = "The Gathering & Co.",
}: {
  className?: string;
  tone?: "green" | "navy" | "paper";
  title?: string;
}) {
  if (tone !== "navy") {
    return (
      <img
        src={ASSET.circleLight}
        alt={title}
        className={cn("block shrink-0 object-contain", className)}
        draggable={false}
      />
    );
  }
  return (
    <span className="block shrink-0">
      <img
        src={ASSET.circleNavy}
        alt={title}
        className={cn("theme-logo-light block object-contain dark:hidden", className)}
        draggable={false}
      />
      <img
        src={ASSET.circleLight}
        alt=""
        aria-hidden="true"
        className={cn("theme-logo-dark hidden object-contain dark:block", className)}
        draggable={false}
      />
    </span>
  );
}

/** Horizontal lockup used in the navigation, document headers and exports. */
export function LogoHorizontal({
  variant = "dark",
  compact = false,
  adaptive = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  /** Show the white-and-green logo on dark themes and the navy logo on light ones. */
  adaptive?: boolean;
  className?: string;
}) {
  const size = compact ? "h-11" : "h-14";
  // The navy logo is default and follows the theme, so it never disappears on
  // a dark page. `variant="light"` always gives the white-and-green artwork.
  if (variant === "light" && !adaptive) {
    return (
      <img
        src={ASSET.horizontalLight}
        alt="The Gathering & Co."
        className={cn("block w-auto object-contain", size, className)}
        draggable={false}
      />
    );
  }
  return (
    <span className="block">
      <img
        src={ASSET.horizontalNavy}
        alt="The Gathering & Co."
        className={cn("theme-logo-light block w-auto object-contain dark:hidden", size, className)}
        draggable={false}
      />
      <img
        src={ASSET.horizontalLight}
        alt=""
        aria-hidden="true"
        className={cn("theme-logo-dark hidden w-auto object-contain dark:block", size, className)}
        draggable={false}
      />
    </span>
  );
}

/** The circular logo on a navy disc with a green ring, as on the pack covers. */
export function LogoBadge({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="The Gathering & Co. — Events, Experiences, Partnerships"
      className={cn(
        "relative block aspect-square rounded-full bg-navy ring-1 ring-green/70 ring-offset-4 ring-offset-transparent",
        className,
      )}
      style={{
        backgroundImage: `url(${ASSET.circleLight})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "82% 82%",
      }}
    />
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
    <div className="doc-surface relative flex flex-col gap-4 border-b-2 border-green px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
      <LogoHorizontal compact className="h-12" />
      <div className="text-[0.62rem] leading-[1.55] sm:text-right">
        <p className="font-display font-bold text-navy">The Gathering &amp; Co.</p>
        <p className="text-muted-foreground">Nairobi, Kenya</p>
        <p className="font-display font-semibold text-green-dark">hello@thegatheringandco.online</p>
        <p className="text-muted-foreground">thegatheringandco.online</p>
        {meta}
      </div>
    </div>
  );
}
