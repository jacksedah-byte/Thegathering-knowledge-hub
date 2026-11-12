import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { CreateDocumentDialog } from "@/components/create-document-dialog";
import {
  ClassificationBadge,
  EmptyState,
  FileTypeMark,
  PageHeader,
  SectionLabel,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/use-auth";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  CheckCheck,
  FileStack,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  categoryLabel,
  formatDate,
  relativeTime,
  roleLabel,
  ROLES,
} from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

export default function WorkspacePage() {
  const { user } = useAuth();
  const tasks = useQuery(api.documents.myTasks);
  const mine = useQuery(api.documents.list, { view: "mine", limit: 100 });
  const acks = useQuery(api.documents.myAcknowledgements);
  const notifications = useQuery(api.notifications.list);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const savePreferences = useMutation(
    api.accounts.setNotificationPreferences,
  );

  const roleDescription =
    ROLES.find((r) => r.value === (user?.role ?? ""))?.description ??
    "Access is determined by your engagement and role.";

  return (
    <AppShell>
      <PageHeader
        eyebrow="My workspace"
        title={user?.name ?? "Institutional member"}
        description={`${roleLabel(user?.role)}${
          user?.title ? ` · ${user.title}` : ""
        }${user?.department ? ` · ${user.department}` : ""}`}
        actions={
          <>
            <Button asChild variant="outline" className="rounded-none">
              <Link to="/assistant">
                <Sparkles className="mr-2 size-4" /> Ask the repository
              </Link>
            </Button>
            <CreateDocumentDialog />
          </>
        }
      />

      <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
        {[
          ["Outstanding tasks", tasks?.length ?? "—", "Reviews, acknowledgements and drafts"],
          ["Documents you own", mine?.length ?? "—", "Created by or attributed to you"],
          ["Policy acknowledgements", acks?.length ?? "—", "Recorded confirmations"],
        ].map(([label, value, note]) => (
          <div key={label as string} className="bg-card px-5 py-5">
            <p className="eyebrow text-muted-foreground">{label}</p>
            <p className="mt-2 font-display text-[1.9rem] leading-none font-semibold text-deep-navy">
              {value}
            </p>
            <p className="mt-2 text-[0.66rem] text-muted-foreground">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-10">
          <section>
            <SectionLabel>Your tasks</SectionLabel>
            <div className="mt-4 space-y-2">
              {!tasks ? (
                <p className="py-6 text-xs text-muted-foreground">Loading tasks…</p>
              ) : tasks.length === 0 ? (
                <div className="flex items-center gap-3 border border-border bg-card px-4 py-6">
                  <CheckCircle2 className="size-4 text-green" />
                  <p className="text-xs text-muted-foreground">
                    Nothing assigned to you right now.
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <Link
                    key={`${task.kind}-${task.link}-${task.title}`}
                    to={task.link}
                    className="group flex items-start gap-3 border border-border bg-card px-4 py-3.5 hover:border-navy/25"
                  >
                    <span className="mt-0.5 border border-border bg-paper px-1.5 py-0.5 font-display text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-navy/60">
                      {task.kind}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[0.78rem] font-medium text-deep-navy">
                        {task.title}
                      </span>
                      <span className="mt-0.5 block text-[0.66rem] text-muted-foreground">
                        {task.meta}
                      </span>
                    </span>
                    <ArrowRight className="mt-1 size-3.5 text-border group-hover:text-navy" />
                  </Link>
                ))
              )}
            </div>
          </section>

          <section>
            <SectionLabel
              action={
                <Link
                  to="/documents?view=mine"
                  className="font-display text-[0.64rem] text-navy underline underline-offset-2"
                >
                  Open in library
                </Link>
              }
            >
              Documents you own
            </SectionLabel>
            <div className="mt-4 border-t border-border">
              {!mine ? (
                <p className="py-6 text-xs text-muted-foreground">Loading records…</p>
              ) : mine.length === 0 ? (
                <EmptyState
                  title="You have not created any records yet"
                  description="Submitted records are attributed to you, versioned and routed for review."
                  icon={<FileStack className="size-5" />}
                  action={<CreateDocumentDialog />}
                />
              ) : (
                mine.slice(0, 8).map((doc) => (
                  <Link
                    key={doc._id}
                    to={`/documents/${doc._id}`}
                    className="group flex items-center gap-3 border-b border-border py-3.5"
                  >
                    <FileTypeMark format={doc.fileFormat} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[0.78rem] font-medium text-deep-navy">
                        {doc.title}
                      </p>
                      <p className="mt-0.5 text-[0.62rem] text-muted-foreground">
                        {doc.ref} · {categoryLabel(doc.category, true)} · v{doc.version} ·{" "}
                        {relativeTime(doc.lastModifiedAt)}
                      </p>
                    </div>
                    <StatusBadge status={doc.status} />
                  </Link>
                ))
              )}
            </div>
          </section>

          <section>
            <SectionLabel>Policy acknowledgements</SectionLabel>
            {!acks ? (
              <p className="mt-4 text-xs text-muted-foreground">Loading…</p>
            ) : acks.length === 0 ? (
              <p className="mt-4 border border-dashed border-border px-4 py-6 text-[0.72rem] leading-5 text-muted-foreground">
                No acknowledgements recorded. Open a policy that requires
                acknowledgement and confirm you have read the current version.
              </p>
            ) : (
              <div className="mt-4 border-t border-border">
                {acks.map((ack) => (
                  <Link
                    key={ack._id}
                    to={`/documents/${ack.documentId}`}
                    className="flex items-center justify-between gap-4 border-b border-border py-3"
                  >
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 size-3.5",
                          ack.current ? "text-green" : "text-muted-foreground",
                        )}
                      />
                      <div>
                        <p className="font-display text-[0.72rem] font-medium text-deep-navy">
                          {ack.title}
                        </p>
                        <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                          {ack.ref} · v{ack.version} · {formatDate(ack.acknowledgedAt)}
                          {!ack.current ? " · newer version in force" : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="size-3.5 text-border" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section className="border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-navy/60" />
              <h2 className="eyebrow text-navy/60">Your access</h2>
            </div>
            <p className="mt-3 font-display text-sm font-semibold text-deep-navy">
              {roleLabel(user?.role)}
            </p>
            <p className="mt-1.5 text-[0.7rem] leading-6 text-muted-foreground">
              {roleDescription}
            </p>
            <dl className="mt-4 divide-y divide-border border-y border-border text-[0.68rem]">
              {[
                ["Email", user?.email ?? "—"],
                ["Department", user?.department || "Not assigned"],
                ["Engagement end", user?.engagementEnd || "Open-ended"],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="max-w-[60%] truncate text-right text-navy">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[0.62rem] leading-5 text-muted-foreground">
              Access is reviewed when an engagement ends. Contact the system
              administrator if your role or assignment has changed.
            </p>
          </section>

          <section className="border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <BellRing className="size-4 text-navy/60" />
              <h2 className="eyebrow text-navy/60">Notification preferences</h2>
            </div>
            <p className="mt-2 text-[0.62rem] leading-5 text-muted-foreground">
              In-app categories can be muted. Muting does not remove a review
              task or an acknowledgement obligation; those remain in your task
              list.
            </p>
            <div className="mt-3 space-y-2">
              {[
                ["review", "Review assignments"],
                ["approval", "Approval decisions"],
                ["publication", "New publications"],
                ["acknowledgement", "Acknowledgement reminders"],
                ["access", "Access changes"],
                ["contract", "Contract expiry alerts"],
              ].map(([kind, label]) => {
                const muted = (user?.notificationMutes ?? []).includes(kind);
                return (
                  <label
                    key={kind}
                    className="flex items-center gap-2 text-[0.66rem] text-navy"
                  >
                    <Checkbox
                      checked={!muted}
                      className="size-3.5"
                      onCheckedChange={async (checked) => {
                        const current = user?.notificationMutes ?? [];
                        const next =
                          checked === true
                            ? current.filter((item) => item !== kind)
                            : Array.from(new Set([...current, kind]));
                        try {
                          await savePreferences({ mutedKinds: next });
                        } catch (error) {
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Preferences could not be saved.",
                          );
                        }
                      }}
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </section>

          <section>
            <SectionLabel
              action={
                Boolean(notifications?.some((n) => !n.read)) ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await markAllRead();
                      toast.success("All notifications marked as read.");
                    }}
                    className="inline-flex items-center gap-1 font-display text-[0.62rem] text-navy hover:text-green"
                  >
                    <CheckCheck className="size-3" /> Mark all read
                  </button>
                ) : undefined
              }
            >
              Notifications
            </SectionLabel>
            <div className="mt-4 border-t border-border">
              {!notifications ? (
                <p className="py-6 text-xs text-muted-foreground">Loading…</p>
              ) : notifications.length === 0 ? (
                <div className="py-6">
                  <BellRing className="size-4 text-navy/40" />
                  <p className="mt-2 text-[0.7rem] leading-5 text-muted-foreground">
                    No notifications. Review assignments and acknowledgements
                    appear in your task list.
                  </p>
                </div>
              ) : (
                notifications.slice(0, 8).map((n) => (
                  <div key={n._id} className="border-b border-border py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-[0.7rem] font-medium leading-5 text-deep-navy">
                        {n.title}
                      </p>
                      {!n.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-green" />}
                    </div>
                    <p className="mt-1 text-[0.66rem] leading-5 text-muted-foreground">
                      {n.body}
                    </p>
                    <p className="mt-1 text-[0.58rem] uppercase tracking-[0.08em] text-muted-foreground/70">
                      {relativeTime(n.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="border border-border bg-paper p-5">
            <p className="eyebrow text-navy/55">A note on access</p>
            <p className="mt-2 text-[0.68rem] leading-6 text-muted-foreground">
              A volunteer assignment does not imply access to financial, personnel
              or unrelated client records. Records remain governed by
              classification, and that check happens on the server, not in the
              interface.
            </p>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
