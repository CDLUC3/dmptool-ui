import { CURRENT_SCHEMA_VERSION } from "@dmptool/types";
import { createFormatter } from "next-intl";
import {
  GuidanceSourceType,
  type MeQuery,
  type PlanAuthoringQuery,
} from "@/generated/graphql";
import {
  DATE_RANGE_QUESTION_TYPE,
  NUMBER_RANGE_QUESTION_TYPE,
} from "@/lib/constants";
import { isValidQuestionType } from "@/components/hooks/getParsedQuestionJSON";
import { timeZone } from "@/i18n/formats";
import { parseApiDate } from "@/utils/dateUtils";
import {
  deriveCommentActions,
  deriveCommentCapabilities,
  type NewCommentTarget,
} from "./commentCapabilities";
import { guidanceBlockHtml } from "./guidanceHtml";
import { compareGuidanceSources } from "./guidanceSourceOrder";
import {
  BEST_PRACTICE_GUIDANCE_LABEL,
  computeProgress,
  questionKey,
  type PlanAuthoringModel,
  type PlanComment,
  type PlanGuidanceOrgOption,
  type PlanGuidanceSource,
  type PlanQuestionDefinition,
  type PlanQuestionIdentity,
  type PlanQuestionJsonError,
  type PlanQuestionOwnerOrg,
  type PlanSectionDefinition,
  type PlanSectionIdentity,
} from "./model";

export type PlanAuthoringPlan = NonNullable<PlanAuthoringQuery["plan"]>;
export type PlanAuthoringSection = NonNullable<PlanAuthoringPlan["sections"]>[number];
export type PlanAuthoringQuestion = NonNullable<PlanAuthoringSection["questions"]>[number];
export type PlanAuthoringAnswer = NonNullable<PlanAuthoringQuestion["answer"]>;
export type PlanAuthoringGuidanceSource = NonNullable<
  PlanAuthoringQuestion["guidanceSources"]
>[number];
type PlanAuthoringAvailableGuidanceSource = NonNullable<
  PlanAuthoringPlan["availableGuidanceSources"]
>[number];
export type PlanAuthoringMe = MeQuery["me"];

/** Everything the model needs that the plan query does not carry. */
export interface PlanAuthoringViewer {
  currentUserId: number;
  currentUserName: string;
  affiliationName: string;
  canComment: boolean;
  canModerateComments: boolean;
  /** Read by the data source only; never reaches the model. */
  newCommentTarget: NewCommentTarget;
  canCustomizeGuidance: boolean;
  formatCommentCreated: (created: string) => string;
}

export const EMPTY_PLAN_AUTHORING_VIEWER: PlanAuthoringViewer = {
  currentUserId: 0,
  currentUserName: "",
  affiliationName: "",
  canComment: false,
  canModerateComments: false,
  newCommentTarget: { kind: "answer" },
  canCustomizeGuidance: false,
  formatCommentCreated: (created) => created,
};

type Nullable<T> = T | null | undefined;

// Stored ranges are { start, end }; the renderer reads and emits these keys.
const RANGE_ANSWER_KEYS: Record<string, readonly [string, string]> = {
  [DATE_RANGE_QUESTION_TYPE]: ["startDate", "endDate"],
  [NUMBER_RANGE_QUESTION_TYPE]: ["startNumber", "endNumber"],
};

const CUSTOMIZATION_SOURCE_PREFIX = "customization-";

