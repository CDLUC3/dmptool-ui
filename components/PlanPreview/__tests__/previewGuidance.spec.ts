import { GuidanceSourceType } from "@/generated/graphql";
import {
  EXAMPLE_ORG_GUIDANCE_ID,
  toPreviewGuidanceSources,
  type PreviewGuidanceLookup,
} from "../previewGuidance";

const OWNER = { uri: "https://ror.org/nih", displayName: "National Institutes of Health", displayAbbreviation: "NIH" };
const CUSTOMIZER = { uri: "https://ror.org/uci", displayName: "University of California, Irvine", displayAbbreviation: "UCI" };

const GUIDANCE: PreviewGuidanceLookup = {
  bestPractice: [{ tagId: 1, guidanceText: "<p>Best practice</p>" }],
  owner: [{ tagId: 1, guidanceText: "<p>NIH tag</p>" }],
  org: [{ tagId: 1, guidanceText: "<p>UCI tag</p>" }],
};

const EXAMPLE = {
  label: "Your organization",
  shortName: "Your org",
  bodyHtml: "<p>Example</p>",
  noTemplateGuidanceNoteHtml: "<p>No template guidance</p>",
};

const types = (sources: { type: GuidanceSourceType }[]) => sources.map((source) => source.type);

describe("toPreviewGuidanceSources", () => {
  it("puts a customization preview's tabs in the plan page's order: owner, customizing org, best practice", () => {
    const sources = toPreviewGuidanceSources({
      tagIds: [1],
      guidance: GUIDANCE,
      owner: OWNER,
      researcher: { kind: "org", org: CUSTOMIZER, guidanceHtml: ["<p>UCI custom</p>"] },
    });

    expect(types(sources)).toEqual([
      GuidanceSourceType.TemplateOwner,
      GuidanceSourceType.TemplateCustomizer,
      GuidanceSourceType.BestPractice,
    ]);
    expect(sources[1]).toMatchObject({
      id: CUSTOMIZER.uri,
      label: CUSTOMIZER.displayName,
      locked: true,
      bodyHtml: "<p>UCI custom</p><p>UCI tag</p>",
    });
  });

  it("puts a template preview's example org after best practice, as an org the researcher added", () => {
    const sources = toPreviewGuidanceSources({
      tagIds: [1],
      guidance: GUIDANCE,
      owner: OWNER,
      researcher: { kind: "example", example: EXAMPLE },
    });

    expect(sources.map((source) => source.id)).toEqual([OWNER.uri, "bestPractice", EXAMPLE_ORG_GUIDANCE_ID]);
    expect(sources[2]).toMatchObject({ type: GuidanceSourceType.UserSelected, bodyHtml: "<p>Example</p>" });
  });

  it("puts the owner before best practice when there is no researcher org", () => {
    const sources = toPreviewGuidanceSources({
      tagIds: [1],
      guidance: GUIDANCE,
      owner: OWNER,
      researcher: { kind: "none" },
    });

    expect(types(sources)).toEqual([GuidanceSourceType.TemplateOwner, GuidanceSourceType.BestPractice]);
  });

  it("merges the customizing org into the owner's tab when it owns the template, ahead of best practice", () => {
    const sources = toPreviewGuidanceSources({
      tagIds: [1],
      guidance: GUIDANCE,
      owner: OWNER,
      researcher: { kind: "org", org: OWNER, guidanceHtml: ["<p>NIH custom</p>"] },
    });

    expect(types(sources)).toEqual([GuidanceSourceType.TemplateOwner, GuidanceSourceType.BestPractice]);
    expect(sources[0].bodyHtml).toBe("<p>NIH custom</p><p>NIH tag</p>");
  });

  it("leaves out an org with no guidance for the question", () => {
    const sources = toPreviewGuidanceSources({
      tagIds: [2],
      guidance: GUIDANCE,
      owner: OWNER,
      researcher: { kind: "org", org: CUSTOMIZER },
    });

    expect(sources).toEqual([]);
  });
});
