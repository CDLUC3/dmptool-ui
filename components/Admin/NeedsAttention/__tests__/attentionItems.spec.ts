import { AdminNotificationType, TemplateCustomizationMigrationStatus } from "@/generated/graphql";
import {
  AttentionItem,
  CustomizationNeedingReview,
  FeedbackRequestNotification,
  feedbackRequestItems,
  latestAttentionItems,
  templateUpdateItems,
} from "../attentionItems";

const request = (overrides: Partial<FeedbackRequestNotification>): FeedbackRequestNotification => ({
  id: 1,
  notificationType: AdminNotificationType.FeedbackRequested,
  created: "1785236348000",
  createdBy: { id: 9, givenName: "Priya", surName: "Raman" },
  plan: { id: 30, title: "Kelp plan", project: { id: 20 } },
  feedback: { id: 70, requested: "1785000000000", completed: null },
  ...overrides,
});

const customization = (overrides: Partial<CustomizationNeedingReview>): CustomizationNeedingReview => ({
  customizationId: 50,
  customizationMigrationStatus: TemplateCustomizationMigrationStatus.Stale,
  customizationLastCustomized: "2026-12-01 10:00:00",
  versionedTemplateName: "NSF-GEN: Generic",
  versionedTemplateAffiliationName: "National Science Foundation",
  ...overrides,
});

describe("feedbackRequestItems", () => {
  it("lists open feedback requests, linking the title to the plan and Review to its feedback", () => {
    expect(feedbackRequestItems([request({})])).toEqual([{
      key: "feedback-70",
      kind: "feedbackRequest",
      title: "Kelp plan",
      titleHref: "/projects/20/dmp/30",
      reviewHref: "/projects/20/dmp/30/feedback",
      from: "Priya Raman",
      date: 1785000000000,
    }]);
  });

  it("leaves out completed requests, other notification types and notifications without a plan", () => {
    expect(feedbackRequestItems([
      request({ feedback: { id: 70, requested: "1785000000000", completed: "1785100000000" } }),
      request({ notificationType: AdminNotificationType.TemplateCreated }),
      request({ notificationType: AdminNotificationType.TemplateCustomizationChanged }),
      request({ plan: null }),
    ])).toEqual([]);
  });

  it("lists each request once, even when several admins were notified", () => {
    const items = feedbackRequestItems([request({ id: 1 }), request({ id: 2 }), request({ id: 3, feedback: null })]);
    expect(items.map((item) => item.key)).toEqual(["feedback-70", "feedback-plan-30"]);
  });

  it("falls back to the notification date and handles missing names and projects", () => {
    const [item] = feedbackRequestItems([request({
      feedback: null,
      createdBy: { id: 9, givenName: "Priya", surName: null },
      plan: { id: 30, title: null, project: null },
    })]);
    expect(item).toMatchObject({ title: "", titleHref: null, reviewHref: null, from: "Priya", date: 1785236348000 });
  });
});

describe("templateUpdateItems", () => {
  it("lists customizations whose funder template has a new version, linking to the customization", () => {
    expect(templateUpdateItems([customization({})])).toEqual([{
      key: "customization-50",
      kind: "templateUpdate",
      title: "NSF-GEN: Generic",
      titleHref: "/template/customizations/50",
      reviewHref: "/template/customizations/50",
      from: "National Science Foundation",
      date: Date.UTC(2026, 11, 1, 10),
    }]);
  });

  it("leaves out orphaned and up-to-date customizations and ones without an id", () => {
    expect(templateUpdateItems([
      customization({ customizationMigrationStatus: TemplateCustomizationMigrationStatus.Orphaned }),
      customization({ customizationMigrationStatus: TemplateCustomizationMigrationStatus.Ok }),
      customization({ customizationId: null }),
    ])).toEqual([]);
  });

  it("copes with missing names and unusable dates", () => {
    const [item] = templateUpdateItems([customization({
      versionedTemplateName: undefined,
      versionedTemplateAffiliationName: undefined,
      customizationLastCustomized: "not a date",
    })]);
    expect(item).toMatchObject({ title: "", from: "", date: 0 });
  });
});

describe("latestAttentionItems", () => {
  const item = (key: string, date: number): AttentionItem => ({
    key, kind: "feedbackRequest", title: key, titleHref: null, reviewHref: null, from: "", date,
  });

  it("sorts newest first and keeps the first five", () => {
    const items = Array.from({ length: 12 }, (_, i) => item(`item-${String(i).padStart(2, "0")}`, i * 1000));
    const latest = latestAttentionItems(items);
    expect(latest).toHaveLength(5);
    expect(latest[0].key).toBe("item-11");
    expect(latest[4].key).toBe("item-07");
  });

  it("orders items with the same date by key, and takes a custom limit", () => {
    expect(latestAttentionItems([item("b", 5), item("a", 5), item("c", 1)], 2).map((i) => i.key)).toEqual(["a", "b"]);
  });
});
