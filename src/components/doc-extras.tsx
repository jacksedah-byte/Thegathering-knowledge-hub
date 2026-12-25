/** Document page extras: contents panel, favourites, fill-in templates and sharing outside the team. */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { outline } from "@/lib/doc-markdown";
import { useAuth } from "@/hooks/use-auth";
import { Copy, FilePen, Link2, ListTree, Share2, Star, Trash2 } from "lucide-react";

export function ContentsPanel({ content }: { content: string }) {
  const items = useMemo(() => outline(content), [content]);
  if (items.length < 3) return null;
  return (
    <nav aria-label="Contents" className="sticky top-24 max-h-[60vh] overflow-y-auto border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <ListTree className="size-3.5 text-navy/60" />
        <h3 className="eyebrow text-navy/60">Contents</h3>
      </div>
      <ol className="mt-3 space-y-1.5">
        {items.map((h) => (
          <li key={h.id + h.text} className={h.level === 3 ? "pl-3" : ""}>
            <a href={`#${h.id}`} className={`block text-[0.68rem] leading-5 hover:text-navy hover:underline ${h.level === 2 ? "font-semibold text-navy/85" : "text-muted-foreground"}`}>
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function FavouriteButton({ documentId }: { documentId: Id<"documents"> }) {
  const fav = useQuery(api.personal.isFavourite, { documentId });
  const toggle = useMutation(api.personal.toggleFavourite);
  return (
    <button
      type="button"
      aria-pressed={Boolean(fav)}
      aria-label={fav ? "Remove from favourites" : "Add to favourites"}
      title={fav ? "Remove from favourites" : "Add to favourites"}
      onClick={() => void toggle({ documentId }).then((on) => toast.success(on ? "Added to favourites." : "Removed from favourites."))}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-navy hover:bg-sand"
    >
      <Star className={`size-5 ${fav ? "fill-green text-green-dark" : ""}`} />
    </button>
  );
}

type FillDoc = { _id: Id<"documents">; title: string; ref: string; category: string; classification: string; content: string; description: string };
const PLACEHOLDER = /\[([^\]\n]{1,80})\]/g;
const SKIP = new Set([" ", "x", "X", "Y/N", "0", "00:00"]);

/** Turn a template or agreement into a finished document by filling in each [placeholder]. */
export function FillTemplateButton({ doc }: { doc: FillDoc }) {
  const fields = useMemo(() => {
    const seen = new Map<string, number>();
    for (const m of doc.content.matchAll(PLACEHOLDER)) {
      const k = m[1].trim();
      if (!k || SKIP.has(k) || /^\d+$/.test(k) || k.length < 2) continue;
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    return [...seen.entries()].map(([key, count]) => ({ key, count }));
  }, [doc.content]);
  const [open, setOpen] = useState(false);
  if (fields.length < 3) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} className="rounded-none border-navy font-display text-[0.72rem] font-semibold text-navy hover:bg-navy hover:text-paper">
        <FilePen className="mr-2 size-3.5" /> Fill in
      </Button>
      {open && <FillDialog doc={doc} fields={fields} onClose={() => setOpen(false)} />}
    </>
  );
}

function FillDialog({ doc, fields, onClose }: { doc: FillDoc; fields: { key: string; count: number }[]; onClose: () => void }) {
  const create = useMutation(api.documents.create);
  const navigate = useNavigate();
  const [values, setValues] = useState<Record<string, string>>({});
  const [title, setTitle] = useState(`${doc.title}: `);
  const [busy, setBusy] = useState(false);
  const filled = fields.filter((f) => values[f.key]?.trim()).length;
  const build = () => doc.content.replace(PLACEHOLDER, (all, k: string) => (values[k.trim()]?.trim() ? values[k.trim()].trim() : all));
  /** What was typed here, carried into the signature dialog so nobody types it twice. */
  const prefill = fields
    .filter((f) => values[f.key]?.trim())
    .map((f) => ({ label: f.key, value: values[f.key].trim() }));
  const go = async (sign: boolean) => {
    setBusy(true);
    try {
      const created = await create({
        title: title.trim() || `${doc.title} (completed)`,
        category: doc.category,
        description: sign
          ? `From ${doc.ref} (${doc.title}), to send for signature. The blanks are filled in the signature dialog.`
          : `Completed from ${doc.ref} (${doc.title}).`,
        // Sending for signature keeps the blanks: each signer's details must come from the dialog,
        // never from a person written into an earlier copy.
        content: sign ? doc.content : build(),
        classification: (doc.classification === "internal" ? "confidential" : doc.classification) as "internal" | "confidential" | "restricted",
        requiresAck: false,
        tags: [sign ? "for signature" : "completed", doc.ref],
      });
      const docId = created.documentId;
      toast.success(sign ? "Draft created. Add who is signing." : "Document created as a draft.");
      onClose();
      navigate(`/documents/${docId}${sign ? "?sign=1" : ""}`, sign ? { state: { signaturePrefill: prefill } } : undefined);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the document.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Fill in · {doc.ref}</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">{doc.title}</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">
            Complete the blanks below. A new draft is created with your answers (the original stays as it is). Anything you leave empty stays as a [placeholder] to finish later. To send it for signature instead, the new draft keeps its blanks, so each signer's name and details come from the signature dialog.
          </DialogDescription>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5">
          <div className="space-y-1">
            <Label htmlFor="fill-title" className="eyebrow text-navy/60">Title of the new document</Label>
            <Input id="fill-title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-none" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f, i) => (
              <div key={f.key} className="space-y-1">
                <Label htmlFor={`fill-${i}`} className="text-[0.68rem] font-semibold text-navy">
                  {f.key} {f.count > 1 && <span className="font-normal text-muted-foreground">(used {f.count}×)</span>}
                </Label>
                <Input id={`fill-${i}`} value={values[f.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="rounded-none" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row sm:items-center">
          <span className="text-[0.68rem] text-muted-foreground">{filled} of {fields.length} filled</span>
          <span className="sm:ml-auto" />
          <Button variant="outline" className="cursor-pointer rounded-none" onClick={onClose}>Cancel</Button>
          <Button variant="outline" disabled={busy} className="cursor-pointer rounded-none border-navy text-navy" onClick={() => void go(false)}>Create draft</Button>
          <Button disabled={busy} className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={() => void go(true)}>Create and send for signature</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type ShareDoc = { _id: Id<"documents">; classification: string };

export function SharingPanel({ doc }: { doc: ShareDoc }) {
  const { user } = useAuth();
  const history = useQuery(api.sharing.history, { documentId: doc._id });
  const partners = useQuery(api.sharing.partnerAccounts);
  const createLink = useMutation(api.sharing.createLink);
  const revoke = useMutation(api.sharing.revokeLink);
  const setLinkDownload = useMutation(api.sharing.setLinkDownload);
  const [allowDownload, setAllowDownload] = useState(false);
  const grant = useMutation(api.sharing.grantPortal);
  const ungrant = useMutation(api.sharing.revokePortal);
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(14);
  const [label, setLabel] = useState("");
  const [email, setEmail] = useState("");
  const [partner, setPartner] = useState("");
  if (!history) return null;
  const active = history.links.filter((l) => l.active).length;
  const canPortal = ["admin", "ceo", "partnerships"].includes(user?.role ?? "");
  const isSuperAdmin = user?.role === "admin";
  const copy = (t: string) => {
    const url = `${window.location.origin}/s/${t}`;
    void navigator.clipboard.writeText(url).then(() => toast.success("Link copied."), () => toast.message(url));
  };
  return (
    <section className="border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Share2 className="size-3.5 text-navy/60" />
        <h3 className="eyebrow text-navy/60">Sharing outside the team</h3>
      </div>
      <p className="mt-2 text-[0.68rem] leading-5 text-muted-foreground">
        {active} active link{active === 1 ? "" : "s"} · {history.partners.length} partner{history.partners.length === 1 ? "" : "s"} in the portal · {history.events.length} sharing events
      </p>
      <Button size="sm" variant="outline" className="mt-3 h-8 w-full cursor-pointer rounded-none border-navy text-[0.64rem] font-semibold text-navy hover:bg-navy hover:text-paper" onClick={() => setOpen(true)}>
        Links, portal and sharing log
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent className="max-h-[90vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
            <div className="border-b border-border px-6 py-5">
              <p className="eyebrow text-navy/55">Sharing</p>
              <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">Share outside the team</DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">Links open a read-only copy without an account and stop working when they expire. Every open is logged.</DialogDescription>
            </div>
            <div className="space-y-6 px-6 py-5">
              {doc.classification === "restricted" && <p className="border-l-[3px] border-destructive bg-paper px-3 py-2 text-[0.7rem]">This is a restricted record. Only administrators can create links, and it can't go in the portal.</p>}
              <div>
                <h4 className="font-display text-[0.8rem] font-bold text-deep-navy">New link</h4>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_110px_auto]">
                  <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (e.g. Safaricom proposal)" className="rounded-none" aria-label="Link label" />
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Recipient email (optional)" className="rounded-none" aria-label="Recipient email" />
                  <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 rounded-none border border-border bg-card px-2 text-sm" aria-label="Expires after">
                    {[1, 3, 7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} day{d > 1 ? "s" : ""}</option>)}
                  </select>
                  <Button className="cursor-pointer rounded-none bg-navy text-paper hover:bg-deep-navy" onClick={async () => {
                    try { const r = await createLink({ documentId: doc._id, days, label: label || undefined, recipientEmail: email || undefined, allowDownload: isSuperAdmin && allowDownload }); copy(r.token); setLabel(""); setEmail(""); setAllowDownload(false); }
                    catch (e) { toast.error(e instanceof Error ? e.message : "Could not create the link."); }
                  }}><Link2 className="mr-1.5 size-3.5" /> Create</Button>
                </div>
                {isSuperAdmin ? (
                  <label className="mt-2 flex cursor-pointer items-center gap-2 text-[0.68rem] text-navy">
                    <input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} className="size-4 accent-[#1F3954]" />
                    Let them download and print the file (off by default: read-only)
                  </label>
                ) : (
                  <p className="mt-2 text-[0.66rem] text-muted-foreground">Links are read-only. Only the Super Administrator can let a recipient download or print.</p>
                )}
              </div>
              <div>
                <h4 className="font-display text-[0.8rem] font-bold text-deep-navy">Links</h4>
                {history.links.length ? (
                  <ul className="mt-2 divide-y divide-border border border-border">
                    {history.links.map((l) => (
                      <li key={l.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-[0.7rem]">
                        <span className={`px-1.5 py-0.5 text-[0.58rem] font-bold ${l.active ? "bg-green text-navy" : "bg-sand text-navy/70"}`}>{l.active ? "Active" : l.revoked ? "Revoked" : "Expired"}</span>
                        <span className="font-semibold text-navy">{l.label ?? "Link"}</span>
                        {l.recipientEmail && <span className="text-muted-foreground">for {l.recipientEmail}</span>}
                        <span className="text-muted-foreground">· {l.views} open{l.views === 1 ? "" : "s"}{l.lastViewedAt ? `, last ${new Date(l.lastViewedAt).toLocaleString("en-GB")}` : ""} · expires {new Date(l.expiresAt).toLocaleDateString("en-GB")}</span>
                        {l.active && (
                          <span className="ml-auto flex gap-1">
                            {isSuperAdmin ? (
                              <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2 text-[0.6rem]" onClick={() => void setLinkDownload({ linkId: l.id, allow: !l.allowDownload }).then(() => toast.success(l.allowDownload ? "Downloads turned off for this link." : "Downloads allowed for this link."))}>
                                {l.allowDownload ? "Downloads on" : "Read-only"}
                              </Button>
                            ) : (
                              <span className="self-center px-1 text-[0.6rem] text-muted-foreground">{l.allowDownload ? "Downloads on" : "Read-only"}</span>
                            )}
                            <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2" onClick={() => copy(l.token)} aria-label="Copy link"><Copy className="size-3" /></Button>
                            <Button size="sm" variant="outline" className="h-7 cursor-pointer rounded-none px-2" onClick={() => void revoke({ linkId: l.id })} aria-label="Revoke link"><Trash2 className="size-3" /></Button>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-[0.7rem] text-muted-foreground">No links yet.</p>}
              </div>
              {canPortal && doc.classification !== "restricted" && (
                <div>
                  <h4 className="font-display text-[0.8rem] font-bold text-deep-navy">Partner portal</h4>
                  <p className="mt-1 text-[0.68rem] text-muted-foreground">Partner and sponsor accounts (role: Partner) see only the documents shared with them, at /portal.</p>
                  <div className="mt-2 flex gap-2">
                    <select value={partner} onChange={(e) => setPartner(e.target.value)} className="h-9 flex-1 rounded-none border border-border bg-card px-2 text-sm" aria-label="Partner account">
                      <option value="">{partners?.length ? "Choose a partner account" : "No partner accounts yet: invite one with the Partner role"}</option>
                      {partners?.map((p) => <option key={p._id} value={p._id}>{p.name} · {p.email}</option>)}
                    </select>
                    <Button disabled={!partner} className="cursor-pointer rounded-none bg-navy text-paper" onClick={async () => {
                      try { await grant({ documentId: doc._id, userId: partner as Id<"users"> }); setPartner(""); toast.success("Shared in the portal."); }
                      catch (e) { toast.error(e instanceof Error ? e.message : "Could not share."); }
                    }}>Share</Button>
                  </div>
                  {history.partners.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {history.partners.map((p) => (
                        <li key={p.id} className="flex items-center gap-2 text-[0.7rem] text-navy">
                          {p.name} <span className="text-muted-foreground">since {new Date(p.grantedAt).toLocaleDateString("en-GB")}</span>
                          <button className="ml-auto cursor-pointer text-[0.66rem] underline" onClick={() => void ungrant({ grantId: p.id })}>Remove</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div>
                <h4 className="font-display text-[0.8rem] font-bold text-deep-navy">Sharing log</h4>
                {history.events.length ? (
                  <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                    {history.events.map((e) => (
                      <li key={e.id} className="text-[0.68rem] text-navy">
                        <span className="text-muted-foreground">{new Date(e.at).toLocaleString("en-GB")}</span> · {e.detail}{e.by ? ` · ${e.by}` : ""}
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-[0.7rem] text-muted-foreground">Nothing shared yet. Emails, links and portal shares will appear here.</p>}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
