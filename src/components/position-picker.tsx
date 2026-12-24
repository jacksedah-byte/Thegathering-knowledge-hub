import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Input } from "@/components/ui/input";
import { findPosition, POSITION_GROUPS, type PositionRole } from "@/lib/positions";

const OTHER = "__other__";

export type PickedPosition = { title: string; role?: PositionRole; department?: string };

/**
 * Picks a position from the catalogue (plus any extra titles in the organisation chart),
 * or lets the administrator type their own title.
 */
export function PositionPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (picked: PickedPosition) => void;
}) {
  const chart = useQuery(api.knowledge.positions);
  const departments = useQuery(api.departments.list);
  const known = new Set(POSITION_GROUPS.flatMap((g) => g.positions.map((p) => p.title.toLowerCase())));
  const site = useQuery(api.orgSync.facts);
  const chartExtras = [...new Set<string>([
    ...(chart ?? []).map((p: { title: string }) => p.title),
    ...(site?.team ?? []).map((p) => p.role),
  ])].filter((t: string) => t && !known.has(t.toLowerCase()));
  const inList = !value || known.has(value.trim().toLowerCase()) || chartExtras.some((t: string) => t.toLowerCase() === value.trim().toLowerCase());
  const [custom, setCustom] = useState(!inList);

  const departmentFor = (name: string) => {
    if (!name) return undefined;
    const match = departments?.departments.find((d) => d.name.toLowerCase() === name.toLowerCase());
    return match?.name;
  };

  return (
    <div className="space-y-2">
      <select
        id={id}
        value={custom ? OTHER : findPosition(value)?.title ?? chartExtras.find((t: string) => t.toLowerCase() === value.trim().toLowerCase()) ?? ""}
        onChange={(e) => {
          const next = e.target.value;
          if (next === OTHER) {
            setCustom(true);
            return;
          }
          setCustom(false);
          if (!next) return onChange({ title: "" });
          const position = findPosition(next);
          if (!position) return onChange({ title: next });
          onChange({ title: position.title, role: position.role, department: departmentFor(position.department) });
        }}
        className="h-9 w-full cursor-pointer rounded-none border border-border bg-card px-2 text-sm"
      >
        <option value="">Choose a position…</option>
        {POSITION_GROUPS.map((g) => (
          <optgroup key={g.group} label={g.group}>
            {g.positions.map((p) => (
              <option key={p.title} value={p.title}>{p.title}</option>
            ))}
          </optgroup>
        ))}
        {chartExtras.length > 0 && (
          <optgroup label="From your organisation chart and website">
            {chartExtras.map((t: string) => <option key={t} value={t}>{t}</option>)}
          </optgroup>
        )}
        <option value={OTHER}>Other — type a title…</option>
      </select>
      {custom && (
        <Input
          aria-label="Custom title"
          placeholder="Type the title"
          value={value}
          onChange={(e) => onChange({ title: e.target.value })}
          className="rounded-none"
        />
      )}
    </div>
  );
}