function compact<T>(items: Nullable<(T | null)[]>): T[] {
  return (items ?? []).filter((item): item is T => item != null);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function fullName(person: Nullable<{ givenName?: string | null; surName?: string | null }>) {
  return [person?.givenName, person?.surName].filter(Boolean).join(" ");
}

export function toPlanAuthoringViewer({
  me,
  plan,
  locale,
}: {
  me: PlanAuthoringMe;
  plan: Nullable<PlanAuthoringPlan>;
  locale: string;
}): PlanAuthoringViewer {
  const { canModerateComments, newCommentTarget } =
    deriveCommentCapabilities({
      role: me?.role,
      myAccessLevel: plan?.myAccessLevel,
      feedbackRounds: compact(plan?.feedback),
    });
  const format = createFormatter({ locale, timeZone });

  return {
    currentUserId: me?.id ?? 0,
    currentUserName: fullName(me),
    affiliationName: me?.affiliation?.displayName ?? "",
    canCustomizeGuidance: plan != null && !plan.readOnly,
    // The plan query and addAnswerComment share one project permission check,
    // so anyone who loaded the plan can comment.
    canComment: plan != null,
    canModerateComments,
    newCommentTarget,
    formatCommentCreated: (created) => {
      const createdDate = parseApiDate(created);
      return createdDate ? format.relativeTime(createdDate, Date.now()) : "";
    },
  };
}

function toSectionIdentity(section: PlanAuthoringSection): PlanSectionIdentity {
  if (section.sectionType === "BASE" && section.versionedSectionId != null) {
    return { kind: "base", versionedSectionId: section.versionedSectionId };
  }
  if (section.sectionType === "CUSTOM" && section.customSectionId != null) {
    return { kind: "custom", customSectionId: section.customSectionId };
  }
  throw new Error(`${section.sectionType} plan section is missing its id`);
}

function toQuestionIdentity(question: PlanAuthoringQuestion): PlanQuestionIdentity {
  if (question.questionType === "BASE" && question.versionedQuestionId != null) {
    return { kind: "base", versionedQuestionId: question.versionedQuestionId };
  }
  if (question.questionType === "CUSTOM" && question.customQuestionId != null) {
    return { kind: "custom", customQuestionId: question.customQuestionId };
  }
  throw new Error(`${question.questionType} plan question is missing its id`);
}

export function parseQuestionJson(json: Nullable<string>): {
  parsedJson: Record<string, unknown>;
  jsonError?: PlanQuestionJsonError;
} {
  if (!json) {
    return { parsedJson: {}, jsonError: "missing" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    console.error("Failed to parse plan question JSON", error);
    return { parsedJson: {}, jsonError: "parseFailed" };
  }
  if (!isRecord(parsed) || !isValidQuestionType(parsed)) {
    console.error("Unexpected plan question JSON format", parsed);
    return { parsedJson: {}, jsonError: "unexpectedFormat" };
  }
  return { parsedJson: parsed };
}

function fromStoredAnswerJson(
  questionType: string,
  json: Nullable<string>
): unknown | null {
  if (!json) {
    return null;
  }
  let stored: unknown;
  try {
    stored = JSON.parse(json);
  } catch (error) {
    console.error("Failed to parse plan answer JSON", error);
    return null;
  }
  const { meta: _meta, ...answerJson } = isRecord(stored) ? stored : {};
  const rangeKeys = RANGE_ANSWER_KEYS[questionType];
  if (!rangeKeys || !isRecord(answerJson.answer)) {
    return answerJson;
  }
  const [startKey, endKey] = rangeKeys;
  return {
    ...answerJson,
    answer: {
      [startKey]: answerJson.answer.start ?? null,
      [endKey]: answerJson.answer.end ?? null,
    },
  };
}

export function toStoredAnswerJson(
  question: Pick<PlanQuestionDefinition, "questionType">,
  answerJson: unknown
): string {
  const record = isRecord(answerJson) ? answerJson : { answer: answerJson };
  const rangeKeys = RANGE_ANSWER_KEYS[question.questionType];
  const answer =
    rangeKeys && isRecord(record.answer)
      ? {
        start: record.answer[rangeKeys[0]] ?? null,
        end: record.answer[rangeKeys[1]] ?? null,
      }
      : (record.answer ?? null);
  return JSON.stringify({
    ...record,
    type: question.questionType,
    answer,
    meta: { schemaVersion: CURRENT_SCHEMA_VERSION },
  });
}

type PlanCommentKind = "answer" | "feedback";

/** What the comment mutations need, keyed by PlanComment.id. */
export type PlanCommentRef =
  | { kind: "answer"; answerId: number; answerCommentId: number }
  | { kind: "feedback"; planFeedbackCommentId: number };

function planCommentId(kind: PlanCommentKind, id: number): string {
  return `${kind}-${id}`;
}

export function toPlanComment(
  kind: PlanCommentKind,
  comment: {
    id: number;
    authorId: number;
    authorName: string;
    created: Nullable<string>;
    text: string;
    isEdited: boolean;
  },
  viewer: PlanAuthoringViewer
): PlanComment {
  return {
    id: planCommentId(kind, comment.id),
    authorId: comment.authorId,
    authorName: comment.authorName,
    createdLabel: comment.created
      ? viewer.formatCommentCreated(comment.created)
      : "",
    text: comment.text,
    isFeedback: kind === "feedback",
    isEdited: comment.isEdited,
    ...deriveCommentActions(comment.authorId, viewer),
  };
}

type PlanAuthoringComment = NonNullable<PlanAuthoringAnswer["comments"]>[number];
type PlanAuthoringFeedbackComment = NonNullable<
  PlanAuthoringAnswer["feedbackComments"]
>[number];
type IdentifiedComment = (PlanAuthoringComment | PlanAuthoringFeedbackComment) & {
  id: number;
};

function answerCommentEntries(
  answer: Nullable<PlanAuthoringAnswer>
): { kind: PlanCommentKind; comment: IdentifiedComment }[] {
  const identified = (
    comments: Nullable<(PlanAuthoringComment | PlanAuthoringFeedbackComment)[]>
  ) =>
    compact(comments).filter(
      (comment): comment is IdentifiedComment => comment.id != null
    );
  return [
    ...identified(answer?.comments).map((comment) => ({
      kind: "answer" as const,
      comment,
    })),
    ...identified(answer?.feedbackComments).map((comment) => ({
      kind: "feedback" as const,
      comment,
    })),
  ];
}

function toComments(
  answer: Nullable<PlanAuthoringAnswer>,
  viewer: PlanAuthoringViewer
): PlanComment[] {
  const entries = answerCommentEntries(answer);
  // Same ordering as useComments: oldest first, undated last.
  entries.sort((a, b) => {
    if (!a.comment.created || !b.comment.created) {
      return Number(!a.comment.created) - Number(!b.comment.created);
    }
    return parseInt(a.comment.created, 10) - parseInt(b.comment.created, 10);
  });
  return entries.map(({ kind, comment }) =>
    toPlanComment(
      kind,
      {
        id: comment.id,
        authorId: comment.user?.id ?? 0,
        authorName: fullName(comment.user),
        created: comment.created,
        text: comment.commentText ?? "",
        isEdited:
          comment.created != null &&
          comment.modified != null &&
          comment.modified !== comment.created,
      },
      viewer
    )
  );
}

// Apollo always includes the template owner's, the template customizer's and
// the plan's org's guidance, typed by their role on the plan (TEMPLATE_OWNER,
// TEMPLATE_CUSTOMIZER, PLAN_AFFILIATION), whoever is viewing it. Only
// USER_SELECTED orgs, including the user's own org when it's none of those,
// come from planGuidance rows and can be removed.
function isAlwaysShownSource(source: PlanAuthoringGuidanceSource): boolean {
  return (
    source.type === GuidanceSourceType.TemplateOwner ||
    source.type === GuidanceSourceType.TemplateCustomizer ||
    source.type === GuidanceSourceType.PlanAffiliation
  );
}

// The resolver appends template-specific guidance (no title) after the tagged
// items. Show it first, so it does not sit under the last tag's heading.
function guidanceHtml(items: PlanAuthoringGuidanceSource["items"]): string[] {
  const untitled = items.filter((item) => !item.title);
  const titled = items.filter((item) => item.title);
  return [...untitled, ...titled]
    .map((item) => guidanceBlockHtml(item.title, item.guidanceText))
    .filter(Boolean);
}

// A custom question belongs to the org that added it. The API files its
// guidance and sample under that org, as the question's first source; with
// neither, there is no source to name it from. Custom questions in the
// template's sections also get tag guidance, so best practice and orgs the
// user selected are skipped, since they never added the question.
function toOwnerOrg(
  question: PlanAuthoringQuestion,
  sources: PlanAuthoringGuidanceSource[],
  plan: PlanAuthoringPlan
): PlanQuestionOwnerOrg | undefined {
  if (question.questionType === "CUSTOM") {
    const source = sources.find(
      (source) =>
        source.type !== GuidanceSourceType.BestPractice &&
        source.type !== GuidanceSourceType.UserSelected
    );
    return source ? { name: source.label, shortName: source.shortName } : undefined;
  }
  const owner = plan.versionedTemplate?.owner;
  if (!owner?.name) {
    return undefined;
  }
  return {
    name: owner.name,
    shortName: owner.displayAbbreviation || owner.acronyms?.find(Boolean),
  };
}

// Both `affiliation-<uri>` and `customization-<uri>` sources can appear for
// one org on a question; they share a label, so they render as one tab keyed
// by orgURI, which is also what add/removePlanGuidance take. Best practice
// carries the orgURI of the org that publishes it, so it gets its own tab.
function toGuidanceSources(
  sources: PlanAuthoringGuidanceSource[]
): PlanGuidanceSource[] {
  const byOrg = new Map<string, { source: PlanGuidanceSource; html: string[] }>();
  sources.forEach((source) => {
    const html = guidanceHtml(source.items);
    const isBestPractice = source.type === GuidanceSourceType.BestPractice;
    const key = isBestPractice ? source.id : source.orgURI;
    const existing = byOrg.get(key);
    if (existing) {
      existing.html = source.id.startsWith(CUSTOMIZATION_SOURCE_PREFIX)
        ? [...html, ...existing.html]
        : [...existing.html, ...html];
      existing.source.locked =
        existing.source.locked || isAlwaysShownSource(source);
      return;
    }
    byOrg.set(key, {
      html,
      source: {
        id: key,
        type: source.type,
        label: isBestPractice ? BEST_PRACTICE_GUIDANCE_LABEL : source.label,
        shortName: isBestPractice ? BEST_PRACTICE_GUIDANCE_LABEL : source.shortName,
        locked: isAlwaysShownSource(source),
        bodyHtml: "",
      },
    });
  });
  // The resolver attaches every plan source to every question, matched or not.
  // Orgs the user added keep their tab even without guidance for this question
  // (e.g. a question with no tags), so the tabs match the orgs listed in the
  // customize dialog; the tab then says why it's empty.
  return [...byOrg.values()]
    .filter(
      ({ source, html }) =>
        html.length > 0 || source.type === GuidanceSourceType.UserSelected
    )
    .map(({ source, html }) => ({
      ...source,
      bodyHtml: html.join(""),
      ...(html.length === 0 ? { noGuidance: true } : {}),
    }))
    .sort(compareGuidanceSources);
}

// The resolver carries question and customization samples on their guidance items.
// A template question's sample belongs to the template owner, but the resolver can
// file it under another org's source, so `templateOwnerName` overrides that label.
function toQuestionSamples(
  sources: PlanAuthoringGuidanceSource[],
  templateOwnerName: string | undefined
) {
  const samples = sources.flatMap(({ id, label, items }) => {
    const sampleText = items.find((item) => item.sampleText)?.sampleText;
    return sampleText
      ? [{ sampleText, label, isCustomization: id.startsWith(CUSTOMIZATION_SOURCE_PREFIX) }]
      : [];
  });
  const questionSample = samples.find((sample) => !sample.isCustomization);
  const customizationSample = samples.find((sample) => sample.isCustomization);

  return {
    ...(questionSample
      ? {
        sampleText: questionSample.sampleText,
        sampleTextOrgLabel: templateOwnerName || questionSample.label,
      }
      : {}),
    ...(customizationSample
      ? {
        customizationSampleText: customizationSample.sampleText,
        customizationSampleOrgLabel: customizationSample.label,
      }
      : {}),
  };
}

function toQuestion(
  question: PlanAuthoringQuestion,
  sectionIdentity: PlanSectionIdentity,
  plan: PlanAuthoringPlan,
  viewer: PlanAuthoringViewer
): PlanQuestionDefinition {
  const { parsedJson, jsonError } = parseQuestionJson(question.json);
  const questionType = typeof parsedJson.type === "string" ? parsedJson.type : "";
  const answerJson = fromStoredAnswerJson(questionType, question.answer?.json);
  const sources = compact(question.guidanceSources);
  const modified = question.answer?.modified;
  const ownerOrg = toOwnerOrg(question, sources, plan);

  return {
    identity: toQuestionIdentity(question),
    sectionIdentity,
    title: question.questionText ?? "",
    requirementHtml: question.requirementText ?? undefined,
    requirementOrgLabel: question.requirementText ? ownerOrg?.name : undefined,
    ownerOrg,
    required: question.required ?? false,
    questionType,
    parsedJson,
    jsonError,
    answerJson,
    hasAnswer: question.hasAnswer ?? false,
    isHidden: question.isHidden ?? false,
    lastSavedAt:
      modified != null && Number.isFinite(Number(modified))
        ? Number(modified)
        : undefined,
    guidanceSources: toGuidanceSources(sources),
    comments: toComments(question.answer, viewer),
    useSampleTextAsDefault: question.useSampleTextAsDefault ?? false,
    ...toQuestionSamples(
      sources,
      question.questionType === "BASE"
        ? (plan.versionedTemplate?.owner?.name ?? undefined)
        : undefined
    ),
  };
}

function toSection(
  section: PlanAuthoringSection,
  plan: PlanAuthoringPlan,
  viewer: PlanAuthoringViewer
): PlanSectionDefinition {
  const identity = toSectionIdentity(section);
  return {
    identity,
    title: section.title,
    introductionHtml: section.introduction ?? undefined,
    requirementsHtml: section.requirements ?? undefined,
    questions: compact(section.questions).map((question) =>
      toQuestion(question, identity, plan, viewer)
    ),
  };
}

// Apollo has no list of the plan's guidance selections, so they are read from
// the raw USER_SELECTED question sources, including ones with no items, so a
// selection without guidance on this plan's questions still counts.
function toUserSelectedOrgs(plan: PlanAuthoringPlan): PlanGuidanceOrgOption[] {
  return compact(plan.sections)
    .flatMap((section) => compact(section.questions))
    .flatMap((question) => compact(question.guidanceSources))
    .filter((source) => source.type === GuidanceSourceType.UserSelected)
    .map(({ label, shortName, orgURI }) => ({ id: orgURI, label, shortName }));
}

function toSelectedGuidanceOrgs(
  plan: PlanAuthoringPlan,
  sections: PlanSectionDefinition[]
): PlanGuidanceOrgOption[] {
  const orgs = new Map<string, PlanGuidanceOrgOption>();
  sections
    .flatMap((section) => section.questions)
    .flatMap((question) => question.guidanceSources)
    .filter((source) => source.locked)
    .forEach(({ id, label, shortName }) => {
      orgs.set(id, { id, label, shortName });
    });
  toUserSelectedOrgs(plan).forEach((org) => {
    if (!orgs.has(org.id)) {
      orgs.set(org.id, org);
    }
  });
  return [...orgs.values()];
}

function toAvailableGuidanceOrgs(
  sources: Nullable<(PlanAuthoringAvailableGuidanceSource | null)[]>,
  selected: PlanGuidanceOrgOption[]
): PlanGuidanceOrgOption[] {
  const orgs = new Map<string, PlanGuidanceOrgOption>();
  compact(sources)
    .filter(isOrganizationGuidanceSource)
    .forEach(({ label, shortName, orgURI }) => {
      orgs.set(orgURI, { id: orgURI, label, shortName });
    });
  selected.forEach((org) => orgs.set(org.id, org));
  return [...orgs.values()];
}

function isOrganizationGuidanceSource(
  source: PlanAuthoringAvailableGuidanceSource
): boolean {
  return source.type !== GuidanceSourceType.BestPractice;
}

function toMembersLabel(plan: PlanAuthoringPlan): string {
  return compact(plan.members)
    .map((member) => {
      const roles = compact(member.memberRoles).map((role) => role.label);
      const name = fullName(member.projectMember);
      return roles.length > 0 ? `${name} (${roles.join(", ")})` : name;
    })
    .join(", ");
}

export function toPlanAuthoringModel(
  plan: PlanAuthoringPlan,
  viewer: PlanAuthoringViewer
): PlanAuthoringModel {
  const sections = compact(plan.sections).map((section) =>
    toSection(section, plan, viewer)
  );
  const guidanceOrgs = toSelectedGuidanceOrgs(plan, sections);
  const hasAvailableGuidanceOrgs = compact(
    plan.availableGuidanceSources
  ).some(isOrganizationGuidanceSource);

  return {
    title: plan.title ?? "",
    templateName: plan.versionedTemplate?.name ?? "",
    affiliationName: viewer.affiliationName,
    templateVersion: plan.versionedTemplate?.version ?? "",
    funderName:
      compact(plan.fundings)[0]?.projectFunding?.affiliation?.displayName ?? "",
    membersLabel: toMembersLabel(plan),
    // Recomputed from sections so it stays consistent with local saves.
    progress: computeProgress(sections),
    capabilities: {
      canEditAnswers: !plan.readOnly,
      canComment: viewer.canComment,
      canModerateComments: viewer.canModerateComments,
      canCustomizeGuidance:
        viewer.canCustomizeGuidance && hasAvailableGuidanceOrgs,
    },
    sections,
    availableGuidanceOrgs: toAvailableGuidanceOrgs(
      plan.availableGuidanceSources,
      guidanceOrgs
    ),
    selectedGuidanceOrgIds: guidanceOrgs.map((org) => org.id),
  };
}

/** Answer ids keyed by questionKey, so saves can choose update over add. */
export function collectAnswerIds(plan: PlanAuthoringPlan): Map<string, number> {
  const answerIds = new Map<string, number>();
  compact(plan.sections).forEach((section) => {
    compact(section.questions).forEach((question) => {
      const answerId = question.answer?.id;
      if (answerId != null) {
        answerIds.set(questionKey(toQuestionIdentity(question)), answerId);
      }
    });
  });
  return answerIds;
}

export function collectCommentRefs(
  plan: PlanAuthoringPlan
): Map<string, Map<string, PlanCommentRef>> {
  const refs = new Map<string, Map<string, PlanCommentRef>>();
  compact(plan.sections).forEach((section) => {
    compact(section.questions).forEach((question) => {
      const answerId = question.answer?.id;
      if (answerId == null) {
        return;
      }
      const questionRefs = new Map<string, PlanCommentRef>();
      answerCommentEntries(question.answer).forEach(({ kind, comment }) => {
        questionRefs.set(
          planCommentId(kind, comment.id),
          kind === "answer"
            ? { kind, answerId, answerCommentId: comment.id }
            : { kind, planFeedbackCommentId: comment.id }
        );
      });
      refs.set(questionKey(toQuestionIdentity(question)), questionRefs);
    });
  });
  return refs;
}
