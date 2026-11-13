import { v } from "convex/values";
import { query } from "./_generated/server";
import { canReadDocument, getViewer } from "./access";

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

export const ask = query({
  args: { question: v.string() },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) {
      return {
        answer:
          "Sign in to use the institutional knowledge assistant. Retrieval is limited to records your role is authorised to read.",
        sources: [],
      };
    }

    if (viewer.role === "partner") {
      return {
        answer:
          "The institutional repository is not available to external partner accounts. Request the specific documents you need from your organisation contact; approved sharing is handled by an administrator.",
        sources: [],
      };
    }

    const question = args.question.trim();
    if (!question) {
      return { answer: "Ask a question about the institutional repository.", sources: [] };
    }
    const terms = tokenize(question);
    if (terms.length === 0) {
      return {
        answer:
          "That question is too general to retrieve a specific record. Try naming the document, policy, event or process you need.",
        sources: [],
      };
    }

    const docs = await ctx.db.query("documents").take(600);
    const articles = await ctx.db.query("knowledgeArticles").collect();
    const contracts = await ctx.db.query("contracts").collect();

    type Candidate = {
      id: string;
      type: "document" | "knowledge" | "register";
      title: string;
      reference: string;
      status: string;
      classification: string;
      link: string;
      score: number;
      snippet: string;
      draft: boolean;
    };

    const candidates: Candidate[] = [];

    for (const doc of docs) {
      if (!canReadDocument(viewer.role, doc, viewer.policy)) continue;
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
      candidates.push({
        id: doc._id,
        type: "document",
        title: doc.title,
        reference: doc.ref,
        status: doc.status,
        classification: doc.classification,
        link: `/documents/${doc._id}`,
        score,
        snippet: snippet(`${doc.content ?? ""} ${doc.fileText ?? ""}`.trim() || doc.description, terms),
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
      candidates.push({
        id: article._id,
        type: "knowledge",
        title: article.title,
        reference: "Knowledge Base",
        status: article.status,
        classification: "internal",
        link: `/knowledge?article=${article.slug}`,
        score,
        snippet: snippet(article.body, terms),
        draft: article.status.toLowerCase() === "draft",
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
        candidates.push({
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
          draft: !c.signatureStatus.toLowerCase().includes("signed"),
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    const top = candidates.slice(0, 5);

    if (top.length === 0) {
      return {
        answer:
          "The institutional repository does not contain a record that answers this question. Nothing has been invented to fill the gap. You can search the document library, browse the knowledge base, or submit a request to the records administrator if the record should exist.",
        sources: [],
      };
    }

    const sources = top.map((c) => ({
      id: c.id,
      type: c.type,
      title: c.title,
      reference: c.reference,
      status: c.status,
      classification: c.classification,
      link: c.link,
      snippet: c.snippet,
      draft: c.draft,
    }));

    const draftTitles = top.filter((c) => c.draft).map((c) => c.title);
    const intro =
      "Retrieved from the institutional repository. The most relevant records are listed below. The assistant only uses records your role may read, and does not decide, approve or interpret agreements on the organisation's behalf.";
    const citations = top
      .map(
        (c, i) =>
          `${i + 1}. **${c.title}** — ${c.reference} · ${c.status.replace(/_/g, " ")} · ${c.classification}\n${c.snippet}`,
      )
      .join("\n\n");
    const caveat = draftTitles.length
      ? `\n\nNote: ${draftTitles.join(", ")} ${draftTitles.length === 1 ? "is" : "are"} not approved. Treat the content as a working draft, not settled policy.`
      : "";

    return { answer: `${intro}\n\n${citations}${caveat}`, sources };
  },
});
