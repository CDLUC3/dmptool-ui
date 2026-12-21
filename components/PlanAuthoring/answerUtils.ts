import {
  CHECKBOXES_QUESTION_TYPE,
  MULTISELECTBOX_QUESTION_TYPE,
  RADIOBUTTONS_QUESTION_TYPE,
  SELECTBOX_QUESTION_TYPE,
  TEXT_QUESTION_TYPE,
} from "@/lib/constants";

export type PlanAnswerOption = { label: string; value: string };

export function getOptions(
  parsedJson: Record<string, unknown>
): PlanAnswerOption[] {
  const options = parsedJson.options;
  if (!Array.isArray(options)) {
    return [];
  }
  return options
    .map((option) => {
      if (!option || typeof option !== "object") {
        return null;
      }
      const record = option as Record<string, unknown>;
      const label = String(record.label ?? record.text ?? "");
      const value = String(record.value ?? record.label ?? record.text ?? "");
      if (!label || !value) {
        return null;
      }
      return { label, value };
    })
    .filter((option): option is PlanAnswerOption => Boolean(option));
}

export function getAnswerValue(answerJson: unknown): unknown {
  if (!answerJson || typeof answerJson !== "object") {
    return answerJson;
  }
  return (answerJson as { answer?: unknown }).answer;
}

/** Matches Apollo's `FILLED_ANSWER_CHECK`, so progress agrees with the server after a reload. */
export function isFilledAnswer(answerJson: unknown): boolean {
  if (!answerJson || typeof answerJson !== "object" || Array.isArray(answerJson)) {
    return false;
  }
  const { type } = answerJson as { type?: unknown };
  const answer = getAnswerValue(answerJson);
  return !(TEXT_QUESTION_TYPE.includes(String(type)) && (answer == null || answer === ""));
}

const isEmptyAnswerValue = (value: unknown) => value == null || value === "";

/** An empty editor reports `""` where an unanswered question has no answer, so the two count as the same. */
export function isSameAnswer(a: unknown, b: unknown): boolean {
  const valueA = getAnswerValue(a);
  const valueB = getAnswerValue(b);
  const sameValue =
    (isEmptyAnswerValue(valueA) && isEmptyAnswerValue(valueB)) ||
    JSON.stringify(valueA) === JSON.stringify(valueB);
  return sameValue && getAdditionalCommentValue(a) === getAdditionalCommentValue(b);
}

/** Answer-JSON key for the optional "explain your answer" field (legacy contract). */
export const ADDITIONAL_COMMENT_JSON_KEY = "comment" as const;

export function getAdditionalCommentValue(answerJson: unknown): string {
  if (!answerJson || typeof answerJson !== "object") {
    return "";
  }
  const additionalComment = (answerJson as { comment?: unknown }).comment;
  return typeof additionalComment === "string" ? additionalComment : "";
}

export function hasAdditionalCommentKey(answerJson: unknown): boolean {
  return (
    !!answerJson &&
    typeof answerJson === "object" &&
    ADDITIONAL_COMMENT_JSON_KEY in (answerJson as object)
  );
}

export function withAnswer(
  draftAnswer: unknown,
  questionType: string,
  answer: unknown
): unknown {
  const base = { type: questionType, answer };
  return hasAdditionalCommentKey(draftAnswer)
    ? { ...base, [ADDITIONAL_COMMENT_JSON_KEY]: getAdditionalCommentValue(draftAnswer) }
    : base;
}

const SINGLE_CHOICE_QUESTION_TYPES = [SELECTBOX_QUESTION_TYPE, RADIOBUTTONS_QUESTION_TYPE];
const MULTI_CHOICE_QUESTION_TYPES = [CHECKBOXES_QUESTION_TYPE, MULTISELECTBOX_QUESTION_TYPE];

/**
 * The answer an option question shows when unanswered (its `selected` options).
 * Falls back to an empty value of the right shape (`""` or `[]`), because the
 * answer schemas reject `null`. Returns undefined for non-option questions.
 */
function getDefaultAnswer(
  questionType: string,
  parsedJson: Record<string, unknown> | undefined
): string | string[] | undefined {
  const isSingle = SINGLE_CHOICE_QUESTION_TYPES.includes(questionType);
  const isMulti = MULTI_CHOICE_QUESTION_TYPES.includes(questionType);
  if (!isSingle && !isMulti) {
    return undefined;
  }

  const options = Array.isArray(parsedJson?.options) ? parsedJson.options : [];
  const selected = options
    .filter(
      (option) => option && typeof option === "object" && (option as { selected?: unknown }).selected === true
    )
    .map((option) => (option as { value?: unknown }).value)
    .filter((value): value is string => typeof value === "string");

  return isMulti ? selected : (selected[0] ?? "");
}

/**
 * Sets the additional comment. An empty answer falls back to the question's
 * default option, so what's saved matches what the field shows.
 */
export function withAdditionalComment(
  answerJson: unknown,
  questionType: string,
  additionalComment: string,
  parsedJson?: Record<string, unknown>
): unknown {
  const answer = getAnswerValue(answerJson);
  const resolvedAnswer = isEmptyAnswerValue(answer)
    ? getDefaultAnswer(questionType, parsedJson) ?? answer ?? null
    : answer;

  if (answerJson && typeof answerJson === "object") {
    const record = answerJson as Record<string, unknown>;
    return {
      ...record,
      type: typeof record.type === "string" ? record.type : questionType,
      answer: resolvedAnswer,
      [ADDITIONAL_COMMENT_JSON_KEY]: additionalComment,
    };
  }

  return {
    type: questionType,
    answer: resolvedAnswer,
    [ADDITIONAL_COMMENT_JSON_KEY]: additionalComment,
  };
}
