import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { DocMarkdown } from "@/lib/doc-markdown";
import { applyOrgFacts } from "@/lib/org-facts";
import { applySignOff, type SignOffFacts } from "@/lib/sign-off";

/** A document as it reads today: the website's current team, contacts and details applied. */
export function LiveDocMarkdown({ content, docRef, className, signOff }: { content: string; docRef?: string; className?: string; signOff?: SignOffFacts | null }) {
  const facts = useQuery(api.orgSync.facts);
  return <DocMarkdown content={applySignOff(applyOrgFacts(content, docRef, facts), signOff)} className={className} />;
}
