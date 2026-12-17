import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { CalendarDays, CheckCircle2, Copy, Globe, KeyRound, Link2, Loader2, Mail, RefreshCw, Sparkles, XCircle } from "lucide-react";

/** Administration: the connection with GatherOS, the website and other systems, plus the services the Hub uses. */
export function ConnectionsPanel() {
  const status = useQuery(api.tgc.status);
  const directory = useQuery(api.tgc.connectors);
  const feed = useQuery(api.calendar.feed);
  const reveal = useMutation(api.tgc.revealKey);
  const connect = useAction(api.tgc.connect);
  const retry = useMutation(api.tgc.retryFailed);
  const createFeed = useMutation(api.calendar.createFeed);
  const removeFeed = useMutation(api.calendar.removeFeed);
  const [key, setKey] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedBusy, setFeedBusy] = useState(false);
  if (status === undefined) return <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-navy" /></div>;
  if (status === null) return <p className="text-[0.74rem] text-muted-foreground">Only administrators can manage connections.</p>;
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast.success("Copied"));

  return (
    <div className="space-y-10">
      {/* Connector list */}
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <h3 className="eyebrow border-b border-border pb-2 text-navy/60">Systems you can connect</h3>
          <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">
            Any system that uses the Hub key can connect. Paste this Hub's address and key in that system's connection settings, or enter its address below.
          </p>
          <div className="mt-3 grid gap-px border border-border bg-border sm:grid-cols-2">
            {(directory?.systems ?? []).map((c) => (
              <div key={c.name} className="bg-card px-4 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-[0.74rem] font-semibold text-deep-navy">{c.label}</p>
                  {c.connected ? (
                    <span className="flex shrink-0 items-center gap-1 font-display text-[0.56rem] uppercase tracking-[0.08em] text-[#1A8F52]"><CheckCircle2 className="size-3" /> Linked</span>
                  ) : (
                    <span className="shrink-0 font-display text-[0.56rem] uppercase tracking-[0.08em] text-muted-foreground">Not linked</span>
                  )}
                </div>
                <p className="mt-1 text-[0.64rem] leading-5 text-muted-foreground">{c.note}</p>
                <p className="mt-1.5 text-[0.6rem] text-muted-foreground">
                  {c.connected
                    ? `${c.url} · ${c.lastSeenAt ? `last message ${formatDateTime(c.lastSeenAt)}` : "waiting for its first message"}`
                    : "Waiting to be connected"}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[0.6rem] leading-5 text-muted-foreground">
            A system shows as linked only after it answers the Hub with the key. A system that has no connection code yet cannot be linked from here.
          </p>
        </section>

        <section>
          <h3 className="eyebrow border-b border-border pb-2 text-navy/60">Services the Hub uses</h3>
          <ul className="mt-2 divide-y divide-border border border-border bg-card">
            <li className="flex items-start gap-3 px-3 py-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-navy/60" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.72rem] font-semibold text-deep-navy">Email delivery (Resend)</p>
                <p className="mt-0.5 text-[0.62rem] leading-5 text-muted-foreground">Sign-in codes, invitations, signature requests and reminders are sent from {directory?.services.email.from ?? "the organisation address"}.</p>
              </div>
              <span className={cn("shrink-0 font-display text-[0.56rem] uppercase tracking-[0.08em]", directory?.services.email.ready ? "text-[#1A8F52]" : "text-red-700")}>{directory?.services.email.ready ? "Ready" : "Not set up"}</span>
            </li>
            <li className="flex items-start gap-3 px-3 py-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-navy/60" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.72rem] font-semibold text-deep-navy">AI assistant (Google Gemini)</p>
                <p className="mt-0.5 text-[0.62rem] leading-5 text-muted-foreground">Answers questions in the Hub from records the signed-in member may read.</p>
              </div>
              <span className={cn("shrink-0 font-display text-[0.56rem] uppercase tracking-[0.08em]", directory?.services.assistant.ready ? "text-[#1A8F52]" : "text-red-700")}>{directory?.services.assistant.ready ? "Ready" : "Not set up"}</span>
            </li>
            <li className="flex items-start gap-3 px-3 py-3">
              <Globe className="mt-0.5 size-4 shrink-0 text-navy/60" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.72rem] font-semibold text-deep-navy">Website details</p>
                <p className="mt-0.5 text-[0.62rem] leading-5 text-muted-foreground">Team, roles and contact details are read from {directory?.services.websiteSync.url.replace(/^https?:\/\//, "") ?? "the website"} every 15 minutes.</p>
                {directory?.services.websiteSync.lastError && <p className="mt-0.5 text-[0.6rem] text-red-700">Last attempt failed: {directory.services.websiteSync.lastError}</p>}
              </div>
              <span className="shrink-0 font-display text-[0.56rem] uppercase tracking-[0.08em] text-[#1A8F52]">{directory?.services.websiteSync.syncedAt ? "Reading" : "Waiting"}</span>
            </li>
            <li className="flex items-start gap-3 px-3 py-3">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-navy/60" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.72rem] font-semibold text-deep-navy">Calendar subscription (Google Calendar, Outlook, Apple Calendar)</p>
                <p className="mt-0.5 text-[0.62rem] leading-5 text-muted-foreground">A private link for your own Hub dates and deadlines. Paste it into your calendar app as a subscribed calendar. It updates by itself. Keep the link private.</p>
                {feed ? (
                  <div className="mt-2 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate bg-paper px-2 py-1.5 font-mono text-[0.62rem]">{feed.url}</code>
                    <Button variant="outline" size="sm" className="rounded-none" onClick={() => copy(feed.url)}><Copy className="size-3.5" /></Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="mt-2 rounded-none border-navy text-navy"
                    disabled={feedBusy}
                    onClick={() => { setFeedBusy(true); createFeed().then(() => toast.success("Your calendar link is ready.")).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't make the link.")).finally(() => setFeedBusy(false)); }}
                  >
                    {feedBusy ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : <CalendarDays className="mr-1.5 size-3.5" />} Make my calendar link
                  </Button>
                )}
                {feed && (
                  <button
                    type="button"
                    className="mt-1.5 block cursor-pointer text-[0.6rem] text-red-700 underline underline-offset-2"
                    onClick={() => { removeFeed().then(() => toast.success("The calendar link is off. Your calendar app stops updating.")).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't turn the link off.")); }}
                  >
                    Turn off this link
                  </button>
                )}
              </div>
            </li>
          </ul>
        </section>
      </div>

      {/* Address, key and connect form */}
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <section className="space-y-5">
          <div className="border border-border bg-card p-4">
            <p className="eyebrow text-navy/60">This Hub's connection address</p>
            <div className="mt-2 flex items-center gap-2"><code className="flex-1 truncate bg-paper px-2 py-1.5 font-mono text-[0.7rem]">{status.selfUrl}</code><Button variant="outline" size="sm" className="rounded-none" onClick={() => copy(status.selfUrl)}><Copy className="size-3.5" /></Button></div>
            <p className="eyebrow mt-4 text-navy/60">Connection key</p>
            {key ? (
              <div className="mt-2 flex items-center gap-2"><code className="flex-1 truncate bg-paper px-2 py-1.5 font-mono text-[0.66rem]">{key}</code><Button variant="outline" size="sm" className="rounded-none" onClick={() => copy(key)}><Copy className="size-3.5" /></Button></div>
            ) : (
              <Button variant="outline" className="mt-2 rounded-none border-navy text-navy" onClick={() => reveal({ create: true }).then((k) => setKey(k))}><KeyRound className="mr-1.5 size-3.5" /> {status.hasKey ? "Show the key" : "Create the key"}</Button>
            )}
            <p className="mt-3 text-[0.66rem] leading-5 text-muted-foreground">To connect GatherOS or another system: open its connection settings, paste this Hub's address and the key, and choose Connect. Treat the key like a password.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <a href="https://os.thegatheringandco.online/admin?tab=connections" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-navy px-2.5 py-1.5 font-display text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-navy transition-colors hover:bg-navy hover:text-paper">
                <Link2 className="size-3" /> Open GatherOS connections
              </a>
              {!status.peers.some((p) => p.name === "os" && p.lastSeenAt) && (
                <span className="text-[0.62rem] text-amber-700 dark:text-amber-300">GatherOS has not answered yet. Paste this Hub's address and key in GatherOS connections.</span>
              )}
            </div>
          </div>
          <div className="border border-border bg-card p-4">
            <p className="eyebrow text-navy/60">Connect to another system from here</p>
            <p className="mt-2 text-[0.64rem] leading-5 text-muted-foreground">Enter the connection address of a system that uses the same connection code. The Hub introduces itself and learns that system's name.</p>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Its connection address, e.g. https://name-123.convex.site" className="mt-2 h-9 rounded-none text-[0.72rem]" />
            {!status.hasKey && <Input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Connection key (if it was created in the other system)" className="mt-2 h-9 rounded-none text-[0.72rem]" />}
            <Button disabled={busy || !url} className="mt-2 rounded-none bg-navy text-paper" onClick={() => { setBusy(true); connect({ url, key: paste || undefined }).then((r) => toast.success(`Connected: ${r.connected.join(", ")}`)).catch((e) => toast.error(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Couldn't connect")).finally(() => setBusy(false)); }}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="mr-1.5 size-3.5" />} Connect
            </Button>
          </div>
        </section>
        <section>
          <h3 className="eyebrow border-b border-border pb-2 text-navy/60">Connected systems</h3>
          <ul className="mt-2 space-y-2">
            {status.peers.length === 0 ? <li className="text-[0.72rem] text-muted-foreground">Nothing connected yet.</li> : status.peers.map((p) => (
              <li key={p.name} className="flex items-center gap-3 border border-border bg-card px-3 py-2">
                <CheckCircle2 className="size-4 text-[#1A8F52]" />
                <div className="min-w-0 flex-1"><p className="text-[0.76rem] font-semibold text-deep-navy">{p.label}</p><p className="truncate text-[0.62rem] text-muted-foreground">{p.url} · {p.lastSeenAt ? `last message ${formatDateTime(p.lastSeenAt)}` : "waiting for its first message"}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between border-b border-border pb-2">
            <h3 className="eyebrow text-navy/60">Messages · {status.waiting} waiting · {status.failed} failed</h3>
            {status.failed > 0 && <Button variant="outline" size="sm" className="h-7 rounded-none text-[0.64rem]" onClick={() => retry().then((n) => toast.success(`Retrying ${n}`))}><RefreshCw className="mr-1 size-3" /> Retry failed</Button>}
          </div>
          <ul className="mt-2 max-h-96 divide-y divide-border overflow-y-auto text-[0.68rem]">
            {[...status.outbox.map((m) => ({ ...m, dir: "out" as const, at: m.createdAt, peer: m.to })), ...status.inbox.map((m) => ({ id: m.id, type: m.type, status: m.status, lastError: m.error, dir: "in" as const, at: m.receivedAt, peer: m.from, attempts: 0 }))].sort((a, b) => b.at - a.at).slice(0, 60).map((m) => (
              <li key={`${m.dir}-${m.id}`} className="flex items-start gap-2 py-1.5">
                {m.status === "failed" ? <XCircle className="mt-0.5 size-3.5 text-red-700" /> : m.status === "pending" ? <Loader2 className="mt-0.5 size-3.5 animate-spin text-amber-600" /> : <CheckCircle2 className="mt-0.5 size-3.5 text-[#1A8F52]" />}
                <span className="min-w-0 flex-1"><span className="font-semibold text-deep-navy">{m.dir === "out" ? `→ ${m.peer}` : `← ${m.peer}`}</span> {m.type}<span className={cn("block text-[0.6rem]", m.lastError ? "text-red-700" : "text-muted-foreground")}>{formatDateTime(m.at)}{m.lastError ? ` · ${m.lastError}` : ""}</span></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
