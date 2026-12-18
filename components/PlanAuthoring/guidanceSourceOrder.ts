import { GuidanceSourceType } from "@/generated/graphql";
import type { PlanGuidanceSource } from "./model";

// Tabs are in the same order on every question and for every viewer, as in
// the old DMP Tool: the template's orgs first (the template owner, the org
// that customized it, the org the plan was created for), then best practice,
// then the orgs the user added, by name.
const GUIDANCE_SOURCE_ORDER: GuidanceSourceType[] = [
  GuidanceSourceType.TemplateOwner,
  GuidanceSourceType.TemplateCustomizer,
  GuidanceSourceType.PlanAffiliation,
  GuidanceSourceType.BestPractice,
  GuidanceSourceType.UserSelected,
  GuidanceSourceType.OtherAffiliation,
];

export function compareGuidanceSources(a: PlanGuidanceSource, b: PlanGuidanceSource): number {
  const rank = (source: PlanGuidanceSource) => {
    const index = GUIDANCE_SOURCE_ORDER.indexOf(source.type);
    return index === -1 ? GUIDANCE_SOURCE_ORDER.length : index;
  };
  const byType = rank(a) - rank(b);
  if (byType !== 0 || a.type !== GuidanceSourceType.UserSelected) {
    return byType;
  }
  return a.label.localeCompare(b.label);
}

/** Returns a copy of the sources in tab order. */
export function sortGuidanceSources(sources: PlanGuidanceSource[]): PlanGuidanceSource[] {
  return [...sources].sort(compareGuidanceSources);
}
