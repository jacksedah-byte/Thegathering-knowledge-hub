/**
 * Branded Word export: builds a .docx of a record's current text on the
 * letterhead (horizontal logo and contact block, green rule, faint circular
 * watermark, navy footer band with page numbers), with the document control
 * table at the top. Runs in the browser, so every edit made in the Hub is in
 * the download.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  WidthType,
} from "docx";

const NAVY = "1F3954";
const GREEN = "33CC7A";
const GREEN_DARK = "1A8F52";
const INK = "1B1411";
const MUTED = "5B5550";
const LINE = "D9D2C7";
const PAPER = "FAF6F0";
const FONT = "Montserrat";
const PAGE_W = 11906;
const MARGIN = 1134;
const CONTENT_W = PAGE_W - 2 * MARGIN;

export type ExportMeta = {
  title: string;
  ref: string;
  version: string;
  status: string;
  classification: string;
  owner: string;
  department: string;
  category: string;
  folder?: string;
  approvalAuthority?: string | null;
  effectiveDate?: string | null;
  reviewDate?: string | null;
  /** The approver's sign-off on this version, printed as a signed block at the end. */
  signOff?: {
    name: string;
    title: string;
    signature: string | null;
    signedAt: number;
    effectiveAt: number;
    preparedBy?: string;
    reviewers?: { name: string; at: number | null }[];
  } | null;
};

const longDay = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });

function pngBytes(dataUrl: string): Uint8Array | null {
  const m = dataUrl.match(/^data:image\/png;base64,(.+)$/);
  if (!m) return null;
  const bin = atob(m[1]);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The approval and sign-off block: prepared, reviewed and approved, with the signature and dates. */
function signOffBlock(meta: ExportMeta) {
  const s = meta.signOff;
  if (!s) return [];
  const half = Math.floor(CONTENT_W / 2);
  const bytes = s.signature ? pngBytes(s.signature) : null;
  const signatureCell = new TableCell({
    width: { size: CONTENT_W - Math.floor(half * 0.42), type: WidthType.DXA },
    columnSpan: 3,
    margins: { top: 80, bottom: 60, left: 120, right: 120 },
    children: [
      bytes
        ? new Paragraph({ spacing: { after: 0 }, children: [new ImageRun({ type: "png", data: bytes, transformation: { width: 170, height: 50 } })] })
        : new Paragraph({ spacing: { after: 0 }, children: [run(s.name, { size: 32, italics: true, color: NAVY })] }),
      new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 6, color: NAVY, space: 2 } }, spacing: { after: 0 }, children: [run(`${s.name}${s.title ? `, ${s.title}` : ""} · signed electronically in the Knowledge Hub`, { size: 14, color: MUTED })] }),
    ],
  });
  const row = (a: string, b: string, c: string, d: string) =>
    new TableRow({ cantSplit: true, children: [cell(a, Math.floor(half * 0.42), { label: true }), cell(b, Math.floor(half * 0.58)), cell(c, Math.floor(half * 0.42), { label: Boolean(c) }), cell(d, Math.floor(half * 0.58))] });
  const reviewed = (s.reviewers ?? []).map((r) => `${r.name}${r.at ? ` (${longDay(r.at)})` : ""}`).join("; ") || "—";
  return [
    new Paragraph({ spacing: { before: 360, after: 110 }, keepNext: true, border: { left: { style: BorderStyle.SINGLE, size: 24, color: GREEN, space: 8 } }, children: [run("Approval and sign-off", { size: 26, bold: true, color: NAVY })] }),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: [Math.floor(half * 0.42), Math.floor(half * 0.58), Math.floor(half * 0.42), Math.floor(half * 0.58)],
      rows: [
        row("Prepared by", s.preparedBy || meta.owner, "Reviewed by", reviewed),
        row("Approved by", `${s.name}${s.title ? `, ${s.title}` : ""}`, "Version", meta.version),
        new TableRow({ cantSplit: true, children: [cell("Signature", Math.floor(half * 0.42), { label: true }), signatureCell] }),
        row("Date signed", longDay(s.signedAt), "Takes effect", longDay(s.effectiveAt)),
      ],
    }),
  ];
}

const run = (text: string, o: Record<string, unknown> = {}) => new TextRun({ text, font: FONT, ...o });

