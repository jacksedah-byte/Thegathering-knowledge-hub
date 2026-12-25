/** Pages for people outside the team: shared links, the partner portal, and offline event-day mode. */
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { LiveDocMarkdown } from "@/components/live-doc";
import { LogoHorizontal } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app-shell";
import { RequestDownloadButton, useDownloadAccess } from "@/components/download-access";
import { Download, FileText, Phone, ShieldAlert, Wifi, WifiOff } from "lucide-react";

type SharedDoc = {
  title: string; ref: string; version: string; status: string; owner: string; department: string; description: string; content: string;
  files: { label: string; url: string; format: string }[]; lastModifiedAt: number;
};

/** Files and printing: allowed outright, or (in the portal) gated by the person's download access. */
type FileAccess = { mode: "allowed" } | { mode: "hidden" } | { mode: "account"; documentId: Id<"documents"> };

function useFileAccess(access: FileAccess) {
  const gate = useDownloadAccess(access.mode === "account" ? access.documentId : undefined);
  if (access.mode === "allowed") return { allowed: true, pending: false };
  if (access.mode === "hidden") return { allowed: false, pending: false };
  return { allowed: gate.allowed, pending: gate.pending };
}

function ReadOnlyDocument({ doc, currentFileUrl, banner, access }: { doc: SharedDoc; currentFileUrl: string | null; banner: string; access: FileAccess }) {
  const files = useFileAccess(access);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.printLocked = files.allowed ? "0" : "1";
    return () => { delete root.dataset.printLocked; };
  }, [files.allowed]);
  return (
    <article className="doc-surface mx-auto max-w-3xl bg-white shadow-sm print:shadow-none">
      <header className="flex items-center justify-between gap-4 border-b-[3px] border-green px-8 py-6">
        <LogoHorizontal className="h-12 w-auto" />
        <div className="text-right text-[0.64rem] leading-5 text-navy">
          <b>The Gathering &amp; Co.</b><br />Nairobi, Kenya<br />thegatheringandco.online
        </div>
      </header>
      <div className="px-8 py-6">
        <p className="eyebrow text-green-dark">{doc.ref} · v{doc.version}</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-deep-navy">{doc.title}</h1>
        <p className="mt-2 text-[0.78rem] text-muted-foreground">{doc.description}</p>
        <p className="no-print mt-3 border-l-[3px] border-green bg-paper px-3 py-2 text-[0.7rem] text-navy">{banner}</p>
        {!files.allowed && access.mode === "account" && (
          <div className="no-print mt-4"><RequestDownloadButton documentId={access.documentId} title={doc.ref} pending={files.pending} /></div>
        )}
        {files.allowed && (currentFileUrl || doc.files.length > 0) && (
          <div className="no-print mt-4 flex flex-wrap gap-2">
            {currentFileUrl && <Button asChild size="sm" className="rounded-none bg-navy text-paper"><a href={currentFileUrl} download><Download className="mr-1.5 size-3.5" /> Word (current)</a></Button>}
            {doc.files.map((f) => <Button key={f.url} asChild size="sm" variant="outline" className="rounded-none"><a href={f.url} download><FileText className="mr-1.5 size-3.5" /> {f.format}</a></Button>)}
          </div>
        )}
        <LiveDocMarkdown content={doc.content} docRef={doc.ref} className="document-prose mt-6" />
      </div>
      <footer className="flex justify-between bg-navy px-8 py-3 text-[0.62rem] text-paper">
        <span>Good things happen when <span className="text-green">people come together.</span></span>
        <span>{doc.ref}</span>
      </footer>
    </article>
  );
}

/** /s/:token — a document shared through an expiring link. */
export function SharedLinkPage() {
  const { token = "" } = useParams();
  const data = useQuery(api.sharing.openLink, { token });
  const record = useMutation(api.sharing.recordOpen);
  const logged = useRef(false);
  useEffect(() => {
    if (data?.state === "ok" && !logged.current) {
      logged.current = true;
      void record({ token, userAgent: navigator.userAgent }).catch(() => undefined);
    }
  }, [data, record, token]);
  return (
    <main className="min-h-screen bg-sand/50 px-4 py-10">
      {data === undefined ? (
        <p className="text-center text-sm text-muted-foreground">Opening the document…</p>
      ) : data.state !== "ok" ? (
        <div className="doc-surface mx-auto max-w-md border-t-[3px] border-green bg-white p-8 text-center">
          <LogoHorizontal className="mx-auto h-12 w-auto" />
          <h1 className="mt-6 font-display text-lg font-bold text-deep-navy">
            {data.state === "expired" ? "This link has expired" : data.state === "revoked" ? "This link has been switched off" : "This link isn't valid"}
          </h1>
          <p className="mt-2 text-[0.78rem] text-muted-foreground">Ask the person who shared it with you for a new link, or write to hello@thegatheringandco.online.</p>
        </div>
      ) : (
        <ReadOnlyDocument doc={data.doc} currentFileUrl={data.currentFileUrl} access={data.allowDownload ? { mode: "allowed" } : { mode: "hidden" }} banner={`Shared with you by The Gathering & Co. This link expires on ${new Date(data.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Please don't forward it.`} />
      )}
    </main>
  );
}

