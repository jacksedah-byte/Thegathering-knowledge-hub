import { v } from "convex/values";
import { action, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { canReadDocument, getViewer } from "./access";

/**
 * The assistant has two parts:
 * - `retrieve` (internal query) reads the hub: the document library, the
 *   knowledge base, the contract register and the systems register. It applies
 *   the same document-level access rules as the library itself.
 * - `ask` (action) hands those records to Gemini, which writes a short answer
 *   from them only, with a citation for each claim. If the model or its key is
 *   not available, the action returns the plain retrieval answer instead.
 */

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are",
  "was", "were", "what", "which", "who", "how", "when", "where", "why", "do",
  "does", "did", "we", "our", "us", "i", "you", "your", "it", "its", "this",
  "that", "these", "those", "with", "from", "by", "at", "as", "be", "been",
  "can", "could", "should", "would", "must", "have", "has", "had", "not", "any",
  "there", "their", "them", "about", "into", "if", "then", "than", "so", "also",
]);

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function clean(text: string) {
  return text
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function snippet(content: string, terms: string[]) {
  const plain = clean(content);
  if (!plain) return "";
  const sentences = plain.split(/(?<=[.!?])\s+/);
  const hit = sentences.find((s) =>
    terms.some((t) => s.toLowerCase().includes(t)),
  );
  const chosen = hit ?? plain;
  return chosen.length > 320 ? `${chosen.slice(0, 317)}…` : chosen;
}

/** The part of a record around the first matched word, for the model to read. */
function excerpt(content: string, terms: string[], limit = 1500) {
  const plain = clean(content);
  if (!plain) return "";
  const lower = plain.toLowerCase();
  let at = -1;
  for (const term of terms) {
    const found = lower.indexOf(term);
    if (found >= 0 && (at < 0 || found < at)) at = found;
  }
  const start = at > 180 ? at - 180 : 0;
  const body = plain.slice(start, start + limit);
  return start > 0 ? `…${body}` : body;
}

type RecordType = "document" | "knowledge" | "register";

type RetrievalStatus =
  | "ok"
  | "signed_out"
  | "partner"
  | "empty"
  | "too_general"
  | "no_match";

type Retrieved = {
  id: string;
  type: RecordType;
  title: string;
  reference: string;
  status: string;
  classification: string;
  link: string;
  score: number;
  snippet: string;
  excerpt: string;
  draft: boolean;
};

/** What `retrieve` returns. The types are declared so the action and the module stay readable to TypeScript. */
type RetrievalResult = {
  status: RetrievalStatus;
  role: string;
  department: string;
  fallback: string;
  records: Retrieved[];
};

type AssistantSource = {
  id: string;
  type: RecordType;
  title: string;
  reference: string;
  status: string;
  classification: string;
  link: string;
  snippet: string;
  draft: boolean;
};

type AssistantAnswer = {
  answer: string;
  sources: AssistantSource[];
  mode: "gemini" | "retrieval";
};

const NO_RECORD_ANSWER =
  "The institutional repository does not contain a record that answers this question. Nothing has been invented to fill the gap. You can search the document library, browse the knowledge base, or submit a request to the records administrator if the record should exist.";

export const retrieve = internalQuery({
  args: { question: v.string() },
  handler: async (ctx, args): Promise<RetrievalResult> => {
    const viewer = await getViewer(ctx);
    if (!viewer) {
      return {
        status: "signed_out" as const,
        role: "",
        department: "",
        fallback: "Sign in to use the institutional knowledge assistant. Retrieval is limited to records your role is authorised to read.",
        records: [] as Retrieved[],
      };
    }

    if (viewer.role === "partner") {
      return {
        status: "partner" as const,
        role: viewer.role,
        department: viewer.department,
        fallback:
          "The institutional repository is not available to external partner accounts. Request the specific documents you need from your organisation contact; approved sharing is handled by an administrator.",
        records: [] as Retrieved[],
      };
    }

    const question = args.question.trim();
    if (!question) {
      return {
        status: "empty" as const,
        role: viewer.role,
        department: viewer.department,
        fallback: "Ask a question about the institutional repository.",
        records: [] as Retrieved[],
      };
    }

    const terms = tokenize(question);
    if (terms.length === 0) {
      return {
        status: "too_general" as const,
        role: viewer.role,
        department: viewer.department,
        fallback:
          "That question is too general to retrieve a specific record. Try naming the document, policy, event or process you need.",
        records: [] as Retrieved[],
      };
    }

    const docs = await ctx.db.query("documents").take(600);
    const articles = await ctx.db.query("knowledgeArticles").collect();
    const contracts = await ctx.db.query("contracts").collect();
    const systems = await ctx.db.query("systems").collect();

    const records: Retrieved[] = [];

    for (const doc of docs) {
      if (!canReadDocument(viewer, doc, viewer.policy)) continue;
      if (doc.status === "archived") continue;
      const title = doc.title.toLowerCase();
      const description = doc.description.toLowerCase();
      const tags = doc.tags.join(" ").toLowerCase();
      const body = `${doc.content ?? ""} ${doc.fileText ?? ""}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 8;
        if (tags.includes(term)) score += 5;
        if (description.includes(term)) score += 3;
        if (body.includes(term)) score += 2;
      }
      if (doc.category === "policies") score += 2;
      if (doc.status === "published") score += 2;
      else if (doc.status === "approved") score += 1;
      if (score <= 0) continue;
      const text = `${doc.content ?? ""} ${doc.fileText ?? ""}`.trim() || doc.description;
      records.push({
        id: doc._id,
        type: "document",
        title: doc.title,
        reference: doc.ref,
        status: doc.status,
        classification: doc.classification,
        link: `/documents/${doc._id}`,
        score,
        snippet: snippet(text, terms),
        excerpt: excerpt(text, terms),
        draft: doc.status !== "published",
      });
    }

    for (const article of articles) {
      const title = article.title.toLowerCase();
      const body = article.body.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (title.includes(term)) score += 6;
        if (article.summary.toLowerCase().includes(term)) score += 3;
        if (body.includes(term)) score += 2;
      }
      if (score <= 0) continue;
      records.push({
        id: article._id,
        type: "knowledge",
        title: article.title,
        reference: "Knowledge Base",
        status: article.status,
        classification: "internal",
        link: `/knowledge?article=${article.slug}`,
        score,
        snippet: snippet(article.body, terms),
        excerpt: excerpt(`${article.summary}\n${article.body}`, terms),
        draft: article.status.toLowerCase() === "draft",
      });
    }

    for (const system of systems) {
      const text = `${system.name}. ${system.purpose} Capabilities: ${system.capabilities.join(
        ", ",
      )}. Intended users: ${system.intendedUsers}. Access level: ${
        system.accessLevel
      }. Administrator: ${system.administrator}. Status: ${system.status}. Documentation: ${
        system.documentation
      }`;
      const lower = text.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (system.name.toLowerCase().includes(term)) score += 8;
        if (lower.includes(term)) score += 2;
      }
      if (score <= 0) continue;
      records.push({
        id: system._id,
        type: "register",
        title: system.name,
        reference: "Systems register",
        status: "register",
        classification: "internal",
        link: "/knowledge",
        score,
        snippet: snippet(text, terms),
        excerpt: excerpt(text, terms),
        draft: false,
      });
    }

    const asksExpiry = terms.some((t) =>
      ["expiry", "expiring", "expires", "renewal", "agreement", "contract", "terminate"].includes(t),
    );
    if (
      asksExpiry &&
      ["admin", "ceo", "ops", "lead", "manager", "partnerships"].includes(viewer.role)
    ) {
      const now = Date.now();
      for (const c of contracts) {
        const expiry = c.expiryDate ? new Date(c.expiryDate).getTime() : null;
        const days = expiry ? Math.ceil((expiry - now) / 86_400_000) : null;
        const text = `${c.title} ${c.type} ${c.counterparty} ${c.status} ${
          c.expiryDate ?? ""
        }`.toLowerCase();
        if (!terms.some((t) => text.includes(t)) && days === null) continue;
        records.push({
          id: c._id,
          type: "register",
          title: c.title,
          reference: c.ref,
          status: c.status,
          classification: c.classification,
          link: "/contracts",
          score: 6,
          snippet:
            days === null
              ? `${c.counterparty} · ${c.type}. No expiry date recorded.`
              : `${c.counterparty} · ${c.type}. Expiry ${c.expiryDate} (${days} days). Signature status: ${c.signatureStatus}.`,
          excerpt: excerpt(text, terms),
          draft: !c.signatureStatus.toLowerCase().includes("signed"),
        });
      }
    }

    records.sort((a, b) => b.score - a.score);
    const top = records.slice(0, 5);

    if (top.length === 0) {
      return {
        status: "no_match" as const,
        role: viewer.role,
        department: viewer.department,
        fallback: NO_RECORD_ANSWER,
        records: [] as Retrieved[],
      };
    }

    const draftTitles = top.filter((c) => c.draft).map((c) => c.title);
    const citations = top
      .map(
        (c, i) =>
          `${i + 1}. **${c.title}** — ${c.reference} · ${c.status.replace(/_/g, " ")} · ${c.classification}\n${c.snippet}`,
      )
      .join("\n\n");
    const caveat = draftTitles.length
      ? `\n\nNote: ${draftTitles.join(", ")} ${draftTitles.length === 1 ? "is" : "are"} not approved. Treat the content as a working draft, not settled policy.`
      : "";

    return {
      status: "ok" as const,
      role: viewer.role,
      department: viewer.department,
      fallback: `Retrieved from the institutional repository. The most relevant records are listed below. The assistant only uses records your role may read, and does not decide, approve or interpret agreements on the organisation's behalf.\n\n${citations}${caveat}`,
      records: top,
    };
  },
});

/** Gemini models to try, in order. Set GEMINI_MODEL on the deployment to change the first one. */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const BACKUP_MODELS = ["gemini-3.5-flash", "gemini-2.5-flash-lite"];

function apiKey() {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ""
  ).trim();
}

