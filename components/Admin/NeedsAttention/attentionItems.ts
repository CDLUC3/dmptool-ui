import {
  AdminFeedbackRequestNotificationsQuery,
  AdminNotificationType,
  TemplateCustomizationMigrationStatus,
  TemplateCustomizationsNeedingReviewQuery,
} from "@/generated/graphql";
import { routePath } from "@/utils/routes";
import { parseTimestamp } from "@/utils/dateUtils";

export type AttentionKind = "feedbackRequest" | "templateUpdate";

export interface AttentionItem {
  key: string;
  kind: AttentionKind;
  title: string;
  titleHref: string | null;
  reviewHref: string | null;
  from: string;
  // Milliseconds since the epoch, or 0 when the API sent no usable date
  date: number;
}

export type FeedbackRequestNotification = NonNullable<
  AdminFeedbackRequestNotificationsQuery["adminNotifications"]
>["items"][number];

export type CustomizationNeedingReview = NonNullable<
  NonNullable<NonNullable<TemplateCustomizationsNeedingReviewQuery["customizableTemplates"]>["items"]>[number]
>;

export const ATTENTION_LIMIT = 5;

const toTime = (value: string | null | undefined): number => (value ? parseTimestamp(value).getTime() || 0 : 0);

// TODO(api): drop the filtering and de-duplication once there's an open feedback requests query (#657 Gap 9).
// Every admin gets their own copy of a request's notification, and super admins see them all
export const feedbackRequestItems = (notifications: FeedbackRequestNotification[]): AttentionItem[] => {
  const items = new Map<string, AttentionItem>();
  for (const notification of notifications) {
    const { plan, feedback, createdBy } = notification;
    if (notification.notificationType !== AdminNotificationType.FeedbackRequested) continue;
    if (feedback?.completed || plan?.id == null) continue;

    const key = `feedback-${feedback?.id ?? `plan-${plan.id}`}`;
    if (items.has(key)) continue;

    const projectId = plan.project?.id;
    items.set(key, {
      key,
      kind: "feedbackRequest",
      title: plan.title ?? "",
      titleHref: projectId != null ? routePath("projects.dmp.show", { projectId, dmpId: plan.id }) : null,
      reviewHref: projectId != null ? routePath("projects.dmp.feedback", { projectId, dmpId: plan.id }) : null,
      from: [createdBy?.givenName, createdBy?.surName].filter(Boolean).join(" "),
      date: toTime(feedback?.requested ?? notification.created),
    });
  }
  return Array.from(items.values());
};

// STALE: the funder has published a newer version that the org hasn't reviewed yet
export const templateUpdateItems = (customizations: CustomizationNeedingReview[]): AttentionItem[] =>
  customizations.flatMap((customization): AttentionItem[] => {
    const id = customization.customizationId;
    if (customization.customizationMigrationStatus !== TemplateCustomizationMigrationStatus.Stale || id == null) {
      return [];
    }
    const href = routePath("template.customize", { templateCustomizationId: id });
    return [{
      key: `customization-${id}`,
      kind: "templateUpdate",
      title: customization.versionedTemplateName ?? "",
      titleHref: href,
      reviewHref: href,
      from: customization.versionedTemplateAffiliationName ?? "",
      // TODO(api): approximate. Set when the customization is marked STALE, i.e. when the funder publishes, but
      // editing the customization moves it. Use the funder's publish date once the API sends it (#657 Gap 10)
      date: toTime(customization.customizationLastCustomized),
    }];
  });

export const latestAttentionItems = (items: AttentionItem[], limit = ATTENTION_LIMIT): AttentionItem[] =>
  [...items].sort((a, b) => b.date - a.date || a.key.localeCompare(b.key)).slice(0, limit);
