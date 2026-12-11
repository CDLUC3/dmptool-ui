/**
 * TEMPORARY FAKE DATA (#657). Delete this file once dmptool-apollo-server closes Gaps 1, 3 and 4 in the #657 PR.
 *
 * The API doesn't yet send `featured`, `feedbackStatus` or a filled-in `templateTitle` for the plans in
 * `allProjects`, so they are faked here, and saving Featured is faked so no real plan changes. When no plan
 * is published and public, two are made to look it so the Featured checkbox shows up.
 * Everything that uses this file is marked TEMP-657-STUB. To remove it:
 *   1. Select `featured` and `feedbackStatus` on `plans` in the AllProjects query and run `npm run generate`.
 *   2. In `toOrgPlanRows` (orgPlans.ts), read `featured` and `feedbackStatus === REQUESTED` from the plan.
 *   3. In page.tsx, drop `withStubbedPlanFields` and replace `updatePlanFeaturedStub` with
 *      `const [updatePlanFeatured] = useMutation(UpdatePlanFeaturedDocument)`, which is called the same way.
 *   4. Delete this file, its spec, and the mock of it in __tests__/page.spec.tsx.
 */
import {
  PlanVisibility,
  UpdatePlanFeaturedMutation,
  UpdatePlanFeaturedMutationVariables,
} from "@/generated/graphql";
import { OrgPlanRow, canFeature } from "./orgPlans";

const FAKE_TEMPLATE_TITLES = [
  "NSF-GEN: Generic",
  "NIH-Default DMSP",
  "DOE Office of Science",
  "NASA ROSES Open Science",
  "UC institutional DMP",
];

// Local data rarely has a published, public plan, so when there is none the two most recently updated
// plans are shown as published and public, so the Featured checkbox can be tried out
const FAKE_FEATURABLE_COUNT = 2;

const withFakeFeaturablePlans = (rows: OrgPlanRow[]): OrgPlanRow[] => {
  if (rows.some(canFeature)) return rows;
  const fakeIds = new Set(
    [...rows]
      .sort((a, b) => b.modifiedTime - a.modifiedTime || a.id - b.id)
      .slice(0, FAKE_FEATURABLE_COUNT)
      .map((row) => row.id)
  );
  return rows.map((row) =>
    fakeIds.has(row.id) ? { ...row, isPublished: true, visibility: PlanVisibility.Public } : row
  );
};

// Only the first plan that is published and public is treated as featured
export const withStubbedPlanFields = (apiRows: OrgPlanRow[]): OrgPlanRow[] => {
  const rows = withFakeFeaturablePlans(apiRows);
  const featuredId = rows.find(canFeature)?.id;
  return rows.map((row) => ({
    ...row,
    templateTitle: row.templateTitle || FAKE_TEMPLATE_TITLES[row.id % FAKE_TEMPLATE_TITLES.length],
    featured: row.id === featuredId,
    feedbackRequested: !row.isPublished && row.id % 3 === 0,
  }));
};

// Same call and result shape as the UpdatePlanFeatured mutation function, but nothing is saved
export const updatePlanFeaturedStub = async (
  { variables }: { variables: UpdatePlanFeaturedMutationVariables }
): Promise<{ data: UpdatePlanFeaturedMutation }> => ({
  data: {
    updatePlan: {
      __typename: "Plan",
      id: variables.planId,
      featured: variables.featured,
      errors: { __typename: "PlanErrors", general: null, featured: null },
    },
  },
});
