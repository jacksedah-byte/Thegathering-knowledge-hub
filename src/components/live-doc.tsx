import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { DocMarkdown } from "@/lib/doc-markdown";
import { applyOrgFacts } from "@/lib/org-facts";

/** A document as it reads today: the website's current team, contacts and details applied. */
export function LiveDocMarkdown({ content, docRef, className }: { content: string; docRef?: string; className?: string }) {
  const facts = useQuery(api.orgSync.facts);
  return <DocMarkdown content={applyOrgFacts(content, docRef, facts)} className={className} />;
}
