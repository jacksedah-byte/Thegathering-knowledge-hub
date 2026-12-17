import { Link } from "react-router";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/institutional";
import { DocumentWatermark, FooterBand, LetterheadHeader } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Copy, Download, FileText } from "lucide-react";

const LOGOS = [
  { name: "Horizontal · navy", use: "Default, on light backgrounds", file: "logo-horizontal-navy", dark: false },
  { name: "Horizontal · white and green", use: "On navy or dark photographs", file: "logo-horizontal-white-green", dark: true },
  { name: "Circular · navy", use: "Square spaces, stamps and watermarks", file: "logo-circle-navy", dark: false },
  { name: "Circular · white and green", use: "Profile pictures and dark backgrounds", file: "logo-circle-white-green", dark: true },
];

const COLOURS = [
  ["Navy", "#1F3954", "Our main colour: headings, panels, backgrounds"],
  ["Green", "#33CC7A", "Our accent: highlights, icons, lines"],
  ["Deep navy", "#172C42", "Darker panels and covers"],
  ["Dark green", "#1A8F52", "Green text on light backgrounds"],
  ["Paper", "#FAF6F0", "Warm page background"],
  ["Sand", "#EFE7DC", "Soft panels and dividers"],
  ["Ink", "#1B1411", "Body text"],
  ["White", "#FFFFFF", "Cards, and text on navy"],
] as const;

const TYPE = [
  ["Headings", "Montserrat Bold 700", "font-bold text-xl text-navy", "Bringing people together"],
  ["Labels", "Montserrat ExtraBold 800, capitals", "font-extrabold text-[0.7rem] uppercase tracking-[0.14em] text-[#1A8F52]", "Event strategy"],
  ["Body", "Montserrat Regular 400", "text-sm text-ink", "Clear, warm and easy to read."],
  ["Emphasis", "Montserrat SemiBold 600", "font-semibold text-sm text-ink", "Used sparingly, for key facts."],
] as const;

