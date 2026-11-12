import { cn } from "@/lib/utils";

/**
 * The Gathering & Co. brand marks.
 *
 * These are vector recreations of the supplied logo assets: the green
 * arc-and-dot icon and the circular script lockup. Colours are taken directly
 * from the supplied brand palette so the marks stay consistent across the
 * platform, printed documents and the favicon.
 */

export function LogoMark({
  className,
  tone = "green",
  title = "The Gathering & Co.",
}: {
  className?: string;
  tone?: "green" | "navy" | "paper";
  title?: string;
}) {
  const stroke =
    tone === "navy" ? "#112236" : tone === "paper" ? "#FAF5F0" : "#33CC7A";
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={title}
      className={cn("block", className)}
    >
      <title>{title}</title>
      <g fill="none" stroke={stroke} strokeLinecap="round">
        <path d="M24 82 A 41 41 0 1 1 95 69" strokeWidth="5" />
        <path d="M34 84 C 44 100, 76 100, 86 84" strokeWidth="3" opacity="0.9" />
      </g>
      <circle cx="99" cy="86" r="5.5" fill={stroke} />
    </svg>
  );
}

/**
 * Horizontal lockup used in the application navigation, document headers and
 * external-facing exports.
 */
export function LogoHorizontal({
  variant = "dark",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  const light = variant === "light";
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <LogoMark className={compact ? "size-9" : "size-11"} tone={light ? "paper" : "green"} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-script tracking-tight",
            compact ? "text-[1.55rem]" : "text-[1.85rem]",
            light ? "text-paper" : "text-deep-navy",
          )}
          style={{ lineHeight: 1.05 }}
        >
          The Gathering <span className="text-green">&amp;</span> Co.
        </span>
        <span
          className={cn(
            "eyebrow mt-1",
            compact ? "text-[0.5rem] tracking-[0.2em]" : "text-[0.55rem] tracking-[0.22em]",
            light ? "text-paper/65" : "text-navy/65",
          )}
        >
          Events · Experiences · Partnerships
        </span>
      </span>
    </span>
  );
}

/**
 * Circular script badge from the supplied logo set. Used for the CMS identity,
 * landing cover and document cover pages.
 */
export function LogoBadge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label="The Gathering & Co. — Events, Experiences, Partnerships"
      className={cn("block", className)}
    >
      <title>The Gathering &amp; Co.</title>
      <defs>
        <path
          id="gathering-badge-arc"
          d="M 34 126 C 46 166, 154 166, 166 126"
        />
      </defs>
      <circle cx="100" cy="100" r="100" fill="#1F3954" />
      <circle
        cx="100"
        cy="100"
        r="89"
        fill="none"
        stroke="#33CC7A"
        strokeWidth="1.4"
        opacity="0.9"
      />
      <text
        x="100"
        y="95"
        textAnchor="middle"
        fill="#FAF5F0"
        fontFamily="Caveat, 'Segoe Script', cursive"
        fontSize="21"
        fontWeight="500"
      >
        The
      </text>
      <text
        x="100"
        y="126"
        textAnchor="middle"
        fill="#FAF5F0"
        fontFamily="Caveat, 'Segoe Script', cursive"
        fontSize="33"
        fontWeight="600"
      >
        Gathering &amp; Co.
      </text>
      <circle cx="171" cy="124" r="3.2" fill="#33CC7A" />
      <text
        fill="#33CC7A"
        fontFamily="Montserrat, sans-serif"
        fontSize="5.4"
        fontWeight="600"
        letterSpacing="1.05"
      >
        <textPath href="#gathering-badge-arc" startOffset="50%" textAnchor="middle">
          EVENTS • EXPERIENCES • PARTNERSHIPS
        </textPath>
      </text>
    </svg>
  );
}

/** Discreet institutional watermark for document covers and print layouts. */
export function DocumentWatermark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none absolute opacity-[0.045]",
        className,
      )}
    >
      <LogoMark className="size-full" tone="navy" />
    </div>
  );
}