/** Inline markdown: **bold**, [placeholders] in green, [text](url) as text, `code`. */
function inline(text: string, base: Record<string, unknown> = {}) {
  const out: TextRun[] = [];
  const cleaned = text.replace(/\[([^\]]+)\]\((https?:[^)]+|#[^)]*|\/[^)]*)\)/g, "$1").replace(/`([^`]+)`/g, "$1");
  for (const part of cleaned.split(/(\*\*[^*]+\*\*|\[[^\]]+\])/).filter(Boolean)) {
    if (/^\*\*.*\*\*$/.test(part)) out.push(run(part.slice(2, -2), { ...base, bold: true, color: NAVY }));
    else if (/^\[.*\]$/.test(part)) out.push(run(part, { ...base, bold: true, color: GREEN_DARK }));
    else out.push(run(part.replace(/\*([^*]+)\*/g, "$1"), base));
  }
  return out;
}

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

function cell(text: string, width: number, opts: { head?: boolean; label?: boolean; dense?: boolean } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: opts.head ? { type: ShadingType.CLEAR, color: "auto", fill: NAVY } : opts.label ? { type: ShadingType.CLEAR, color: "auto", fill: PAPER } : undefined,
    margins: opts.dense ? { top: 50, bottom: 50, left: 60, right: 60 } : { top: 70, bottom: 70, left: 110, right: 110 },
    borders: { top: border, bottom: border, left: border, right: border },
    children: [new Paragraph({ spacing: { after: 0, line: 260 }, children: inline(text, { size: opts.dense ? 14 : 17, color: opts.head ? "FFFFFF" : opts.label ? NAVY : INK, bold: opts.head || opts.label }) })],
  });
}

function table(rows: string[][]) {
  const cols = Math.max(...rows.map((r) => r.length));
  const dense = cols >= 8;
  // Columns sized to their content: each column is at least as wide as its longest word,
  // and the remaining width is shared by typical text length.
  const plain = (t: string) => t.replace(/\*\*/g, "");
  const floor = Array.from({ length: cols }, (_, c) =>
    Math.max(dense ? 420 : 600, ...rows.map((r) => plain(r[c] ?? "")).flatMap((t) => t.split(/\s+/)).map((w) => w.length * (dense ? 88 : 108) + (dense ? 140 : 260))),
  );
  const avg = Array.from({ length: cols }, (_, c) => Math.max(3, Math.min(70, rows.reduce((n, r) => n + plain(r[c] ?? "").length, 0) / rows.length)));
  const floorSum = floor.reduce((x, y) => x + y, 0);
  let widths: number[];
  if (floorSum >= CONTENT_W) widths = floor.map((f) => Math.floor((f / floorSum) * CONTENT_W));
  else {
    const spare = CONTENT_W - floorSum;
    const avgSum = avg.reduce((x, y) => x + y, 0);
    widths = floor.map((f, c) => Math.floor(f + (avg[c] / avgSum) * spare));
  }
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, cantSplit: true, children: Array.from({ length: cols }, (_, c) => cell(r[c] ?? "", widths[c], { head: i === 0, dense })) })),
  });
}

function controlTable(meta: ExportMeta) {
  const rows: [string, string][] = [
    ["Reference", meta.ref],
    ["Version", meta.version],
    ["Status", meta.status.replace(/_/g, " ")],
    ["Classification", meta.classification],
    ["Folder", meta.folder || "—"],
    ["Collection", meta.category],
    ["Owner", `${meta.owner} · ${meta.department}`],
    ["Approval authority", meta.approvalAuthority || "[Approval authority]"],
    ["Effective date", meta.effectiveDate ? (/^\d{4}-\d{2}-\d{2}$/.test(meta.effectiveDate) ? longDay(Date.parse(`${meta.effectiveDate}T00:00:00+03:00`)) : meta.effectiveDate) : "[Effective date]"],
    ["Review date", meta.reviewDate || "[Review date]"],
  ];
  const half = Math.floor(CONTENT_W / 2);
  const pairs: TableRow[] = [];
  for (let i = 0; i < rows.length; i += 2) {
    const a = rows[i];
    const b = rows[i + 1];
    pairs.push(
      new TableRow({
        children: [
          cell(a[0], Math.floor(half * 0.42), { label: true }),
          cell(a[1], Math.floor(half * 0.58)),
          cell(b ? b[0] : "", Math.floor(half * 0.42), { label: Boolean(b) }),
          cell(b ? b[1] : "", Math.floor(half * 0.58)),
        ],
      }),
    );
  }
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: [Math.floor(half * 0.42), Math.floor(half * 0.58), Math.floor(half * 0.42), Math.floor(half * 0.58)], rows: pairs });
}

