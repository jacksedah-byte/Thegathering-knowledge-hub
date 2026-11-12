import { useState } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CATEGORIES } from "@/lib/taxonomy";
import { Loader2, Plus } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export function CreateDocumentDialog({
  trigger,
  defaultCategory,
}: {
  trigger?: React.ReactNode;
  defaultCategory?: string;
}) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(defaultCategory ?? "governance");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [classification, setClassification] = useState<
    "internal" | "confidential" | "restricted"
  >("internal");
  const [requiresAck, setRequiresAck] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [tags, setTags] = useState("");

  const projects = useQuery(api.projects.list);
  const create = useMutation(api.documents.create);
  const navigate = useNavigate();
  const { user } = useAuth();
  const canCreate = [
    "admin",
    "ceo",
    "ops",
    "lead",
    "manager",
    "collaborator",
    "user",
    "member",
  ].includes(user?.role ?? "");

  function reset() {
    setTitle("");
    setDescription("");
    setContent("");
    setClassification("internal");
    setRequiresAck(false);
    setProjectId("");
    setTags("");
    setCategory(defaultCategory ?? "governance");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("A title and description are required.");
      return;
    }
    setIsSaving(true);
    try {
      const result = await create({
        title,
        category,
        description,
        content,
        classification,
        requiresAck,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        projectId: projectId ? (projectId as never) : undefined,
      });
      toast.success(`Draft created · ${result.ref}`, {
        description:
          "The record is saved as a working draft. Submit it for review when it is ready.",
      });
      setOpen(false);
      reset();
      navigate(`/documents/${result.documentId}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The draft could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!canCreate) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="rounded-none bg-deep-navy px-4 font-display text-[0.72rem] font-semibold text-paper hover:bg-navy">
            <Plus className="mr-2 size-3.5" /> Submit a document
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0">
        <div className="border-b border-border px-6 py-5">
          <p className="eyebrow text-navy/55">Institutional library</p>
          <DialogTitle className="mt-1 text-xl font-semibold text-deep-navy">
            Submit a new document
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs leading-5 text-muted-foreground">
            A draft record with a reference, version and classification is
            created immediately. Publication requires review and approval.
          </DialogDescription>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          <div className="space-y-2">
            <Label htmlFor="new-title" className="eyebrow text-navy/60">
              Document title
            </Label>
            <Input
              id="new-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Event Risk Assessment — Gathering Summit 2027"
              required
              className="rounded-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-category" className="eyebrow text-navy/60">
                Collection
              </Label>
              <select
                id="new-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-none border border-border bg-card px-2.5 font-sans text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-classification" className="eyebrow text-navy/60">
                Classification
              </Label>
              <select
                id="new-classification"
                value={classification}
                onChange={(e) =>
                  setClassification(
                    e.target.value as "internal" | "confidential" | "restricted",
                  )
                }
                className="h-9 w-full rounded-none border border-border bg-card px-2.5 font-sans text-sm"
              >
                <option value="internal">Internal</option>
                <option value="confidential">Confidential</option>
                <option value="restricted">Restricted</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-description" className="eyebrow text-navy/60">
              Description
            </Label>
            <Textarea
              id="new-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A short, factual description of what this record contains."
              rows={2}
              required
              className="rounded-none"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-content" className="eyebrow text-navy/60">
              Document content
            </Label>
            <Textarea
              id="new-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the document content. Markdown headings and lists are supported."
              rows={9}
              className="rounded-none font-sans text-sm"
            />
            <p className="text-[0.65rem] text-muted-foreground">
              Content is indexed for authorised search. A PDF or editable file
              can be attached from the document page after saving.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-project" className="eyebrow text-navy/60">
                Related project or event
              </Label>
              <select
                id="new-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="h-9 w-full rounded-none border border-border bg-card px-2.5 font-sans text-sm"
              >
                <option value="">No project association</option>
                {projects?.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-tags" className="eyebrow text-navy/60">
                Tags
              </Label>
              <Input
                id="new-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="safeguarding, event, policy"
                className="rounded-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 border border-border bg-paper p-3">
            <Checkbox
              checked={requiresAck}
              onCheckedChange={(checked) => setRequiresAck(checked === true)}
              className="mt-0.5"
            />
            <span>
              <span className="block font-display text-xs font-semibold text-deep-navy">
                Require acknowledgement
              </span>
              <span className="mt-0.5 block text-[0.68rem] leading-5 text-muted-foreground">
                Members must confirm they have read the published version. A
                revision resets the requirement.
              </span>
            </span>
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="rounded-none"
              onClick={() => setOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="rounded-none bg-deep-navy font-display text-[0.72rem] font-semibold text-paper hover:bg-navy"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" /> Saving draft…
                </>
              ) : (
                "Save working draft"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
