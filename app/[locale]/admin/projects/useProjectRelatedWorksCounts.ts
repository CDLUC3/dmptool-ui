import { useEffect, useRef, useState } from "react";
import { useApolloClient } from "@apollo/client/react";

import { RelatedWorksByProjectStatsDocument } from "@/generated/graphql";
import { ProjectItemProps } from "@/app/types";
import { handleApolloError } from "@/utils/index";

export interface RelatedWorksCounts {
  pending: number;
  accepted: number;
}

// TODO(api): `allProjects` only counts accepted related works, so each listed project's counts are fetched
// separately. Drop this once `allProjects` returns `relatedWorksPendingCount` (#657 Gap 8)
export const useProjectRelatedWorksCounts = (projectIds: (number | null | undefined)[]) => {
  const client = useApolloClient();
  const requested = useRef(new Set<number>());
  const [counts, setCounts] = useState<Record<number, RelatedWorksCounts>>({});

  const ids = projectIds.filter((id): id is number => typeof id === "number");
  const idsKey = ids.join(",");

  useEffect(() => {
    ids.filter((id) => !requested.current.has(id)).forEach((projectId) => {
      requested.current.add(projectId);
      client
        .query({
          query: RelatedWorksByProjectStatsDocument,
          variables: { projectId },
          fetchPolicy: "network-only",
        })
        .then(({ data }) => {
          const stats = data?.relatedWorksByProjectStats;
          if (!stats) return;
          setCounts((prev) => ({
            ...prev,
            [projectId]: { pending: stats.pendingCount ?? 0, accepted: stats.acceptedCount ?? 0 },
          }));
        })
        .catch((err) => handleApolloError(err, "OrganizationProjectsList.relatedWorksCounts"));
    });
  }, [idsKey]);

  return counts;
};

export const withRelatedWorksCounts = (
  project: ProjectItemProps,
  counts: Record<number, RelatedWorksCounts>
): ProjectItemProps => {
  const projectCounts = project.id != null ? counts[project.id] : undefined;
  if (!projectCounts) return project;
  return {
    ...project,
    relatedWorksCount: projectCounts.accepted,
    relatedWorksPendingCount: projectCounts.pending,
  };
};