/** Markdown (as stored in the Hub) to Word paragraphs and tables. */
export function markdownToBlocks(markdown: string) {
  const out: (Paragraph | Table)[] = [];
  const lines = markdown.replace(/\r/g, "").split("\n");
  let i = 0;
  let firstH1 = true;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    if (t.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const r = lines[i].trim();
        if (!/^\|\s*:?-{2,}/.test(r)) rows.push(r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        i++;
      }
      if (rows.length) out.push(table(rows), new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(t);
    if (h) {
      const level = h[1].length;
      if (level === 1 && firstH1) { firstH1 = false; i++; continue; } // the title is printed above
      out.push(new Paragraph({ heading: level <= 2 ? "Heading1" : "Heading2", keepNext: true, children: inline(h[2]) }));
      i++;
      continue;
    }
    const check = /^[-*]\s+\[( |x)\]\s+(.*)$/i.exec(t);
    if (check) {
      out.push(new Paragraph({ spacing: { after: 70, line: 290 }, indent: { left: 360, hanging: 300 }, children: [run(check[1].trim() ? "☑  " : "☐  ", { color: NAVY }), ...inline(check[2])] }));
      i++;
      continue;
    }
    const bullet = /^(\s*)[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      out.push(new Paragraph({ numbering: { reference: "bullets", level: bullet[1].length >= 2 ? 1 : 0 }, spacing: { after: 70, line: 290 }, children: inline(bullet[2]) }));
      i++;
      continue;
    }
    const num = /^(\s*)\d+[.)]\s+(.*)$/.exec(line);
    if (num) {
      out.push(new Paragraph({ numbering: { reference: "numbers", level: num[1].length >= 2 ? 1 : 0 }, spacing: { after: 80, line: 290 }, children: inline(num[2]) }));
      i++;
      continue;
    }
    if (t.startsWith(">")) {
      out.push(new Paragraph({ indent: { left: 360 }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: GREEN, space: 8 } }, spacing: { after: 120, line: 290 }, children: inline(t.replace(/^>\s?/, ""), { italics: true, color: NAVY }) }));
      i++;
      continue;
    }
    if (/^-{3,}$/.test(t)) {
      out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: GREEN, space: 4 } }, spacing: { after: 160 }, children: [] }));
      i++;
      continue;
    }
    // paragraph: join wrapped lines
    const buf = [t];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#|\||[-*]\s|\d+[.)]\s|>)/.test(lines[i].trim())) buf.push(lines[i].trim()), i++;
    out.push(new Paragraph({ spacing: { after: 140, line: 300 }, children: inline(buf.join(" ")) }));
  }
  return out;
}

