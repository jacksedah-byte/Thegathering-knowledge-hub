import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

function inline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|`[^`]+`)/g;
  const parts = text.split(pattern).filter((part) => part !== "");
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <a key={key} href={link[2]} target="_blank" rel="noreferrer">
          {link[1]}
        </a>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

/**
 * Lightweight institutional document renderer. Supports the subset of
 * markdown used by the seeded corpus: headings, paragraphs, lists, tables,
 * blockquotes, emphasis, inline code and links.
 */
/** Anchor id for a heading, shared with the contents panel. */
export function headingId(text: string) {
  return "h-" + text.toLowerCase().replace(/[*_`[\]]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

/** The ## and ### headings of a document, for a contents panel. */
export function outline(content: string) {
  return content.split("\n").map((l) => /^(#{2,3})\s+(.*)$/.exec(l.trim())).filter((m): m is RegExpExecArray => Boolean(m)).map((m) => ({ level: m[1].length, text: m[2].replace(/\*\*/g, ""), id: headingId(m[2]) }));
}

export function DocMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const text = typeof content === "string" ? content : "";
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  const isBlockStart = (line: string) =>
    line.trim() === "" ||
    /^#{1,3}\s/.test(line) ||
    /^[-*]\s/.test(line) ||
    /^\d+\.\s/.test(line) ||
    /^>\s?/.test(line) ||
    /^\|/.test(line) ||
    /^---+$/.test(line.trim());

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    blockKey++;

    if (trimmed === "") {
      i++;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={blockKey} />);
      i++;
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = headingId(text);
      if (level === 1) blocks.push(<h1 key={blockKey} id={id}>{inline(text, `h${blockKey}`)}</h1>);
      else if (level === 2) blocks.push(<h2 key={blockKey} id={id} className="scroll-mt-24">{inline(text, `h${blockKey}`)}</h2>);
      else blocks.push(<h3 key={blockKey} id={id} className="scroll-mt-24">{inline(text, `h${blockKey}`)}</h3>);
      i++;
      continue;
    }

    if (trimmed.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const raw = lines[i].trim();
        if (!/^\|[\s|:-]+\|$/.test(raw)) {
          rows.push(
            raw
              .replace(/^\|/, "")
              .replace(/\|$/, "")
              .split("|")
              .map((c) => c.trim()),
          );
        }
        i++;
      }
      const [header, ...body] = rows;
      blocks.push(
        <div key={blockKey} className="my-4 overflow-x-auto">
          <table className="w-full border-collapse border border-border bg-white/80 text-sm">
            <thead>
              <tr className="bg-navy text-left text-paper">
                {header?.map((cell, idx) => (
                  <th
                    key={idx}
                    className="px-3 py-2 font-display text-[0.7rem] font-bold tracking-[0.04em] text-paper"
                  >
                    {inline(cell, `th${blockKey}-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, rowIdx) => (
                <tr key={rowIdx} className={`border-b border-border/70 align-top ${rowIdx % 2 ? "bg-[#F6F3EE]/80" : ""}`}>
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className={`px-3 py-2 text-sm ${cellIdx === 0 ? "font-semibold text-navy" : ""}`}>
                      {inline(cell, `td${blockKey}-${rowIdx}-${cellIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote key={blockKey}>
          {quote.map((q, idx) => (
            <p key={idx} className="mb-0">
              {inline(q, `q${blockKey}-${idx}`)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*]\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s/, ""));
        i++;
      }
      blocks.push(
        <ul key={blockKey}>
          {items.map((item, idx) => (
            <li key={idx}>{inline(item, `ul${blockKey}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ""));
        i++;
      }
      blocks.push(
        <ol key={blockKey}>
          {items.map((item, idx) => (
            <li key={idx}>{inline(item, `ol${blockKey}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraph: string[] = [trimmed];
    i++;
    while (i < lines.length && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={blockKey}>{inline(paragraph.join(" "), `p${blockKey}`)}</p>,
    );
  }

  return <div className={cn("document-prose", className)}>{blocks}</div>;
}
