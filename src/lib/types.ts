import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";

export type DocumentItem = FunctionReturnType<
  typeof api.documents.list
>[number];
export type DocumentDetail = NonNullable<
  FunctionReturnType<typeof api.documents.get>
>;
export type DocumentVersion = DocumentDetail["versions"][number];
export type Stats = NonNullable<FunctionReturnType<typeof api.documents.stats>>;
export type TaskItem = FunctionReturnType<typeof api.documents.myTasks>[number];
export type ActivityItem = FunctionReturnType<
  typeof api.documents.activity
>[number];
export type MyAcknowledgement = FunctionReturnType<
  typeof api.documents.myAcknowledgements
>[number];
export type ProjectItem = FunctionReturnType<typeof api.projects.list>[number];
export type ProjectDetail = NonNullable<
  FunctionReturnType<typeof api.projects.get>
>;
export type ContractItem = FunctionReturnType<
  typeof api.contracts.list
>["items"][number];
export type TemplateItem = FunctionReturnType<
  typeof api.knowledge.templates
>[number];
export type TemplateDetail = NonNullable<
  FunctionReturnType<typeof api.knowledge.template>
>;
export type ArticleItem = FunctionReturnType<
  typeof api.knowledge.articles
>[number];
export type KnowledgeArticle = NonNullable<
  FunctionReturnType<typeof api.knowledge.article>
>;
export type SystemItem = FunctionReturnType<
  typeof api.knowledge.systems
>[number];
export type PositionItem = FunctionReturnType<
  typeof api.knowledge.positions
>[number];
export type RetentionItem = FunctionReturnType<
  typeof api.knowledge.retentionRules
>[number];
export type EngagementItem = FunctionReturnType<
  typeof api.knowledge.engagements
>[number];
export type AnnouncementItem = FunctionReturnType<
  typeof api.knowledge.announcements
>[number];
export type NotificationItem = FunctionReturnType<
  typeof api.notifications.list
>[number];
export type AdminOverview = NonNullable<
  FunctionReturnType<typeof api.admin.overview>
>;
export type AuditItem = FunctionReturnType<
  typeof api.admin.auditLogs
>[number];
export type AccessRequestItem = FunctionReturnType<
  typeof api.admin.accessRequests
>[number];
export type MemberItem = FunctionReturnType<
  typeof api.accounts.directory
>[number];
export type AssistantResult = FunctionReturnType<typeof api.assistant.ask>;
