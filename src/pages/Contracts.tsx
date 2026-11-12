import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  DemoBadge,
  EmptyState,
  PageHeader,
  SectionLabel,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  CalendarClock,
  FileSignature,
  Loader2,
  Lock,
  PenLine,
  Plus,
  ShieldAlert,
} from "lucide-react";
import { formatDate } from "@/lib/taxonomy";
import type { ContractItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ContractsPage() {
  const data = useQuery(api.contracts.list);
  const [selected, setSelected] = useState<ContractItem | null>(null);

  if (data && !data.canViewRegister) {
    return (
      <AppShell>
        <PageHeader
          eyebrow="Collection 4.3 · Contracts, agreements & legal"
          title="Contracts and agreements"
          description="The agreement register is restricted to authorised officers."
        />
        <div className="mx-auto mt-12 max-w-lg border border-border bg-card px-8 py-12 text-center">
          <Lock className="mx-auto size-6 text-navy/40" />
          <h2 className="mt-4 font-display text-lg font-semibold text-deep-navy">
            Restricted register
          </h2>
          <p className="mt-2 text-[0.78rem] leading-6 text-muted-foreground">
            Contracts contain commercial terms and personal information. Access
            is limited to executive, operations, functional leads and project
            managers. Ask a Super Administrator to review your role if you
            require access for an assigned engagement.
          </p>
        </div>
      </AppShell>
    );
  }

  const items = data?.items ?? [];
  const expiring = items.filter((c) => c.expiringSoon);
  const awaitingSignature = items.filter(
    (c) => !c.signatureStatus.toLowerCase().includes("signed"),
  );
  const demos = items.filter((c) => c.demo);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Collection 4.3 · Contracts, agreements & legal"
        title="Contracts and agreements register"
        description="Agreement types, counterparties, obligations, signature status and renewal dates. The register records documents; it does not create legally binding agreements or interpret them."
        actions={<CreateContractDialog />}
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          { label: "Agreements on register", value: items.length, note: "Including draft records" },
          { label: "Expiring within 60 days", value: expiring.length, note: "Action required" },
          { label: "Awaiting signature", value: awaitingSignature.length, note: "Not executed" },
        ].map((s) => (
          <div key={s.label} className="bg-card px-5 py-5">
            <p className="eyebrow text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-[1.9rem] leading-none font-semibold text-deep-navy">
              {s.value}
            </p>
            <p className="mt-2 text-[0.66rem] text-muted-foreground">{s.note}</p>
          </div>
        ))}
      </div>

      {(expiring.length > 0 || demos.length > 0) && (
        <div className="mt-5 space-y-2">
          {expiring.length > 0 && (
            <div className="flex items-start gap-3 border border-chart-3/40 bg-chart-3/[0.06] px-4 py-3">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-ink" />
              <p className="text-[0.72rem] leading-5 text-ink">
                <strong className="font-display">Renewal attention.</strong>{" "}
                {expiring.map((c) => `${c.title} (${c.daysToExpiry} days)`).join("; ")}.
                Confirm renewal or closure with the responsible internal owner.
              </p>
            </div>
          )}
          {demos.length > 0 && (
            <div className="flex items-start gap-3 border border-border bg-card px-4 py-3">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-navy/50" />
              <p className="text-[0.72rem] leading-5 text-muted-foreground">
                {demos.length} record{demos.length === 1 ? "" : "s"} on this
                register {demos.length === 1 ? "is" : "are"} labelled{" "}
                <span className="font-display font-semibold text-ink">DEMONSTRATION DATA</span>.
                No real counterparty, fee or commitment is represented.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-9">
        <SectionLabel>Agreement register</SectionLabel>
        {!data ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse border border-border bg-muted/30" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No agreements recorded"
              description="Record an agreement to track its counterparty, obligations, signature status and renewal date."
              icon={<FileSignature className="size-5" />}
              action={<CreateContractDialog />}
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto border-y border-border">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-card/60">
                  {[
                    "Agreement",
                    "Type & counterparty",
                    "Owner",
                    "Term",
                    "Value",
                    "Signature",
                    "Status",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c._id}
                    className="group cursor-pointer border-b border-border last:border-b-0 hover:bg-card/60"
                    onClick={() => setSelected(c)}
                  >
                    <td className="px-3 py-3.5 align-top">
                      <p className="font-display text-[0.78rem] font-semibold leading-5 text-deep-navy">
                        {c.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[0.6rem] text-muted-foreground">
                          {c.ref}
                        </span>
                        {c.demo && <DemoBadge />}
                      </div>
                      {c.projectName && (
                        <p className="mt-1 text-[0.62rem] text-muted-foreground">
                          {c.projectName}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <p className="text-[0.7rem] text-navy">{c.type}</p>
                      <p className="mt-0.5 max-w-[190px] text-[0.65rem] leading-5 text-muted-foreground">
                        {c.counterparty}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top text-[0.68rem] text-muted-foreground">
                      {c.owner}
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <p className="text-[0.68rem] text-navy">
                        {formatDate(c.startDate)} — {formatDate(c.expiryDate)}
                      </p>
                      <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                        {c.renewalDate
                          ? `Renewal review ${formatDate(c.renewalDate)}`
                          : "No renewal date recorded"}
                      </p>
                      {c.expiringSoon && (
                        <span className="mt-1 inline-block bg-chart-3/15 px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-ink">
                          {c.daysToExpiry} days to expiry
                        </span>
                      )}
                      {c.expired && (
                        <span className="mt-1 inline-block bg-destructive/10 px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-destructive">
                          Expired
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 align-top text-[0.68rem] text-muted-foreground">
                      {c.value
                        ? `${c.currency ?? ""} ${c.value.toLocaleString()}`
                        : "Not recorded"}
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <span
                        className={cn(
                          "font-display text-[0.62rem] font-medium uppercase tracking-[0.06em]",
                          c.signatureStatus.toLowerCase().includes("signed")
                            ? "text-green"
                            : "text-ink",
                        )}
                      >
                        {c.signatureStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <span className="font-display text-[0.64rem] font-medium text-navy">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 text-[0.64rem] leading-5 text-muted-foreground">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
          A register entry is not proof of execution. Only a signed copy on file
          supports a claim that an agreement is binding. Electronic signature
          integration is not enabled; signatures are captured on the uploaded
          document.
        </p>
      </div>

      {selected && (
        <ContractDetailDialog
          contract={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </AppShell>
  );
}

function ContractDetailDialog({
  contract,
  onClose,
}: {
  contract: ContractItem;
  onClose: () => void;
}) {
  const update = useMutation(api.contracts.updateStatus);
  const [status, setStatus] = useState(contract.status);
  const [signature, setSignature] = useState(contract.signatureStatus);
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="font-mono text-[0.62rem] text-muted-foreground">
            {contract.ref} · {contract.type}
          </p>
          <DialogTitle className="mt-1 text-xl font-semibold text-deep-navy">
            {contract.title}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-muted-foreground">
            {contract.counterparty}
            {contract.projectName ? ` · ${contract.projectName}` : ""}
          </DialogDescription>
          {contract.demo && <DemoBadge className="mt-3" />}
        </div>
        <div className="space-y-6 px-6 py-6">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {[
              ["Responsible internal person", contract.owner],
              ["Start date", formatDate(contract.startDate)],
              ["Expiry date", formatDate(contract.expiryDate)],
              ["Renewal date", formatDate(contract.renewalDate)],
              [
                "Financial value",
                contract.value
                  ? `${contract.currency ?? ""} ${contract.value.toLocaleString()}`
                  : "Not recorded",
              ],
              ["Classification", contract.classification],
              ["Payment obligations", contract.paymentTerms ?? "Not recorded"],
              ["Deliverables", contract.deliverables ?? "Not recorded"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="eyebrow text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-[0.78rem] leading-6 text-navy">{value}</dd>
              </div>
            ))}
          </dl>

          {contract.notes && (
            <p className="border-l-2 border-chart-3 bg-chart-3/5 px-4 py-2.5 text-[0.7rem] leading-5 text-ink">
              {contract.notes}
            </p>
          )}

          <div className="border border-border p-4">
            <p className="eyebrow text-navy/60">Update register status</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contract-status" className="text-[0.68rem]">
                  Contract status
                </Label>
                <select
                  id="contract-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-9 w-full rounded-none border border-border bg-card px-2 text-xs"
                >
                  {[
                    "Draft — not executed",
                    "In negotiation",
                    "Awaiting signature",
                    "Active",
                    "Expired",
                    "Terminated",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contract-signature" className="text-[0.68rem]">
                  Signature status
                </Label>
                <select
                  id="contract-signature"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="h-9 w-full rounded-none border border-border bg-card px-2 text-xs"
                >
                  {[
                    "Not signed",
                    "Awaiting signature",
                    "Partially signed",
                    "Signed copy on file",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <Button
              className="mt-3 w-full rounded-none bg-deep-navy font-display text-[0.7rem] font-semibold text-paper hover:bg-navy"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await update({
                    contractId: contract._id,
                    status,
                    signatureStatus: signature,
                  });
                  toast.success("Agreement register updated.");
                  onClose();
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Update failed.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <PenLine className="mr-2 size-3.5" /> Save register status
            </Button>
            <p className="mt-2 text-[0.6rem] leading-4 text-muted-foreground">
              Marking a record as signed does not itself create a signed
              document. Upload the executed copy against a supporting record.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CreateContractDialog() {
  const create = useMutation(api.contracts.create);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    type: "Service agreement",
    counterparty: "",
    projectName: "",
    owner: "",
    startDate: "",
    expiryDate: "",
    renewalDate: "",
    value: "",
    currency: "KES",
    paymentTerms: "",
    deliverables: "",
    signatureStatus: "Not signed",
    classification: "confidential" as "internal" | "confidential" | "restricted",
  });

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
          <Plus className="mr-2 size-3.5" /> Record an agreement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Contracts register</p>
          <DialogTitle className="mt-1 text-lg font-semibold text-deep-navy">
            Record an agreement
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            Record only what is supported by the agreement or negotiation.
            Leave value blank if no financial value has been agreed.
          </DialogDescription>
        </div>
        <form
          className="space-y-4 px-6 py-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const result = await create({
                title: form.title,
                type: form.type,
                counterparty: form.counterparty,
                projectName: form.projectName || undefined,
                owner: form.owner,
                startDate: form.startDate || undefined,
                expiryDate: form.expiryDate || undefined,
                renewalDate: form.renewalDate || undefined,
                value: form.value ? Number(form.value) : undefined,
                currency: form.currency || undefined,
                paymentTerms: form.paymentTerms || undefined,
                deliverables: form.deliverables || undefined,
                signatureStatus: form.signatureStatus,
                status: "Draft — not executed",
                classification: form.classification,
              });
              toast.success(`Agreement recorded · ${result.ref}`);
              setOpen(false);
              setForm((prev) => ({ ...prev, title: "", counterparty: "" }));
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "The agreement could not be saved.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="contract-title" className="eyebrow text-navy/60">
              Agreement title
            </Label>
            <Input
              id="contract-title"
              required
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. Venue agreement — Fuckup Nights Nairobi"
              className="rounded-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contract-type" className="eyebrow text-navy/60">
                Agreement type
              </Label>
              <select
                id="contract-type"
                value={form.type}
                onChange={(e) => update("type", e.target.value)}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {[
                  "Service agreement",
                  "Consultancy agreement",
                  "Memorandum of Understanding",
                  "Non-Disclosure Agreement",
                  "Partnership agreement",
                  "Sponsorship agreement",
                  "Venue agreement",
                  "Supplier agreement",
                  "Speaker agreement",
                  "Volunteer engagement",
                  "Client contract",
                  "Licensing agreement",
                  "Data processing agreement",
                  "Consent and release",
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-counterparty" className="eyebrow text-navy/60">
                Counterparty
              </Label>
              <Input
                id="contract-counterparty"
                required
                value={form.counterparty}
                onChange={(e) => update("counterparty", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-owner" className="eyebrow text-navy/60">
                Responsible internal person
              </Label>
              <Input
                id="contract-owner"
                required
                value={form.owner}
                onChange={(e) => update("owner", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-project" className="eyebrow text-navy/60">
                Related event or project
              </Label>
              <Input
                id="contract-project"
                value={form.projectName}
                onChange={(e) => update("projectName", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-start" className="eyebrow text-navy/60">
                Start date
              </Label>
              <Input
                id="contract-start"
                type="date"
                value={form.startDate}
                onChange={(e) => update("startDate", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-expiry" className="eyebrow text-navy/60">
                Expiry date
              </Label>
              <Input
                id="contract-expiry"
                type="date"
                value={form.expiryDate}
                onChange={(e) => update("expiryDate", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-renewal" className="eyebrow text-navy/60">
                Renewal review date
              </Label>
              <Input
                id="contract-renewal"
                type="date"
                value={form.renewalDate}
                onChange={(e) => update("renewalDate", e.target.value)}
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-value" className="eyebrow text-navy/60">
                Financial value (if agreed)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="contract-value"
                  type="number"
                  min="0"
                  value={form.value}
                  onChange={(e) => update("value", e.target.value)}
                  placeholder="Leave blank if not agreed"
                  className="rounded-none"
                />
                <Input
                  aria-label="Currency"
                  value={form.currency}
                  onChange={(e) => update("currency", e.target.value)}
                  className="w-20 rounded-none"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contract-deliverables" className="eyebrow text-navy/60">
              Deliverables and obligations
            </Label>
            <Textarea
              id="contract-deliverables"
              value={form.deliverables}
              onChange={(e) => update("deliverables", e.target.value)}
              rows={2}
              className="rounded-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contract-signature" className="eyebrow text-navy/60">
                Signature status
              </Label>
              <select
                id="contract-signature"
                value={form.signatureStatus}
                onChange={(e) => update("signatureStatus", e.target.value)}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                {["Not signed", "Awaiting signature", "Partially signed", "Signed copy on file"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="contract-classification" className="eyebrow text-navy/60">
                Classification
              </Label>
              <select
                id="contract-classification"
                value={form.classification}
                onChange={(e) => update("classification", e.target.value)}
                className="h-9 w-full rounded-none border border-border bg-card px-2 text-sm"
              >
                <option value="internal">Internal</option>
                <option value="confidential">Confidential</option>
                <option value="restricted">Restricted</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" className="rounded-none" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Save register entry"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
