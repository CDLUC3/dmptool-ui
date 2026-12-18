import { GuidanceSourceType } from "@/generated/graphql";
import { sortGuidanceSources } from "../guidanceSourceOrder";
import type { PlanGuidanceSource } from "../model";

const source = (type: GuidanceSourceType, label: string): PlanGuidanceSource => ({
  id: label,
  type,
  label,
  shortName: label,
  bodyHtml: `<p>${label}</p>`,
});

describe("sortGuidanceSources", () => {
  it("puts the template's orgs first, then best practice, then added orgs by name", () => {
    const sorted = sortGuidanceSources([
      source(GuidanceSourceType.UserSelected, "Yale University"),
      source(GuidanceSourceType.BestPractice, "DMP Tool"),
      source(GuidanceSourceType.PlanAffiliation, "UC Berkeley"),
      source(GuidanceSourceType.UserSelected, "Stanford University"),
      source(GuidanceSourceType.TemplateCustomizer, "UC Irvine"),
      source(GuidanceSourceType.TemplateOwner, "NIH"),
    ]);

    expect(sorted.map((s) => s.label)).toEqual([
      "NIH",
      "UC Irvine",
      "UC Berkeley",
      "DMP Tool",
      "Stanford University",
      "Yale University",
    ]);
  });

  it("puts other orgs and unknown types last, keeping their order", () => {
    const unknown = { ...source(GuidanceSourceType.OtherAffiliation, "Unknown"), type: "SOMETHING_NEW" as GuidanceSourceType };
    const sorted = sortGuidanceSources([
      unknown,
      source(GuidanceSourceType.OtherAffiliation, "Other"),
      source(GuidanceSourceType.BestPractice, "DMP Tool"),
    ]);

    expect(sorted.map((s) => s.label)).toEqual(["DMP Tool", "Other", "Unknown"]);
  });

  it("doesn't change the list it's given", () => {
    const sources = [
      source(GuidanceSourceType.BestPractice, "DMP Tool"),
      source(GuidanceSourceType.TemplateOwner, "NIH"),
    ];

    sortGuidanceSources(sources);

    expect(sources.map((s) => s.label)).toEqual(["DMP Tool", "NIH"]);
  });
});