/** /portal — partners and sponsors see only what has been shared with them. */
export function PortalPage() {
  const { id } = useParams();
  const list = useQuery(api.sharing.portalDocuments);
  const doc = useQuery(api.sharing.portalDocument, id ? { documentId: id as Id<"documents"> } : "skip");
  return (
    <AppShell>
      <div className="mt-6">
        <p className="eyebrow text-green-dark">Partner portal</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-deep-navy">{id ? doc?.title ?? "Document" : "Documents shared with you"}</h1>
        {!id && <p className="mt-2 max-w-2xl text-[0.8rem] text-muted-foreground">The Gathering & Co. shares agreements, reports and briefings with partners and sponsors here. You'll only see what has been shared with your account.</p>}
      </div>
      {id ? (
        doc === undefined ? <p className="mt-6 text-sm text-muted-foreground">Loading…</p> : !doc ? <p className="mt-6 text-sm">This document isn't shared with you.</p> : (
          <div className="mt-6">
            <Link to="/portal" className="text-[0.72rem] font-semibold text-navy underline">← All shared documents</Link>
            <div className="mt-4"><ReadOnlyDocument doc={doc} currentFileUrl={doc.currentFileUrl} access={{ mode: "account", documentId: id as Id<"documents"> }} banner="Shared with you through The Gathering & Co. partner portal." /></div>
          </div>
        )
      ) : list === undefined ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
      ) : !list?.length ? (
        <div className="mt-6 border border-dashed border-border bg-card px-6 py-8 text-center text-[0.8rem] text-muted-foreground">Nothing has been shared with you yet. Your contact at The Gathering & Co. will let you know when documents are ready.</div>
      ) : (
        <ul className="mt-6 divide-y divide-border border border-border bg-card">
          {list.map((d) => (
            <li key={d.id}>
              <Link to={`/portal/${d.id}`} className="group flex items-center gap-4 px-5 py-4 hover:bg-paper">
                <FileText className="size-5 text-navy" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[0.86rem] font-bold text-deep-navy group-hover:underline">{d.title}</span>
                  <span className="block truncate text-[0.7rem] text-muted-foreground">{d.ref} · v{d.version} · {d.description}</span>
                </span>
                <span className="border border-navy px-2.5 py-1 font-display text-[0.6rem] font-semibold text-navy group-hover:bg-navy group-hover:text-paper">Open</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}

const CACHE_KEY = "tgc-event-day-v1";
type EventDayCache = { content: string; title: string; savedAt: number };

/** /event-day — the briefing pack, contacts and emergency steps, saved on the phone for offline use. */
export function EventDayPage() {
  const id = useQuery(api.personal.idByRef, { ref: "TGC-EVT-007" });
  const data = useQuery(api.documents.get, id ? { documentId: id } : "skip");
  const [cached] = useState<EventDayCache | null>(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? (JSON.parse(raw) as EventDayCache) : null;
    } catch {
      return null;
    }
  });
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  const live = data && "doc" in data && data.doc ? { content: data.doc.content, title: data.doc.title } : null;
  useEffect(() => {
    if (!live) return;
    const next = { ...live, savedAt: Date.now() };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  }, [live?.content]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = live ?? cached;
  return (
    <main className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b-[3px] border-green bg-navy px-4 py-3 text-paper">
        <span className="font-display text-sm font-bold">Event-day mode</span>
        <span className="inline-flex items-center gap-1.5 text-[0.66rem]">{online ? <Wifi className="size-3.5 text-green" /> : <WifiOff className="size-3.5 text-amber-300" />}{online ? "Online" : "Offline: saved copy"}</span>
      </header>
      <section className="space-y-3 px-4 py-4">
        <div className="border-l-[3px] border-destructive bg-white px-4 py-3">
          <p className="flex items-center gap-2 font-display text-[0.8rem] font-bold text-destructive"><ShieldAlert className="size-4" /> In an emergency</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[0.78rem] text-ink">
            <li>Make the area safe; don't put yourself at risk.</li>
            <li>Call <a href="tel:999" className="font-bold underline">999</a> or <a href="tel:112" className="font-bold underline">112</a> for police, fire or ambulance.</li>
            <li>Tell the event lead and first aid straight away.</li>
            <li>Fire alarm: guide people to the nearest exit and the assembly point. Don't use lifts.</li>
            <li>Someone tells you they're being harmed: listen, don't promise secrecy, tell the safeguarding lead now.</li>
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild size="sm" className="rounded-none bg-destructive text-white"><a href="tel:999"><Phone className="mr-1.5 size-3.5" /> Call 999</a></Button>
            <Button asChild size="sm" variant="outline" className="rounded-none"><a href="tel:112"><Phone className="mr-1.5 size-3.5" /> Call 112</a></Button>
          </div>
        </div>
        {shown ? (
          <article className="doc-surface bg-white px-4 py-4">
            <p className="eyebrow text-green-dark">Event Personnel Briefing Pack</p>
            <p className="text-[0.62rem] text-muted-foreground">{live ? "Live copy, saved to this phone for offline use." : `Saved copy from ${cached ? new Date(cached.savedAt).toLocaleString("en-GB") : ""}.`}</p>
            <LiveDocMarkdown content={shown.content} docRef="TGC-EVT-007" className="document-prose mt-3 text-[0.82rem]" />
          </article>
        ) : (
          <p className="bg-white px-4 py-6 text-center text-[0.78rem] text-muted-foreground">{online ? "Loading the briefing pack… (sign in if this takes long)" : "No saved copy yet. Open this page once while online and signed in to save it."}</p>
        )}
      </section>
    </main>
  );
}