/** The brand centre: logos, colours, typeface, the letterhead and the rules for using them. */
export default function BrandPage() {
  const pack = useQuery(api.onboarding.pack);
  const docFor = (ref: string) => pack?.folders.flatMap((f) => f.items).find((i) => i.ref === ref);
  const brandDoc = docFor("TGC-PACK-019");
  const letterhead = docFor("TGC-PACK-009");

  return (
    <AppShell>
      <PageHeader
        eyebrow="Communications, media & brand"
        title="Brand centre"
        description="The official logo files, colours, typeface and letterhead, with the rules for using them. Use these files only; never redraw, recolour or retype the logo."
        actions={
          brandDoc ? (
            <Button asChild className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy">
              <Link to={`/documents/${brandDoc._id}`}><FileText className="mr-2 size-4" /> Brand Essentials</Link>
            </Button>
          ) : undefined
        }
      />

      <section className="mt-9">
        <p className="eyebrow font-bold text-[#1A8F52]">Our logo</p>
        <h2 className="mt-1 font-display text-xl font-bold text-navy">Two shapes, two colourways</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {LOGOS.map((logo, i) => (
            <motion.div key={logo.file} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="border border-border bg-card">
              <div className={`flex h-44 items-center justify-center ${logo.dark ? "bg-navy" : "bg-white"}`}>
                <img src={`/brand/${logo.file}.svg`} alt={`The Gathering & Co. ${logo.name} logo`} className={logo.file.includes("circle") ? "h-32" : "h-20"} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="font-display text-[0.8rem] font-bold text-navy">{logo.name}</p>
                  <p className="text-[0.68rem] text-muted-foreground">{logo.use}</p>
                </div>
                <div className="flex gap-1.5">
                  {["svg", "png"].map((ext) => (
                    <Button key={ext} asChild size="sm" variant="outline" className="h-8 cursor-pointer rounded-none px-2.5 text-[0.66rem] uppercase">
                      <a href={`/brand/${logo.file}.${ext}`} download><Download className="mr-1 size-3" /> {ext}</a>
                    </Button>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="border border-border bg-card p-5">
            <p className="font-display text-sm font-bold text-navy">Do</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.76rem] text-ink marker:text-[#1A8F52]">
              <li>Use the files on this page, unchanged.</li>
              <li>Leave clear space around the logo on every side.</li>
              <li>Place it on plain backgrounds or calm areas of a photograph.</li>
              <li>Keep it large enough that the script is easy to read.</li>
            </ul>
          </div>
          <div className="border border-border bg-card p-5">
            <p className="font-display text-sm font-bold text-navy">Don't</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.76rem] text-ink marker:text-destructive">
              <li>Stretch, squash, rotate or crop the logo.</li>
              <li>Recolour it, or add shadows, outlines or effects.</li>
              <li>Redraw or retype the name in another font.</li>
              <li>Put it on busy or low-contrast backgrounds.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <p className="eyebrow font-bold text-[#1A8F52]">Our colours</p>
        <h2 className="mt-1 font-display text-xl font-bold text-navy">Navy leads, green accents</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLOURS.map(([name, hex, use]) => (
            <button
              key={hex}
              type="button"
              onClick={() => { void navigator.clipboard?.writeText(hex).then(() => toast.success(`${name} ${hex} copied`)).catch(() => undefined); }}
              className="group cursor-pointer border border-border bg-card text-left transition-colors hover:border-navy"
            >
              <span className="block h-16 border-b border-border" style={{ background: hex }} />
              <span className="block px-3 py-2.5">
                <span className="flex items-center justify-between font-display text-[0.76rem] font-bold text-navy">{name}<Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-60" /></span>
                <span className="block font-mono text-[0.68rem] font-semibold text-[#1A8F52]">{hex}</span>
                <span className="mt-0.5 block text-[0.64rem] leading-4 text-muted-foreground">{use}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="eyebrow font-bold text-[#1A8F52]">Our typeface</p>
          <h2 className="mt-1 font-display text-xl font-bold text-navy">Montserrat, for everything</h2>
          <p className="mt-3 font-display text-5xl font-bold text-navy">Aa Bb Cc <span className="text-[#1A8F52]">123</span></p>
          <dl className="mt-5 divide-y divide-border border-y border-border">
            {TYPE.map(([label, spec, cls, sample]) => (
              <div key={label} className="grid grid-cols-[9rem_1fr] items-baseline gap-4 py-3">
                <dt className="text-[0.68rem] text-muted-foreground">{label} · {spec}</dt>
                <dd className={`font-display ${cls}`}>{sample}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[0.72rem] text-muted-foreground">Montserrat is free under the SIL Open Font License. Where it is not available, use Arial.</p>
          <Button asChild variant="outline" className="mt-4 cursor-pointer rounded-none">
            <a href="/library/montserrat-fonts.zip" download><Download className="mr-2 size-4" /> Download Montserrat</a>
          </Button>
        </div>
        <div className="relative overflow-hidden border-t-[3px] border-green bg-navy p-7 text-paper">
          <DocumentWatermark tone="dark" className="-right-20 -bottom-24 w-[340px] opacity-80" />
          <p className="eyebrow text-green">Our line</p>
          <p className="mt-3 font-display text-2xl leading-snug font-bold">Good things happen when <span className="text-green">people come together.</span></p>
          <p className="mt-4 text-[0.78rem] leading-6 text-paper/80">Write our name as <b className="text-paper">The Gathering &amp; Co.</b>, with the ampersand and the full stop. Warm, clear, confident and purposeful. Real figures only.</p>
          <p className="mt-4 text-[0.78rem] leading-6 text-paper/80">The Gathering Summit is our own property. FuckUp Nights Nairobi and TEDx events are licensed formats: follow the licensor's rules and never alter their marks.</p>
        </div>
      </section>

      <section className="mt-12">
        <p className="eyebrow font-bold text-[#1A8F52]">Documents</p>
        <h2 className="mt-1 font-display text-xl font-bold text-navy">The letterhead</h2>
        <p className="mt-2 max-w-2xl text-[0.78rem] text-muted-foreground">Every document uses the same frame: the horizontal logo and contact block, a green rule, the circular logo as a faint centred watermark, and a navy footer band with the line, the document label and the page number.</p>
        <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="doc-surface relative overflow-hidden border border-border bg-white">
            <DocumentWatermark className="left-1/2 top-24 w-[60%] -translate-x-1/2 opacity-60" />
            <LetterheadHeader />
            <div className="relative space-y-3 px-9 py-10 text-[0.78rem] text-ink">
              <p className="text-[#1A8F52] font-semibold">[Date]</p>
              <p>Dear <span className="font-semibold text-[#1A8F52]">[Name]</span>,</p>
              <p className="font-display text-base font-bold text-navy">[Subject of the letter]</p>
              <p className="leading-6 text-muted-foreground">Start typing your letter here. Keep body text at 9 point, use the heading styles for headings, and replace anything in green brackets before sending.</p>
            </div>
            <FooterBand label="Letterhead" right="Page 1 of 1" />
          </div>
          <div className="space-y-3">
            {letterhead && letterhead.files.map((f) => (
              <Button key={f.url} asChild className="w-full cursor-pointer justify-start rounded-none bg-navy text-paper hover:bg-deep-navy">
                <a href={f.url} download><Download className="mr-2 size-4" /> Letterhead ({f.format}, Montserrat embedded)</a>
              </Button>
            ))}
            <Button asChild variant="outline" className="w-full cursor-pointer justify-start rounded-none">
              <Link to="/templates"><FileText className="mr-2 size-4" /> Template library</Link>
            </Button>
            <Button asChild variant="outline" className="w-full cursor-pointer justify-start rounded-none">
              <Link to="/onboarding"><FileText className="mr-2 size-4" /> Information pack</Link>
            </Button>
            <p className="pt-2 text-[0.7rem] leading-5 text-muted-foreground">Any record in the Hub can also be printed or saved as a PDF on this letterhead from its page.</p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