function systemPrompt(role: string, department: string) {
  const who = department ? `${role}, ${department}` : role;
  return `You are the institutional knowledge assistant for The Gathering & Co., an events and brand company. The person asking is signed in as: ${who}.

Rules:
1. Answer only from the RECORDS below. Do not use outside knowledge. Do not invent names, figures, dates, policy, prices or process.
2. Cite the record title and reference after each claim, in square brackets, for example [Expense Claims Policy — TGCO/POL/FIN/01].
3. If the records do not answer the question, say that the repository does not contain the answer and name the closest record. Never fill the gap.
4. If a record is a draft or is not approved, say so and do not present it as settled policy.
5. Never approve a document, make a management decision, or treat an unsigned agreement as binding.
6. Use only the details in the records. Do not describe restricted material that is not shown to you.
7. Write in plain English: short sentences, active voice, no jargon. Keep the answer under 180 words. Use a short list or a heading only when it helps.
8. Do not offer actions you cannot take. Point the reader to the record, or to the records administrator, when the question needs a person.`;
}

function userPrompt(question: string, records: Retrieved[]) {
  const body = records
    .map(
      (record, index) =>
        `RECORD ${index + 1}\nTitle: ${record.title}\nReference: ${record.reference}\nType: ${record.type}\nStatus: ${record.status.replace(/_/g, " ")}\nClassification: ${record.classification}\nOpen: ${record.link}\nContent: ${record.excerpt || record.snippet}`,
    )
    .join("\n\n");

  return `Question: ${question}\n\nRECORDS\n\n${body}`;
}

