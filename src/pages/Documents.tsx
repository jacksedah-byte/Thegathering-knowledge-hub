import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { AppShell } from "@/components/app-shell";
import { CreateDocumentDialog } from "@/components/create-document-dialog";
import { ImportDialog } from "@/components/import-dialog";
import { BulkBar } from "@/components/bulk-bar";
import { ImportedFolders } from "@/components/import-folders";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/use-auth";
import {
  ClassificationBadge,
  DemoBadge,
  EmptyState,
  FileTypeMark,
  PageHeader,
  StatusBadge,
} from "@/components/institutional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Clock3,
  Columns3,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Star,
  X,
  FileStack,
} from "lucide-react";
import {
  CATEGORIES,
  FOLDERS,
  folderOf,
  STATUSES,
  categoryLabel,
  formatDate,
  relativeTime,
} from "@/lib/taxonomy";
import type { DocumentItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BlurFade } from "@/components/velora/blur-fade";
import { DocumentBoard, DocumentCard } from "@/components/document-views";

type SortKey = "modified" | "title" | "owner" | "status" | "category";

export default function DocumentsPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") ?? "";
  const [term, setTerm] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [folder, setFolder] = useState(params.get("folder") ?? "");
  const [status, setStatus] = useState("");
  const [classification, setClassification] = useState("");
  const [owner, setOwner] = useState("");
  const [projectId, setProjectId] = useState("");
  const [sort, setSort] = useState<SortKey>("category");
  const [layout, setLayout] = useState<"list" | "grid" | "board">(() => {
    try {
      const saved = window.localStorage.getItem("hub:documents-layout");
      if (saved === "list" || saved === "grid" || saved === "board") return saved;
    } catch {
      // Private mode: fall back to the list.
    }
    return "list";
  });
  const [boardBy, setBoardBy] = useState<"status" | "category">(() => {
    try {
      return window.localStorage.getItem("hub:documents-board") === "category" ? "category" : "status";
    } catch {
      return "status";
    }
  });
  const [quick, setQuick] = useState<"all" | "review" | "favourites">("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [importPath, setImportPath] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [savedId, setSavedId] = useState("");
  const { user } = useAuth();
  const role = user?.role ?? "";
  const toggle = (id: string) => setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(term), 220);
    return () => clearTimeout(timeout);
  }, [term]);

  useEffect(() => {
    setCategory(params.get("category") ?? "");
  }, [params]);

  const facets = useQuery(api.documents.facets);
  const shelves = useQuery(api.personal.shelves, {});
  const favourite = useMutation(api.personal.toggleFavourite);
  const changeStatus = useMutation(api.documents.setStatus);
  const savedViews = useQuery(api.savedViews.list);
  const saveView = useMutation(api.savedViews.save);
  const removeView = useMutation(api.savedViews.remove);

  function currentFilters() {
    return JSON.stringify({ q: term.trim(), category, folder, status, classification, owner, projectId, view });
  }

  function applyView(filters: string) {
    try {
      const f = JSON.parse(filters) as Record<string, string>;
      setTerm(f.q ?? "");
      setDebounced(f.q ?? "");
      setCategory(f.category ?? "");
      setFolder(f.folder ?? "");
      setStatus(f.status ?? "");
      setClassification(f.classification ?? "");
      setOwner(f.owner ?? "");
      setProjectId(f.projectId ?? "");
      setParams(f.view ? { view: f.view } : {});
    } catch {
      toast.error("That saved view could not be read.");
    }
  }

  async function handleSaveView() {
    const name = window.prompt("Name this view (for example: Policies needing review)");
    if (!name?.trim()) return;
    try {
      const res = await saveView({ name: name.trim(), filters: currentFilters() });
      toast.success(res.updated ? "Saved view updated." : "View saved.");
      setSavedId(res.id as string);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the view.");
    }
  }

  async function handleRemoveView() {
    if (!savedId) return;
    try {
      await removeView({ id: savedId as never });
      setSavedId("");
      toast.success("Saved view removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the view.");
    }
  }
  const favouriteIds = useMemo(() => new Set((shelves?.favourites ?? []).map((f) => f.id as string)), [shelves]);
  const canMove = ["admin", "ceo", "ops"].includes(role);

  function chooseLayout(next: "list" | "grid" | "board") {
    setLayout(next);
    try {
      window.localStorage.setItem("hub:documents-layout", next);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
  }

  function chooseBoardBy(next: "status" | "category") {
    setBoardBy(next);
    try {
      window.localStorage.setItem("hub:documents-board", next);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
  }

  async function toggleFavourite(id: string) {
    try {
      await favourite({ documentId: id as never });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the favourite.");
    }
  }

  async function moveRecord(id: string, status: string) {
    try {
      await changeStatus({ documentId: id as never, status: status as never });
      toast.success(`Moved to ${STATUSES[status]?.label ?? status}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not move the record.");
    }
  }
  const documents = useQuery(api.documents.list, {
    q: debounced.trim() || undefined,
    category: category || undefined,
    status: status || undefined,
    classification: classification || undefined,
    owner: owner || undefined,
    projectId: projectId ? (projectId as never) : undefined,
    view: folder === "15" ? "archived" : view || undefined,
    limit: 300,
  });

  const sorted = useMemo(() => {
    if (!documents) return [];
    const copy = documents.filter((d) =>
      (!folder || folderOf(d) === folder) &&
      (!importPath || d.sourcePath === importPath || (d.sourcePath ?? "").startsWith(`${importPath}/`)) &&
      (quick !== "review" || d.status === "submitted" || d.status === "under_review") &&
      (quick !== "favourites" || favouriteIds.has(d._id)),
    );
    switch (sort) {
      case "title":
        return copy.sort((a, b) => a.title.localeCompare(b.title));
      case "owner":
        return copy.sort((a, b) => a.owner.localeCompare(b.owner));
      case "status":
        return copy.sort((a, b) => a.status.localeCompare(b.status));
      case "category":
        return copy.sort((a, b) => a.category.localeCompare(b.category));
      default:
        return copy.sort((a, b) => b.lastModifiedAt - a.lastModifiedAt);
    }
  }, [documents, sort, folder, importPath, quick, favouriteIds]);

  const grouped = useMemo(() => {
    const map = new Map<string, DocumentItem[]>();
    for (const doc of sorted) {
      const key = doc.category || "uncategorised";
      const bucket = map.get(key);
      if (bucket) bucket.push(doc);
      else map.set(key, [doc]);
    }
    const order: string[] = CATEGORIES.map((c) => c.slug);
    return [...map.entries()].sort((a, b) => {
      const ai = order.indexOf(a[0]);
      const bi = order.indexOf(b[0]);
      return (ai < 0 ? order.length : ai) - (bi < 0 ? order.length : bi);
    });
  }, [sorted]);

  const activeFilters = [
    folder,
    category,
    status,
    classification,
    owner,
    projectId,
    view,
    importPath,
  ].filter(Boolean).length;

  function clearAll() {
    setTerm("");
    setFolder("");
    setImportPath("");
    setCategory("");
    setStatus("");
    setClassification("");
    setOwner("");
    setProjectId("");
    setParams({});
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Module 02 · Institutional document library"
        title="The institutional library"
        description="Every record in the organisation's document register, discoverable by title, reference, content, tag, owner, project and classification. Results are limited to the records your role may read."
        actions={
          <>
            <Button asChild variant="outline" className="rounded-none border-border">
              <Link to="/archives">Archived records</Link>
            </Button>
            <ImportDialog />
            <CreateDocumentDialog />
          </>
        }
      />

      <CollectionRail active={category} onPick={(slug) => setCategory(slug === category ? "" : slug)} />

      <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card/60 px-3 py-2">
        <span className="eyebrow text-navy/50">Saved views</span>
        <select
          value={savedId}
          onChange={(e) => {
            const id = e.target.value;
            setSavedId(id);
            const found = (savedViews ?? []).find((v) => v._id === id);
            if (found) applyView(found.filters);
          }}
          aria-label="Open a saved view"
          className="h-8 rounded-none border border-border bg-card px-2 font-sans text-xs"
        >
          <option value="">Choose a saved view…</option>
          {(savedViews ?? []).map((v) => (
            <option key={v._id} value={v._id}>{v.name}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void handleSaveView()}
          className="h-8 border border-border bg-card px-3 font-display text-[0.64rem] font-semibold text-navy hover:border-navy/40"
        >
          Save current filters
        </button>
        {savedId && (
          <button
            type="button"
            onClick={() => void handleRemoveView()}
            className="h-8 border border-transparent px-2 font-display text-[0.62rem] text-destructive hover:underline"
          >
            Remove view
          </button>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="eyebrow mr-1 flex items-center gap-2 text-navy/50">
          <span aria-hidden className="h-3 w-[2px] bg-green" />
          Quick views
        </span>
        {([
          { key: "all", label: "Everything", icon: FileStack, count: documents?.length },
          { key: "review", label: "Awaiting review", icon: Clock3, count: (documents ?? []).filter((d) => d.status === "submitted" || d.status === "under_review").length },
          { key: "favourites", label: "Favourites", icon: Star, count: (documents ?? []).filter((d) => favouriteIds.has(d._id)).length },
        ] as const).map((item) => {
          const active = quick === item.key && view !== "mine" && folder !== "15";
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setQuick(item.key);
                setFolder("");
                setParams({});
              }}
              aria-pressed={active}
              className={cn(
                "group inline-flex items-center gap-1.5 border px-3 py-1.5 font-display text-[0.66rem] font-semibold transition-all duration-200",
                active
                  ? "border-deep-navy bg-deep-navy text-paper shadow-sm"
                  : "border-border bg-card text-navy hover:-translate-y-0.5 hover:border-navy/40 hover:shadow-sm",
              )}
            >
              <Icon className={cn("size-3.5 transition-transform duration-300 group-hover:scale-110", item.key === "favourites" && active && "fill-current")} />
              {item.label}
              {item.count !== undefined && (
                <span className={cn("ml-0.5 font-mono text-[0.58rem] tabular-nums", active ? "text-paper/60" : "text-muted-foreground/70")}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setQuick("all");
            setFolder("");
            setParams({ view: "mine" });
          }}
          aria-pressed={view === "mine"}
          className={cn(
            "inline-flex items-center gap-1.5 border px-3 py-1.5 font-display text-[0.66rem] font-semibold transition-all duration-200",
            view === "mine" && folder !== "15"
              ? "border-deep-navy bg-deep-navy text-paper"
              : "border-border bg-card text-navy hover:-translate-y-0.5 hover:border-navy/40 hover:shadow-sm",
          )}
        >
          My records
        </button>
        <button
          type="button"
          onClick={() => {
            setQuick("all");
            setFolder("15");
            setParams({});
          }}
          aria-pressed={folder === "15"}
          className={cn(
            "inline-flex items-center gap-1.5 border px-3 py-1.5 font-display text-[0.66rem] font-semibold transition-all duration-200",
            folder === "15"
              ? "border-deep-navy bg-deep-navy text-paper"
              : "border-border bg-card text-navy hover:-translate-y-0.5 hover:border-navy/40 hover:shadow-sm",
          )}
        >
          Archived
        </button>
      </div>

      {/* Filter bar */}
      <BlurFade inView delay={0.04} className="mt-7 border-y border-border bg-card/50">
        <div className="flex flex-col gap-3 px-3 py-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search titles, references, content, tags or owners…"
              className="h-9 rounded-none border-border bg-card pl-9"
              aria-label="Search documents"
            />
            {term && (
              <button
                type="button"
                onClick={() => setTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-navy"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              aria-label="Filter by folder"
              className="h-9 max-w-[16rem] rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All folders</option>
              {FOLDERS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.key} · {f.label}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by collection"
              className="h-9 rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All collections</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.short}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
              className="h-9 rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUSES).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
            <select
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              aria-label="Filter by classification"
              className="h-9 rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All classifications</option>
              <option value="internal">Internal</option>
              <option value="confidential">Confidential</option>
              <option value="restricted">Restricted</option>
            </select>
            <select
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              aria-label="Filter by owner"
              className="h-9 max-w-[150px] rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All owners</option>
              {(facets?.owners ?? []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              aria-label="Filter by project or event"
              className="h-9 max-w-[170px] rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="">All projects</option>
              {(facets?.projects ?? []).map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort records"
              className="h-9 rounded-none border border-border bg-card px-2 font-sans text-xs"
            >
              <option value="modified">Recently modified</option>
              <option value="title">Title A–Z</option>
              <option value="owner">Owner</option>
              <option value="status">Status</option>
              <option value="category">Collection</option>
            </select>
            <div className="flex border border-border" role="group" aria-label="Choose a layout">
              {([
                ["list", "List", List],
                ["grid", "Cards", LayoutGrid],
                ["board", "Board", Columns3],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => chooseLayout(key)}
                  aria-label={`${label} view`}
                  aria-pressed={layout === key}
                  title={`${label} view`}
                  className={cn(
                    "relative flex items-center gap-1.5 px-2.5 py-2 font-display text-[0.62rem] font-semibold transition-colors",
                    layout === key ? "bg-deep-navy text-paper" : "bg-card text-navy hover:bg-paper",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden xl:inline">{label}</span>
                </button>
              ))}
            </div>
            {layout === "board" && (
              <div className="flex border border-border" role="group" aria-label="Group the board by">
                {([
                  ["status", "Status"],
                  ["category", "Collection"],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => chooseBoardBy(key)}
                    aria-pressed={boardBy === key}
                    className={cn(
                      "px-2.5 py-2 font-display text-[0.62rem] font-semibold transition-colors",
                      boardBy === key ? "bg-[#33CC7A] text-deep-navy" : "bg-card text-navy hover:bg-paper",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 border border-border bg-card px-2.5 font-display text-[0.66rem] text-navy lg:hidden"
            >
              <SlidersHorizontal className="size-3.5" /> Filters
            </button>
          </div>
        </div>

        {(activeFilters > 0 || filtersOpen) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-3 py-2">
            {view === "mine" && (
              <FilterChip label="My documents" onClear={() => setParams({})} />
            )}
            {category && (
              <FilterChip
                label={categoryLabel(category, true)}
                onClear={() => setCategory("")}
              />
            )}
            {status && (
              <FilterChip
                label={STATUSES[status]?.label ?? status}
                onClear={() => setStatus("")}
              />
            )}
            {classification && (
              <FilterChip
                label={classification}
                onClear={() => setClassification("")}
              />
            )}
            {importPath && <FilterChip label={`Folder: ${importPath}`} onClear={() => setImportPath("")} />}
            <button
              type="button"
              onClick={clearAll}
              className="ml-1 font-display text-[0.62rem] font-medium uppercase tracking-[0.08em] text-muted-foreground underline underline-offset-2 hover:text-navy"
            >
              Clear all
            </button>
          </div>
        )}
      </BlurFade>

      <FolderTree
        counts={(documents ?? []).reduce<Record<string, number>>((acc, d) => { const k = folderOf(d); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {})}
        active={folder}
        onPick={(k) => setFolder(k === folder ? "" : k)}
      />

      <ImportedFolders paths={(documents ?? []).map((d) => d.sourcePath)} active={importPath} onPick={setImportPath} />

      {selected.size > 0 && (
        <BulkBar ids={Array.from(selected)} role={role} archivedView={folder === "15" || view === "archived"} onClear={() => setSelected(new Set())} />
      )}

      <div className="mt-4 flex items-center justify-between">
        <p className="text-[0.7rem] text-muted-foreground">
          {documents === undefined
            ? "Searching authorised records…"
            : `${sorted.length} record${sorted.length === 1 ? "" : "s"} within your access`}
        </p>
        {view === "mine" && (
          <Link
            to="/documents"
            className="font-display text-[0.66rem] text-navy underline underline-offset-2"
          >
            Show the full library
          </Link>
        )}
      </div>

      {!documents ? (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse bg-muted/30" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No records match this view"
            description="Records you are not authorised to read never appear in results. Adjust the filters, try a different term, or submit a new record."
            icon={<FileStack className="size-5" />}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" className="rounded-none" onClick={clearAll}>
                  Clear filters
                </Button>
                <CreateDocumentDialog />
              </div>
            }
          />
        </div>
      ) : layout === "list" ? (
        <div className="mt-4 overflow-x-auto border-y border-border">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-card/60">
                <th className="w-8 px-3 py-2.5">
                  <Checkbox
                    aria-label="Select all shown"
                    checked={sorted.length > 0 && sorted.every((d) => selected.has(d._id))}
                    onCheckedChange={(c) => setSelected(c === true ? new Set(sorted.map((d) => d._id)) : new Set())}
                    className="size-3.5"
                  />
                </th>
                {["Record", "Collection", "Owner", "Version", "Status", "Modified"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 font-display text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {sort === "category"
                ? grouped.map(([slug, rows]) => (
                    <Fragment key={slug}>
                      <tr className="border-b border-border bg-paper/80">
                        <td colSpan={7} className="px-3 py-2">
                          <span className="eyebrow text-navy/70">
                            {categoryLabel(slug as Parameters<typeof categoryLabel>[0], true)}
                          </span>
                          <span className="ml-2 text-[0.62rem] text-muted-foreground">
                            {rows.length} record{rows.length === 1 ? "" : "s"}
                          </span>
                        </td>
                      </tr>
                      {rows.map((doc, index) => (
                        <DocumentRow
                          key={doc._id}
                          doc={doc}
                          index={index}
                          checked={selected.has(doc._id)}
                          onToggle={() => toggle(doc._id)}
                        />
                      ))}
                    </Fragment>
                  ))
                : sorted.map((doc, index) => (
                    <DocumentRow
                      key={doc._id}
                      doc={doc}
                      index={index}
                      checked={selected.has(doc._id)}
                      onToggle={() => toggle(doc._id)}
                    />
                  ))}
            </tbody>
          </table>
        </div>
      ) : layout === "grid" ? (
        <div className="mt-4 grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((doc, index) => (
            <DocumentCard
              key={doc._id}
              doc={doc}
              index={index}
              checked={selected.has(doc._id)}
              favourite={favouriteIds.has(doc._id)}
              onToggle={() => toggle(doc._id)}
              onFavourite={() => toggleFavourite(doc._id)}
            />
          ))}
        </div>
      ) : (
        <DocumentBoard
          docs={sorted}
          groupBy={boardBy}
          canMove={canMove}
          onMove={moveRecord}
          favouriteIds={favouriteIds}
          onFavourite={toggleFavourite}
        />
      )}
    </AppShell>
  );
}

/** Collections as tiles: the quickest way to narrow a large register to one area. */
function CollectionRail({
  active,
  onPick,
}: {
  active: string;
  onPick: (slug: string) => void;
}) {
  const all = useQuery(api.documents.list, { limit: 300 });
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const doc of all ?? []) {
      map[doc.category] = (map[doc.category] ?? 0) + 1;
    }
    return map;
  }, [all]);
  const total = all?.length ?? 0;

  return (
    <section aria-label="Browse by collection" className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="eyebrow flex items-center gap-2 text-navy/60">
          <span aria-hidden className="h-3 w-[2px] bg-green" />
          Browse by collection
        </h2>
        <button
          type="button"
          onClick={() => onPick("")}
          className={cn(
            "font-display text-[0.62rem] font-semibold uppercase tracking-[0.1em] transition-colors",
            active ? "text-navy underline underline-offset-4" : "text-muted-foreground/60",
          )}
        >
          All collections · {total}
        </button>
      </div>
      <div className="mt-3 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {CATEGORIES.map((c, i) => {
          const n = counts[c.slug] ?? 0;
          const on = active === c.slug;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => onPick(c.slug)}
              aria-pressed={on}
              className={cn(
                "group relative flex items-center gap-3 bg-card px-3.5 py-3 text-left transition-colors duration-300 hover:bg-paper",
                on && "bg-[#112236] hover:bg-[#1f3954]",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-0 left-0 w-[2px] origin-top scale-y-0 bg-green transition-transform duration-300 group-hover:scale-y-100",
                  on && "scale-y-100",
                )}
              />
              <span
                className={cn(
                  "font-mono text-[0.58rem]",
                  on ? "text-green" : "text-muted-foreground/60",
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate font-display text-[0.74rem] font-semibold",
                  on ? "text-[#faf5f0]" : "text-deep-navy",
                )}
              >
                {c.short}
              </span>
              <span
                className={cn(
                  "shrink-0 px-1.5 py-0.5 text-[0.6rem] font-semibold tabular-nums",
                  on
                    ? "bg-green text-[#112236]"
                    : n
                      ? "bg-navy/5 text-navy"
                      : "text-muted-foreground/50",
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 border border-navy/20 bg-navy/5 px-2 py-0.5 font-display text-[0.62rem] font-medium text-navy">
      {label}
      <button type="button" onClick={onClear} aria-label={`Remove ${label} filter`}>
        <X className="size-3" />
      </button>
    </span>
  );
}

function DocumentRow({ doc, index, checked, onToggle }: { doc: DocumentItem; index: number; checked: boolean; onToggle: () => void }) {
  return (
    <tr
      style={{ animationDelay: `${Math.min(index, 18) * 0.025}s` }}
      className={cn(
        "hub-row-in group border-b border-border transition-colors duration-200 last:border-b-0 hover:bg-card/70",
        checked && "bg-[#33CC7A]/10",
      )}
    >
      <td className="px-3 py-3.5 align-top">
        <Checkbox aria-label={`Select ${doc.title}`} checked={checked} onCheckedChange={onToggle} className="mt-1 size-3.5" />
      </td>
      <td className="px-3 py-3.5 align-top">
        <Link to={`/documents/${doc._id}`} className="flex items-start gap-3">
          <FileTypeMark format={doc.fileFormat} className="mt-0.5 hidden sm:flex" />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[0.8rem] font-semibold leading-5 text-deep-navy group-hover:text-navy">
                {doc.title}
              </span>
              {doc.demo && <DemoBadge />}
            </span>
            <span className="mt-0.5 block font-mono text-[0.6rem] text-muted-foreground">
              {doc.ref}
              {doc.sourcePath && <span className="ml-2 font-sans">· {doc.sourcePath}</span>}
              {doc.shared && <span className="ml-2 font-sans text-[#1A8F52]">· Shared</span>}
            </span>
            <span className="mt-1 block max-w-xl text-[0.68rem] leading-5 text-muted-foreground">
              {doc.description}
            </span>
          </span>
        </Link>
      </td>
      <td className="px-3 py-3.5 align-top">
        <span className="font-display text-[0.7rem] text-navy">
          {categoryLabel(doc.category, true)}
        </span>
        {doc.projectName && (
          <span className="mt-1 block max-w-[160px] text-[0.62rem] text-muted-foreground">
            {doc.projectName}
          </span>
        )}
      </td>
      <td className="px-3 py-3.5 align-top text-[0.7rem] text-muted-foreground">
        {doc.owner}
      </td>
      <td className="px-3 py-3.5 align-top">
        <span className="font-mono text-[0.68rem] text-navy">v{doc.version}</span>
        <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.06em] text-muted-foreground">
          {doc.fileFormat}
        </span>
      </td>
      <td className="px-3 py-3.5 align-top">
        <div className="flex flex-col items-start gap-1.5">
          <StatusBadge status={doc.status} />
          <ClassificationBadge classification={doc.classification} />
        </div>
      </td>
      <td className="px-3 py-3.5 align-top">
        <span className="block text-[0.7rem] text-navy">{formatDate(doc.lastModifiedAt)}</span>
        <span className="mt-0.5 block text-[0.62rem] text-muted-foreground">
          {relativeTime(doc.lastModifiedAt)}
        </span>
      </td>
    </tr>
  );
}

/** The 15-folder architecture as a navigable tree with record counts. */
function FolderTree({ counts, active, onPick }: { counts: Record<string, number>; active: string; onPick: (key: string) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <nav aria-label="Folders" className="group/tree mt-5 overflow-hidden border border-border border-t-[2px] border-t-green bg-card">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left">
        <span className="eyebrow text-navy/70">Folders {active ? `· ${FOLDERS.find((f) => f.key === active)?.label ?? ""}` : ""}</span>
        <span className="font-display text-[0.62rem] font-semibold text-navy">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <ul className="grid gap-px border-t border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FOLDERS.map((f) => {
            const n = counts[f.key] ?? 0;
            const on = active === f.key;
            return (
              <li key={f.key} className="bg-card">
                <button type="button" onClick={() => onPick(f.key)} aria-pressed={on} className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[0.7rem] transition-all duration-200 hover:pl-4 ${on ? "bg-navy text-paper" : "text-navy hover:bg-paper"}`}>
                  <span className={`font-mono text-[0.62rem] ${on ? "text-green" : "text-muted-foreground"}`}>{f.key}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{f.label}</span>
                  <span className={`px-1.5 text-[0.6rem] ${on ? "bg-green text-navy" : n ? "bg-sand" : "text-muted-foreground"}`}>{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
