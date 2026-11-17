import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";

export type ShareValue = { roles: string[]; users: Id<"users">[]; departments: string[]; until: Record<string, number> };
export const EMPTY_SHARE: ShareValue = { roles: [], users: [], departments: [], until: {} };

/** End of the chosen day in Nairobi (23:59), as a timestamp. */
export function endOfDay(iso: string) {
  return new Date(`${iso}T23:59:00+03:00`).getTime();
}
export function isoDay(ts: number) {
  return new Date(ts + 3 * 3600_000).toISOString().slice(0, 10);
}

export const SHARE_ROLES: [string, string][] = [
  ["ops", "Operations"],
  ["lead", "Project leads"],
  ["manager", "Managers"],
  ["finance", "Finance"],
  ["comms", "Communications"],
  ["partnerships", "Partnerships"],
  ["collaborator", "Collaborators"],
  ["volunteer", "Volunteers"],
  ["partner", "External partners"],
];

export function shareCount(value: ShareValue) {
  return value.roles.length + value.users.length + value.departments.length;
}

/**
 * Choose who can open a record: named people, departments and roles.
 * Leaving everything empty means the classification default applies.
 */
export function SharePicker({ value, onChange, disabled }: { value: ShareValue; onChange: (value: ShareValue) => void; disabled?: boolean }) {
  const targets = useQuery(api.documents.shareTargets);
  const [query, setQuery] = useState("");
  const people = targets?.people ?? [];
  const byId = useMemo(() => new Map(people.map((p) => [p._id, p])), [people]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return people.filter((p) => !value.users.includes(p._id) && `${p.name} ${p.email} ${p.department}`.toLowerCase().includes(q)).slice(0, 8);
  }, [people, query, value.users]);

  if (targets === undefined) return <p className="text-[0.66rem] text-muted-foreground">Loading people and departments…</p>;
  if (!targets.canShare) return <p className="text-[0.66rem] text-muted-foreground">Only a Super Administrator or the CEO can share records with named people or departments. These will follow the classification default.</p>;

  const toggle = <K extends "roles" | "departments">(key: K, item: string, on: boolean) =>
    onChange({ ...value, [key]: on ? [...value[key], item] : value[key].filter((x) => x !== item) });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="eyebrow text-navy/60">People</p>
        {value.users.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {value.users.map((id) => {
              const p = byId.get(id);
              const until = value.until[id];
              const { [id]: _drop, ...restUntil } = value.until;
              void _drop;
              return (
                <span key={id} className="inline-flex flex-wrap items-center gap-1.5 border border-navy/30 bg-paper px-2 py-1 text-[0.66rem] text-navy">
                  {p?.name ?? "Member"}
                  <label className="inline-flex items-center gap-1 text-[0.6rem] text-muted-foreground">
                    until
                    <input
                      type="date"
                      disabled={disabled}
                      min={isoDay(Date.now())}
                      value={until ? isoDay(until) : ""}
                      onChange={(e) => onChange({ ...value, until: e.target.value ? { ...value.until, [id]: endOfDay(e.target.value) } : restUntil })}
                      aria-label={`Access for ${p?.name ?? "member"} ends on`}
                      className="h-6 border border-border bg-card px-1 text-[0.6rem]"
                    />
                  </label>
                  <button type="button" disabled={disabled} aria-label={`Remove ${p?.name ?? "member"}`} className="cursor-pointer text-navy/60 hover:text-navy" onClick={() => onChange({ ...value, users: value.users.filter((u) => u !== id), until: restUntil })}>
                    <X className="size-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}
        <Input value={query} disabled={disabled} onChange={(e) => setQuery(e.target.value)} placeholder="Type a name, email or department" className="h-9 rounded-none bg-card" aria-label="Find a person" />
        {matches.length > 0 && (
          <ul className="max-h-48 overflow-y-auto border border-border bg-card">
            {matches.map((p) => (
              <li key={p._id}>
                <button type="button" className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3 py-2 text-left text-[0.72rem] hover:bg-paper" onClick={() => { onChange({ ...value, users: [...value.users, p._id] }); setQuery(""); }}>
                  <span className="font-medium text-navy">{p.name}</span>
                  <span className="truncate text-[0.62rem] text-muted-foreground">{[p.department, p.email].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {query.trim() && matches.length === 0 && <p className="text-[0.62rem] text-muted-foreground">No member matches. People must be invited to the Hub first.</p>}
        {value.users.length > 0 && <p className="text-[0.6rem] text-muted-foreground">Leave "until" empty for access with no end date. Access ends at midnight on the day chosen.</p>}
      </div>

      <div className="space-y-2">
        <p className="eyebrow text-navy/60">Departments</p>
        {targets.departments.length === 0 ? (
          <p className="text-[0.62rem] text-muted-foreground">No departments yet. Add them in Administration → Departments.</p>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {targets.departments.map((d) => (
              <label key={d} className="flex items-center gap-2 text-[0.68rem] text-navy">
                <Checkbox disabled={disabled} checked={value.departments.some((x) => x.toLowerCase() === d.toLowerCase())} onCheckedChange={(c) => toggle("departments", d, c === true)} className="size-3.5" />
                {d}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="eyebrow text-navy/60">Roles</p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {SHARE_ROLES.map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-[0.68rem] text-navy">
              <Checkbox disabled={disabled} checked={value.roles.includes(key)} onCheckedChange={(c) => toggle("roles", key, c === true)} className="size-3.5" />
              {label}
            </label>
          ))}
        </div>
      </div>

      <p className="border-l-2 border-[#33CC7A] bg-paper px-3 py-2 text-[0.64rem] leading-5 text-muted-foreground">
        {shareCount(value) === 0
          ? "Not shared with anyone specific: everyone whose role allows this classification can open it."
          : "Only the people, departments and roles chosen here can open it, plus you, the Super Administrator and the CEO."}
      </p>
    </div>
  );
}