async function generate(question: string, viewer: { role: string; department: string }, records: Retrieved[]) {
  const key = apiKey();
  if (!key) return null;

  const preferred = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const models = [preferred, ...BACKUP_MODELS].filter(
    (model, index, all) => model && all.indexOf(model) === index,
  );

  for (const model of models) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt(viewer.role, viewer.department) }] },
          contents: [{ role: "user", parts: [{ text: userPrompt(question, records) }] }],
          generationConfig: {
            temperature: 0.2,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
        }),
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Gemini call failed", model, response.status, detail.slice(0, 500));
      // A model the key cannot use is worth a retry with the next one.
      if (response.status === 404 || response.status === 403) continue;
      return null;
    }

    const answer = await readAnswer(response);
    if (answer) return answer;
    return null;
  }

  return null;
}

async function readAnswer(response: Response) {

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (data.promptFeedback?.blockReason) return null;

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();
  return text || null;
}

export const ask = action({
  args: { question: v.string() },
  handler: async (ctx, args): Promise<AssistantAnswer> => {
    const retrieved: RetrievalResult = await ctx.runQuery(
      internal.assistant.retrieve,
      { question: args.question },
    );

    const sources = retrieved.records.map((record) => ({
      id: record.id,
      type: record.type,
      title: record.title,
      reference: record.reference,
      status: record.status,
      classification: record.classification,
      link: record.link,
      snippet: record.snippet,
      draft: record.draft,
    }));

    if (retrieved.status !== "ok") {
      return { answer: retrieved.fallback, sources, mode: "retrieval" as const };
    }

    const answer = await generate(
      args.question.trim(),
      { role: retrieved.role, department: retrieved.department },
      retrieved.records,
    ).catch((error) => {
      console.error("Assistant generation failed", error);
      return null;
    });

    if (!answer) {
      return { answer: retrieved.fallback, sources, mode: "retrieval" as const };
    }

    return { answer, sources, mode: "gemini" as const };
  },
});
