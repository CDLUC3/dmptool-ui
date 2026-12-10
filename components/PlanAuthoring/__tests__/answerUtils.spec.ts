import {
  getAnswerValue,
  getAdditionalCommentValue,
  getOptions,
  hasAdditionalCommentKey,
  isFilledAnswer,
  withAdditionalComment,
} from "../answerUtils";

describe("answerUtils", () => {
  describe("isFilledAnswer", () => {
    it("treats empty or null text and textArea answers as unanswered", () => {
      expect(isFilledAnswer({ type: "text", answer: "" })).toBe(false);
      expect(isFilledAnswer({ type: "textArea", answer: null })).toBe(false);
      expect(isFilledAnswer({ type: "textArea" })).toBe(false);
    });

    it("counts any other answer object, as the server's progress does", () => {
      expect(isFilledAnswer({ type: "text", answer: "x" })).toBe(true);
      expect(isFilledAnswer({ type: "checkBoxes", answer: [] })).toBe(true);
      expect(isFilledAnswer({ type: "date", answer: null })).toBe(true);
    });

    it("treats a missing or non-object answer as unanswered", () => {
      expect(isFilledAnswer(null)).toBe(false);
      expect(isFilledAnswer(undefined)).toBe(false);
      expect(isFilledAnswer("text")).toBe(false);
    });
  });

  describe("getOptions", () => {
    it("returns an empty list when options are missing or not an array", () => {
      expect(getOptions({})).toEqual([]);
      expect(getOptions({ options: "nope" })).toEqual([]);
    });

    it("normalizes label/value and drops incomplete entries", () => {
      expect(
        getOptions({
          options: [
            { label: "Yes", value: "yes" },
            { text: "Maybe" },
            { label: "" },
            null,
          ],
        })
      ).toEqual([
        { label: "Yes", value: "yes" },
        { label: "Maybe", value: "Maybe" },
      ]);
    });
  });

  describe("getAnswerValue", () => {
    it("returns primitives as-is and unwraps answer objects", () => {
      expect(getAnswerValue("hello")).toBe("hello");
      expect(getAnswerValue(null)).toBeNull();
      expect(getAnswerValue({ answer: "yes" })).toBe("yes");
      expect(getAnswerValue({ answer: ["a", "b"] })).toEqual(["a", "b"]);
    });
  });

  describe("getAdditionalCommentValue", () => {
    it("returns the additional-comment string or empty when missing", () => {
      expect(getAdditionalCommentValue({ comment: "note" })).toBe("note");
      expect(getAdditionalCommentValue({ answer: "yes" })).toBe("");
      expect(getAdditionalCommentValue(null)).toBe("");
      expect(getAdditionalCommentValue({ comment: 12 })).toBe("");
    });
  });

  describe("hasAdditionalCommentKey", () => {
    it("detects the legacy comment key on answer JSON", () => {
      expect(hasAdditionalCommentKey({ comment: "" })).toBe(true);
      expect(hasAdditionalCommentKey({ answer: "yes" })).toBe(false);
      expect(hasAdditionalCommentKey(null)).toBe(false);
    });
  });

  describe("withAdditionalComment", () => {
    it("preserves type and answer while setting the comment JSON key", () => {
      expect(
        withAdditionalComment(
          { type: "radioButtons", answer: "mixed" },
          "radioButtons",
          "split explained"
        )
      ).toEqual({
        type: "radioButtons",
        answer: "mixed",
        comment: "split explained",
      });
    });

    it("builds a typed object when draft is missing", () => {
      expect(withAdditionalComment(null, "text", "note")).toEqual({
        type: "text",
        answer: null,
        comment: "note",
      });
    });

    describe("select box default option", () => {
      const parsedJson = {
        type: "selectBox",
        options: [
          { label: "Oregon", value: "Oregon" },
          { label: "California", value: "California", selected: true },
        ],
      };

      it.each([
        ["missing", null],
        ["null", { type: "selectBox", answer: null }],
        ["empty", { type: "selectBox", answer: "" }],
      ])("uses the default option when the answer is %s", (_label, draft) => {
        expect(withAdditionalComment(draft, "selectBox", "note", parsedJson)).toEqual({
          type: "selectBox",
          answer: "California",
          comment: "note",
        });
      });

      it("keeps a chosen answer over the default option", () => {
        expect(
          withAdditionalComment(
            { type: "selectBox", answer: "Oregon" },
            "selectBox",
            "note",
            parsedJson
          )
        ).toEqual({ type: "selectBox", answer: "Oregon", comment: "note" });
      });

      it("saves an empty string when no option is marked selected", () => {
        expect(
          withAdditionalComment(null, "selectBox", "note", {
            type: "selectBox",
            options: [{ label: "Oregon", value: "Oregon" }],
          })
        ).toEqual({ type: "selectBox", answer: "", comment: "note" });
      });
    });

    describe("radio buttons default option", () => {
      const parsedJson = {
        type: "radioButtons",
        options: [
          { label: "Yes", value: "Yes", selected: true },
          { label: "No", value: "No" },
        ],
      };

      it.each([
        ["missing", null],
        ["null", { type: "radioButtons", answer: null }],
        ["empty", { type: "radioButtons", answer: "" }],
      ])("uses the default option when the answer is %s", (_label, draft) => {
        expect(withAdditionalComment(draft, "radioButtons", "note", parsedJson)).toEqual({
          type: "radioButtons",
          answer: "Yes",
          comment: "note",
        });
      });

      it("saves an empty string when no option is marked selected", () => {
        expect(
          withAdditionalComment(null, "radioButtons", "note", {
            type: "radioButtons",
            options: [{ label: "Yes", value: "Yes" }],
          })
        ).toEqual({ type: "radioButtons", answer: "", comment: "note" });
      });
    });

    describe.each(["checkBoxes", "multiselectBox"])("%s default options", (questionType) => {
      const parsedJson = {
        type: questionType,
        options: [
          { label: "Alpha", value: "Alpha", selected: true },
          { label: "Beta", value: "Beta" },
          { label: "Gamma", value: "Gamma", selected: true },
        ],
      };

      it.each([
        ["missing", null],
        ["null", { type: questionType, answer: null }],
      ])("uses every default option when the answer is %s", (_label, draft) => {
        expect(withAdditionalComment(draft, questionType, "note", parsedJson)).toEqual({
          type: questionType,
          answer: ["Alpha", "Gamma"],
          comment: "note",
        });
      });

      it("keeps a chosen answer, including an empty one, over the defaults", () => {
        expect(
          withAdditionalComment({ type: questionType, answer: ["Beta"] }, questionType, "note", parsedJson)
        ).toEqual({ type: questionType, answer: ["Beta"], comment: "note" });
        expect(
          withAdditionalComment({ type: questionType, answer: [] }, questionType, "note", parsedJson)
        ).toEqual({ type: questionType, answer: [], comment: "note" });
      });

      it("saves an empty array when no option is marked selected", () => {
        expect(
          withAdditionalComment(null, questionType, "note", {
            type: questionType,
            options: [{ label: "Alpha", value: "Alpha" }],
          })
        ).toEqual({ type: questionType, answer: [], comment: "note" });
      });
    });
  });
});
