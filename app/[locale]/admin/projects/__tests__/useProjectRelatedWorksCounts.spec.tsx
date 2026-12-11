import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import { RelatedWorksByProjectStatsDocument } from "@/generated/graphql";
import { ProjectItemProps } from "@/app/types";
import { handleApolloError } from "@/utils/index";
import { useProjectRelatedWorksCounts, withRelatedWorksCounts } from "../useProjectRelatedWorksCounts";

jest.mock("@/utils/index", () => ({
  handleApolloError: jest.fn(() => ({ wasRealError: true })),
}));

const statsMock = (projectId: number, stats: { pendingCount: number | null; acceptedCount: number | null } | null) => ({
  request: { query: RelatedWorksByProjectStatsDocument, variables: { projectId } },
  result: {
    data: {
      relatedWorksByProjectStats: stats && {
        __typename: "RelatedWorkStatsResults",
        hasPublishedPlan: true,
        rejectedCount: 0,
        totalCount: 0,
        ...stats,
      },
    },
  },
});

const renderCounts = (mocks: unknown[], initialIds: (number | null | undefined)[]) =>
  renderHook(({ ids }) => useProjectRelatedWorksCounts(ids), {
    initialProps: { ids: initialIds },
    wrapper: ({ children }: { children: React.ReactNode }) => (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      <MockedProvider mocks={mocks as any}>{children}</MockedProvider>
    ),
  });

describe("useProjectRelatedWorksCounts", () => {
  it("fetches the pending and accepted counts for each project, once", async () => {
    const { result, rerender } = renderCounts(
      [statsMock(48, { pendingCount: 4, acceptedCount: 38 }), statsMock(49, { pendingCount: null, acceptedCount: null })],
      [48, null, undefined]
    );

    await waitFor(() => expect(result.current).toEqual({ 48: { pending: 4, accepted: 38 } }));

    // 48 isn't asked for again: there's only one mock for it, so a second request would fail
    rerender({ ids: [48, 49] });
    await waitFor(() => expect(result.current).toEqual({
      48: { pending: 4, accepted: 38 },
      49: { pending: 0, accepted: 0 },
    }));
    expect(handleApolloError).not.toHaveBeenCalled();
  });

  it("leaves a project out when its counts can't be loaded", async () => {
    const { result } = renderCounts(
      [
        { request: { query: RelatedWorksByProjectStatsDocument, variables: { projectId: 48 } }, error: new Error("Forbidden") },
        statsMock(49, null),
      ],
      [48, 49]
    );

    await waitFor(() => expect(handleApolloError).toHaveBeenCalledWith(
      expect.any(Error), "OrganizationProjectsList.relatedWorksCounts"
    ));
    expect(result.current).toEqual({});
  });
});

describe("withRelatedWorksCounts", () => {
  const project: ProjectItemProps = {
    id: 48,
    title: "Random Project 001",
    defaultExpanded: false,
    startDate: "",
    endDate: "",
    members: [],
    relatedWorksCount: 38,
    relatedWorksPendingCount: null,
  };

  it("replaces the list's counts with the project's own", () => {
    expect(withRelatedWorksCounts(project, { 48: { pending: 4, accepted: 40 } })).toEqual({
      ...project, relatedWorksCount: 40, relatedWorksPendingCount: 4,
    });
  });

  it("keeps the project as it is when there are no counts for it", () => {
    expect(withRelatedWorksCounts(project, {})).toBe(project);
    expect(withRelatedWorksCounts({ ...project, id: null }, { 48: { pending: 1, accepted: 1 } }).relatedWorksPendingCount).toBeNull();
  });
});
