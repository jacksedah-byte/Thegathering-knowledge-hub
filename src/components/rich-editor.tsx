/** Visual editor for Hub documents. Content is stored as Markdown; people edit it like a Word document. */
import { useEffect } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { Markdown } from "tiptap-markdown";
import {
  Bold, Heading1, Heading2, Heading3, Italic, List, ListOrdered, Minus, Quote, Redo2, Table as TableIcon, Undo2,
  Columns3, Rows3, Trash2,
} from "lucide-react";

type MarkdownStorage = { markdown: { getMarkdown: () => string } };
const getMarkdown = (editor: Editor) => (editor.storage as unknown as MarkdownStorage).markdown.getMarkdown();

function ToolButton({ label, active, onClick, children, disabled }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 cursor-pointer items-center justify-center px-2 text-navy transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 ${active ? "bg-navy text-paper hover:bg-navy" : ""}`}
    >
      {children}
    </button>
  );
}

export function RichEditor({ value, onChange, minHeight = 360 }: { value: string; onChange: (markdown: string) => void; minHeight?: number }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }),
      Link.configure({ openOnClick: false }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown.configure({ html: false, tightLists: true, transformPastedText: true, breaks: false }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "document-prose rich-editor-area focus:outline-none",
        style: `min-height:${minHeight}px`,
        "aria-label": "Document content",
      },
    },
    onUpdate: ({ editor }) => onChange(getMarkdown(editor)),
  });

  // Replace the content when a different source is loaded (e.g. an uploaded Word file).
  useEffect(() => {
    if (!editor) return;
    if (getMarkdown(editor).trim() !== value.trim()) editor.commands.setContent(value, false);
  }, [value, editor]);

  if (!editor) return <div className="border border-border bg-card p-4 text-xs text-muted-foreground">Loading editor…</div>;
  const inTable = editor.isActive("table");
  return (
    <div className="border border-border bg-card">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-paper px-1 py-1" role="toolbar" aria-label="Formatting">
        <ToolButton label="Heading 1" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading1 className="size-4" /></ToolButton>
        <ToolButton label="Heading 2" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading2 className="size-4" /></ToolButton>
        <ToolButton label="Heading 3" active={editor.isActive("heading", { level: 4 })} onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}><Heading3 className="size-4" /></ToolButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-4" /></ToolButton>
        <ToolButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-4" /></ToolButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolButton label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="size-4" /></ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></ToolButton>
        <ToolButton label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="size-4" /></ToolButton>
        <ToolButton label="Divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus className="size-4" /></ToolButton>
        <span className="mx-1 h-5 w-px bg-border" />
        <ToolButton label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><TableIcon className="size-4" /></ToolButton>
        {inTable && (
          <>
            <ToolButton label="Add column" onClick={() => editor.chain().focus().addColumnAfter().run()}><Columns3 className="size-4" /></ToolButton>
            <ToolButton label="Add row" onClick={() => editor.chain().focus().addRowAfter().run()}><Rows3 className="size-4" /></ToolButton>
            <ToolButton label="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}><Trash2 className="size-4" /></ToolButton>
          </>
        )}
        <span className="ml-auto" />
        <ToolButton label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="size-4" /></ToolButton>
        <ToolButton label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="size-4" /></ToolButton>
      </div>
      <div className="max-h-[56vh] overflow-y-auto px-6 py-5">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

/** Read a Word (.docx) file and turn it into Markdown for the Hub. */
export async function docxToMarkdown(file: File): Promise<string> {
  const [{ default: mammoth }, { default: TurndownService }, gfm] = await Promise.all([
    import("mammoth"),
    import("turndown"),
    import("turndown-plugin-gfm"),
  ]);
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  td.use(gfm.gfm);
  // Keep blanks such as [ ] and [date] readable: the escapes Turndown adds break the Hub's fill-in fields.
  const escape = td.escape.bind(td);
  td.escape = (text: string) => escape(text).replace(/\\([[\]])/g, "$1");
  // Word tables often have no header row; promote the first row so they stay Markdown tables.
  const dom = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  dom.querySelectorAll("table").forEach((table) => {
    const first = table.querySelector("tr");
    if (!first || table.querySelector("th")) return;
    first.querySelectorAll("td").forEach((td0) => {
      const th = dom.createElement("th");
      th.innerHTML = td0.textContent ?? "";
      td0.replaceWith(th);
    });
  });
  // Paragraphs inside cells break Markdown tables: flatten them.
  dom.querySelectorAll("td, th").forEach((c) => { c.innerHTML = (c.textContent ?? "").replace(/\s+/g, " ").trim(); });
  return td.turndown(dom.body.innerHTML).replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
