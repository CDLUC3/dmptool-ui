import { PlanStatus, PlanVisibility } from "@/generated/graphql";
import { OrgPlanRow } from "../orgPlans";
import { updatePlanFeaturedStub, withStubbedPlanFields } from "../orgPlansTempStub";

const row = (overrides: Partial<OrgPlanRow>): OrgPlanRow => ({
  id: 1,
  title: "Plan",
  projectId: 1,
  projectTitle: "Project",
  templateTitle: "",
  owner: "Owner",
  status: PlanStatus.Draft,
  visibility: PlanVisibility.Private,
  isPublished: false,
  featured: false,
  feedbackRequested: false,
  dmpId: null,
  modifiedTime: 0,
  ...overrides,
});

describe("withStubbedPlanFields", () => {
  it("features only the first published, public plan", () => {
    const stubbed = withStubbedPlanFields([
      row({ id: 1, isPublished: true, visibility: PlanVisibility.Organizational }),
      row({ id: 2, isPublished: true, visibility: PlanVisibility.Public }),
      row({ id: 4, isPublished: true, visibility: PlanVisibility.Public }),
    ]);
    expect(stubbed.map((plan) => plan.featured)).toEqual([false, true, false]);
  });

  it("keeps a template title from the API and fakes one when it is missing", () => {
    const [fromApi, faked] = withStubbedPlanFields([
      row({ id: 1, templateTitle: "Real template" }),
      row({ id: 2 }),
    ]);
    expect(fromApi.templateTitle).toBe("Real template");
    expect(faked.templateTitle).toBe("DOE Office of Science");
  });

  it("requests feedback on some unpublished plans", () => {
    const stubbed = withStubbedPlanFields([
      row({ id: 3 }),
      row({ id: 4 }),
      row({ id: 6, isPublished: true }),
      row({ id: 7, isPublished: true, visibility: PlanVisibility.Public }),
    ]);
    expect(stubbed.map((plan) => plan.feedbackRequested)).toEqual([true, false, false, false]);
  });

  it("makes the two most recently updated plans featurable when no plan is published and public", () => {
    const stubbed = withStubbedPlanFields([
      row({ id: 1, modifiedTime: 100 }),
      row({ id: 2, modifiedTime: 300, status: PlanStatus.Complete }),
      row({ id: 3, modifiedTime: 200, isPublished: true, visibility: PlanVisibility.Organizational }),
    ]);
    expect(stubbed.map(({ id, isPublished, visibility, featured }) => ({ id, isPublished, visibility, featured })))
      .toEqual([
        { id: 1, isPublished: false, visibility: PlanVisibility.Private, featured: false },
        { id: 2, isPublished: true, visibility: PlanVisibility.Public, featured: true },
        { id: 3, isPublished: true, visibility: PlanVisibility.Public, featured: false },
      ]);
  });

  it("leaves real published, public plans alone", () => {
    const stubbed = withStubbedPlanFields([
      row({ id: 1, modifiedTime: 300 }),
      row({ id: 2, modifiedTime: 100, isPublished: true, visibility: PlanVisibility.Public }),
    ]);
    expect(stubbed.map((plan) => plan.isPublished)).toEqual([false, true]);
  });
});

describe("updatePlanFeaturedStub", () => {
  it("returns the mutation's result without saving anything", async () => {
    await expect(updatePlanFeaturedStub({ variables: { planId: 7, featured: true } })).resolves.toEqual({
      data: {
        updatePlan: {
          __typename: "Plan",
          id: 7,
          featured: true,
          errors: { __typename: "PlanErrors", general: null, featured: null },
        },
      },
    });
  });
});