async function fetchPng(path: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/** assetBase: where /brand/ images are served from (empty in the browser; the site URL on the server). */
export async function buildBrandedDocx(meta: ExportMeta, markdown: string, opts: { assetBase?: string } = {}): Promise<Blob> {
  const base = (opts.assetBase ?? "").replace(/\/+$/, "");
  const [logo, watermark] = await Promise.all([fetchPng(`${base}/brand/logo-horizontal-navy.png`), fetchPng(`${base}/brand/watermark-centre.png`)]);
  const header = new Header({
    children: [
      new Table({
        width: { size: CONTENT_W, type: WidthType.DXA },
        columnWidths: [CONTENT_W / 2, CONTENT_W / 2],
        borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: CONTENT_W / 2, type: WidthType.DXA },
                borders: { top: none, bottom: none, left: none, right: none },
                children: [
                  new Paragraph({
                    children: [
                      ...(logo ? [new ImageRun({ type: "png", data: logo, transformation: { width: 165, height: 65 }, altText: { title: "Logo", description: "The Gathering & Co.", name: "logo" } })] : [new TextRun({ text: "The Gathering & Co.", font: FONT, bold: true, size: 30, color: NAVY })]),
                      ...(watermark ? [new ImageRun({
                        type: "png",
                        data: watermark,
                        transformation: { width: 480, height: 480 },
                        altText: { title: "Watermark", description: "", name: "watermark" },
                        floating: {
                          horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 1494000 },
                          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 3300000 },
                          wrap: { type: TextWrappingType.NONE },
                          behindDocument: true,
                          allowOverlap: true,
                        },
                      })] : []),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: CONTENT_W / 2, type: WidthType.DXA },
                borders: { top: none, bottom: none, left: none, right: none },
                children: ["The Gathering & Co.", "Nairobi, Kenya", "hello@thegatheringandco.online", "thegatheringandco.online"].map(
                  (t, k) => new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0, line: 250 }, children: [run(t, { size: 15, color: k === 0 ? NAVY : MUTED, bold: k === 0 })] }),
                ),
              }),
            ],
          }),
        ],
      }),
      new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GREEN, space: 6 } }, spacing: { after: 200 }, children: [] }),
    ],
  });
  const footer = new Footer({
    children: [
      new Paragraph({
        shading: { type: ShadingType.CLEAR, color: "auto", fill: NAVY },
        border: { top: { style: BorderStyle.SINGLE, size: 18, color: GREEN, space: 0 } },
        spacing: { before: 0, after: 0 },
        tabStops: [{ type: "right", position: CONTENT_W }],
        children: [
          run(" Good things happen when ", { size: 15, color: "FFFFFF" }),
          run("people come together.", { size: 15, color: GREEN }),
          run(`   ${meta.ref}${meta.title.length > 42 ? "" : ` · ${meta.title}`}`, { size: 14, color: "C9D3DD" }),
          run("\tPage ", { size: 15, color: "FFFFFF" }),
          new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: "FFFFFF" }),
          run(" of ", { size: 15, color: "FFFFFF" }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 15, color: "FFFFFF" }),
          run(" ", { size: 15 }),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: "The Gathering & Co.",
    title: meta.title,
    styles: {
      default: { document: { run: { font: FONT, size: 19, color: INK } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: NAVY }, paragraph: { spacing: { before: 260, after: 110 }, keepNext: true, border: { left: { style: BorderStyle.SINGLE, size: 24, color: GREEN, space: 8 } } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 21, bold: true, color: GREEN_DARK }, paragraph: { spacing: { before: 200, after: 90 }, keepNext: true } },
      ],
    },
    numbering: {
      config: [
        { reference: "bullets", levels: [0, 1].map((level) => ({ level, format: LevelFormat.BULLET, text: level ? "–" : "•", alignment: AlignmentType.LEFT, style: { run: { color: GREEN_DARK }, paragraph: { indent: { left: 360 + level * 360, hanging: 260 } } } })) },
        { reference: "numbers", levels: [0, 1].map((level) => ({ level, format: level ? LevelFormat.LOWER_LETTER : LevelFormat.DECIMAL, text: level ? "%2." : "%1.", alignment: AlignmentType.LEFT, style: { run: { color: NAVY, bold: true }, paragraph: { indent: { left: 400 + level * 380, hanging: 320 } } } })) },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1700, bottom: 1300, left: MARGIN, right: MARGIN, header: 500, footer: 400 } } },
        headers: { default: header },
        footers: { default: footer },
        children: [
          new Paragraph({ spacing: { after: 60 }, children: [run(meta.category.toUpperCase(), { size: 16, bold: true, color: GREEN_DARK, characterSpacing: 40 })] }),
          new Paragraph({ spacing: { after: 220 }, children: [run(meta.title, { size: 36, bold: true, color: NAVY })] }),
          controlTable(meta),
          new Paragraph({ spacing: { after: 200 }, children: [] }),
          ...markdownToBlocks(markdown),
          ...signOffBlock(meta),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}

export async function downloadBrandedDocx(meta: ExportMeta, markdown: string) {
  const blob = await buildBrandedDocx(meta, markdown);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${meta.ref} ${meta.title} v${meta.version}.docx`.replace(/[\\/:*?"<>|]+/g, "-");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
