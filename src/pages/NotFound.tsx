import { Link } from "react-router";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { LogoHorizontal } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-border">
        <div className="mx-auto flex h-[76px] max-w-[1200px] items-center px-5 sm:px-8">
          <Link to="/" aria-label="The Gathering & Co.">
            <LogoHorizontal compact />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="max-w-lg text-center">
          <div className="mx-auto flex size-14 items-center justify-center border border-border bg-card">
            <FileQuestion className="size-5 text-navy/50" />
          </div>
          <p className="eyebrow mt-6 text-navy/55">404 · Record not found</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-deep-navy">
            This page is not in the register
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The address may be incorrect, or the page may have moved. Institutional
            documents are reached through the library, not by guessing a reference.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 bg-deep-navy px-5 py-2.5 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            >
              Institutional dashboard
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 border border-border bg-card px-5 py-2.5 font-display text-[0.72rem] font-medium text-navy hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" /> Public site
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
