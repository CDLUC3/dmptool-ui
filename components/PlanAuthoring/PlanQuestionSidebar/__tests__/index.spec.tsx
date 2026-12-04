import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import globalMessages from "@/messages/en-US/global.json";
import planAuthoringMessages from "@/messages/en-US/planAuthoring.json";
import { GuidanceSourceType } from "@/generated/graphql";
import PlanQuestionSidebar from "../index";
import type { PlanGuidanceSource } from "../../model";
import { makeComment } from "../../mocks";
import { toPreviewGuidanceSources } from "@/components/PlanPreview/previewGuidance";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

const messages = { ...globalMessages, ...planAuthoringMessages };

function source(
  id: string,
  type: GuidanceSourceType,
  shortName: string
): PlanGuidanceSource {
  return {
    id,
    type,
    label: `${shortName} guidance label`,
    shortName,
    bodyHtml: `<p>${shortName} says hello</p>`,
  };
}

const bestPractice = source("dmptool", GuidanceSourceType.BestPractice, "DMP Tool");
const templateOwner = source("nsf", GuidanceSourceType.TemplateOwner, "NSF");
const customizer = source("cdl", GuidanceSourceType.TemplateCustomizer, "CDL");
const userSelected = source("ucb", GuidanceSourceType.UserSelected, "UCB");
const selectedWithoutGuidance: PlanGuidanceSource = {
  ...source("yale", GuidanceSourceType.UserSelected, "Yale"),
  label: "Yale University",
  bodyHtml: "",
  noGuidance: true,
};

type SidebarProps = React.ComponentProps<typeof PlanQuestionSidebar>;

function renderSidebar(overrides: Partial<SidebarProps> = {}) {
  const props: SidebarProps = {
    questionTitleId: "question-title",
    // In the order toPlanAuthoringModel puts them
    sources: [templateOwner, customizer, bestPractice],
    comments: [],
    canCustomize: false,
    canComment: true,
    onAddComment: jest.fn().mockResolvedValue(undefined),
    onUpdateComment: jest.fn(),
    onDeleteComment: jest.fn().mockResolvedValue(undefined),
    onCustomize: jest.fn(),
    ...overrides,
  };
  const ui = (sidebarProps: SidebarProps) => (
    <NextIntlClientProvider locale="en-US" messages={messages} timeZone="UTC">
      <h3 id="question-title">What data will you collect</h3>
      <PlanQuestionSidebar {...sidebarProps} />
    </NextIntlClientProvider>
  );
  const view = render(ui(props));
  return {
    ...view,
    props,
    rerenderWith: (next: Partial<SidebarProps>) => view.rerender(ui({ ...props, ...next })),
  };
}

function guidancePill(name: string) {
  return within(screen.getByRole("radiogroup", { name: "Guidance sources" })).getByRole(
    "radio",
    { name }
  );
}

describe("PlanQuestionSidebar", () => {
  describe("default guidance tab", () => {
    it("opens on the first tab", () => {
      renderSidebar({ sources: [templateOwner, customizer, bestPractice] });

      expect(guidancePill("NSF")).toBeChecked();
      expect(screen.getByRole("heading", { level: 4, name: "NSF guidance label" })).toBeInTheDocument();
      expect(screen.getByText("NSF says hello")).toBeInTheDocument();
    });

    it.each([
      ["a customization preview", { kind: "org" as const, org: { uri: "https://ror.org/uci", displayName: "UC Irvine", displayAbbreviation: "UCI" } }],
      ["a template preview", {
        kind: "example" as const,
        example: { label: "Your org", shortName: "Your org", bodyHtml: "<p>Example</p>", noTemplateGuidanceNoteHtml: "" },
      }],
    ])("opens %s on the template owner, as on the plan page", (_preview, researcher) => {
      const sources = toPreviewGuidanceSources({
        tagIds: [1],
        guidance: {
          bestPractice: [{ tagId: 1, guidanceText: "<p>Best practice</p>" }],
          owner: [{ tagId: 1, guidanceText: "<p>NIH tag</p>" }],
          org: [{ tagId: 1, guidanceText: "<p>UCI tag</p>" }],
        },
        owner: { uri: "https://ror.org/nih", displayName: "National Institutes of Health", displayAbbreviation: "NIH" },
        researcher,
      });

      renderSidebar({ sources });

      expect(guidancePill("NIH")).toBeChecked();
      expect(screen.getByText("NIH tag")).toBeInTheDocument();
    });

    it("doesn't prefer the user's own org, so every viewer opens on the same tab", () => {
      renderSidebar({ sources: [bestPractice, customizer] });

      expect(guidancePill("DMP Tool")).toBeChecked();
    });

    it("opens on the first tab whatever its type", () => {
      renderSidebar({ sources: [userSelected, bestPractice] });

      expect(guidancePill("UCB")).toBeChecked();
    });

    it("skips a tab that has no guidance for the question", () => {
      renderSidebar({ sources: [selectedWithoutGuidance, bestPractice] });

      expect(guidancePill("DMP Tool")).toBeChecked();
    });

    it("points to Customize when the question has none", () => {
      renderSidebar({ sources: [], canCustomize: true });

      expect(screen.getByText(/No guidance for this question yet/)).toBeInTheDocument();
    });

    it("says the template has none when Customize is hidden", () => {
      renderSidebar({ sources: [], canCustomize: false });

      expect(
        screen.getByText("There is no guidance available on this template.")
      ).toBeInTheDocument();
    });
  });

  it.each<[GuidanceSourceType, PlanGuidanceSource]>([
    [GuidanceSourceType.BestPractice, bestPractice],
    [GuidanceSourceType.TemplateOwner, templateOwner],
    [GuidanceSourceType.TemplateCustomizer, customizer],
    [GuidanceSourceType.UserSelected, userSelected],
  ])("uses the resolver label for %s guidance", (_type, guidance) => {
    renderSidebar({ sources: [guidance] });

    expect(
      screen.getByRole("heading", { level: 4, name: guidance.label })
    ).toBeInTheDocument();
  });

  it("explains why an added org's tab has no guidance for the question", async () => {
    const user = userEvent.setup();
    renderSidebar({ sources: [bestPractice, selectedWithoutGuidance] });

    await user.click(guidancePill("Yale"));

    expect(
      await screen.findByText(
        "Yale University has no guidance for this question."
      )
    ).toBeInTheDocument();
  });

  it("shows another source's guidance when its pill is selected", async () => {
    const user = userEvent.setup();
    renderSidebar();

    await user.click(guidancePill("DMP Tool"));

    expect(await screen.findByText("DMP Tool says hello")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 4,
        name: "DMP Tool guidance label",
      })
    ).toBeInTheDocument();
  });

  describe("when guidance is refreshed", () => {
    it("keeps the open comments and the selected source", async () => {
      const user = userEvent.setup();
      const { rerenderWith } = renderSidebar({ comments: [makeComment()] });
      await user.click(guidancePill("DMP Tool"));
      await user.click(screen.getByRole("button", { name: /Show comments/ }));

      rerenderWith({
        comments: [makeComment()],
        sources: [{ ...bestPractice }, { ...templateOwner }, { ...customizer }],
      });

      expect(screen.getByText("First comment")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Hide comments/ }));
      expect(guidancePill("DMP Tool")).toBeChecked();
    });

    it("falls back to the default source when the selected one is gone", async () => {
      const user = userEvent.setup();
      const { rerenderWith } = renderSidebar();
      await user.click(guidancePill("DMP Tool"));

      rerenderWith({ sources: [templateOwner, customizer] });

      expect(guidancePill("NSF")).toBeChecked();
      expect(screen.getByText("NSF says hello")).toBeInTheDocument();
    });
  });

  describe("Customize", () => {
    it("is offered and calls onCustomize when allowed", async () => {
      const user = userEvent.setup();
      const { props } = renderSidebar({ canCustomize: true });

      await user.click(screen.getByRole("button", { name: "+ Customize" }));

      expect(props.onCustomize).toHaveBeenCalledTimes(1);
    });

    it("is hidden when not allowed", () => {
      renderSidebar({ canCustomize: false });

      expect(screen.queryByRole("button", { name: "+ Customize" })).not.toBeInTheDocument();
    });
  });

  describe("comment count", () => {
    it("reads '{n} comments'", () => {
      renderSidebar({
        comments: [makeComment(), makeComment({ id: "answer-2" }), makeComment({ id: "feedback-1" })],
      });

      expect(screen.getByRole("button", { name: /Show comments/ })).toHaveTextContent(
        "Show comments3 comments"
      );
    });

    it("reads '1 comment'", () => {
      renderSidebar({ comments: [makeComment()] });

      expect(screen.getByRole("button", { name: /Show comments/ })).toHaveTextContent(
        "Show comments1 comment"
      );
    });

    it("shows no count without comments", () => {
      renderSidebar({ comments: [] });

      expect(screen.getByRole("button", { name: /Show comments/ })).toHaveTextContent(
        /^Show comments$/
      );
    });
  });

  describe("comments panel", () => {
    it("opens the comments and closes again", async () => {
      const user = userEvent.setup();
      renderSidebar({ comments: [makeComment()] });

      const toggle = screen.getByRole("button", { name: /Show comments/ });
      expect(toggle).toHaveAttribute("aria-expanded", "false");

      await user.click(toggle);

      expect(await screen.findByText("First comment")).toBeInTheDocument();
      const hide = screen.getByRole("button", { name: /Hide comments/ });
      expect(hide).toHaveAttribute("aria-expanded", "true");

      await user.click(hide);
      expect(screen.queryByText("First comment")).not.toBeInTheDocument();
      expect(screen.getByText("NSF says hello")).toBeInTheDocument();
    });

    it("adds a comment and shows the updated list", async () => {
      const user = userEvent.setup();
      const { props, rerenderWith } = renderSidebar({ comments: [makeComment()] });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await screen.findByText("First comment");

      const composer = screen.getByRole("textbox", { name: "Add a comment" });
      await user.type(composer, "  Second comment  ");
      await user.click(screen.getByRole("button", { name: "Comment" }));

      expect(props.onAddComment).toHaveBeenCalledWith("Second comment");
      await waitFor(() => expect(composer).toHaveValue(""));

      rerenderWith({
        comments: [makeComment(), makeComment({ id: "answer-2", text: "Second comment" })],
      });

      expect(screen.getByText("Second comment")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    });

    it("edits a comment", async () => {
      const user = userEvent.setup();
      const edited = makeComment({ text: "Edited comment", isEdited: true });
      const onUpdateComment = jest.fn().mockResolvedValue(edited);
      renderSidebar({ comments: [makeComment()], onUpdateComment });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await user.click(await screen.findByRole("button", { name: "Edit" }));

      const editor = screen.getByRole("textbox", { name: "Edit comment" });
      expect(editor).toHaveValue("First comment");
      await user.clear(editor);
      await user.type(editor, "Edited comment");
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(onUpdateComment).toHaveBeenCalledWith("answer-1", "Edited comment");
      expect(await screen.findByText("Edited comment")).toBeInTheDocument();
      expect(screen.getByText("2 days ago (edited)")).toBeInTheDocument();
      expect(screen.queryByRole("textbox", { name: "Edit comment" })).not.toBeInTheDocument();
    });

    it("cancels an edit without saving", async () => {
      const user = userEvent.setup();
      const onUpdateComment = jest.fn();
      renderSidebar({ comments: [makeComment()], onUpdateComment });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await user.click(await screen.findByRole("button", { name: "Edit" }));
      await user.type(screen.getByRole("textbox", { name: "Edit comment" }), " more");
      await user.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onUpdateComment).not.toHaveBeenCalled();
      expect(screen.getByText("First comment")).toBeInTheDocument();
    });

    it("restores the comment and shows an error when an edit fails", async () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      const user = userEvent.setup();
      renderSidebar({
        comments: [makeComment()],
        onUpdateComment: jest.fn().mockRejectedValue(new Error("forbidden")),
      });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await user.click(await screen.findByRole("button", { name: "Edit" }));
      const editor = screen.getByRole("textbox", { name: "Edit comment" });
      await user.clear(editor);
      await user.type(editor, "Nope");
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to update comment. Try again."
      );
    });

    it("deletes a comment", async () => {
      const user = userEvent.setup();
      const onDeleteComment = jest.fn().mockResolvedValue(undefined);
      renderSidebar({ comments: [makeComment()], onDeleteComment });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await user.click(await screen.findByRole("button", { name: "Delete" }));

      expect(onDeleteComment).toHaveBeenCalledWith("answer-1");
      await waitFor(() => {
        expect(screen.queryByText("First comment")).not.toBeInTheDocument();
      });
      expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
    });

    it("puts the comment back and shows an error when a delete fails", async () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      const user = userEvent.setup();
      renderSidebar({
        comments: [makeComment()],
        onDeleteComment: jest.fn().mockRejectedValue(new Error("forbidden")),
      });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      await user.click(await screen.findByRole("button", { name: "Delete" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to delete comment. Try again."
      );
      expect(screen.getByText("First comment")).toBeInTheDocument();
    });

    it("shows Edit and Delete per comment permissions", async () => {
      const user = userEvent.setup();
      renderSidebar({
        comments: [
          makeComment({ id: "answer-1", text: "Mine", canEdit: true, canDelete: true }),
          makeComment({ id: "answer-2", text: "Moderated", canEdit: false, canDelete: true }),
          makeComment({ id: "feedback-1", text: "Theirs", canEdit: false, canDelete: false, isFeedback: true }),
        ],
      });

      await user.click(screen.getByRole("button", { name: /Show comments/ }));
      const [mine, moderated, theirs] = await screen.findAllByRole("listitem");

      expect(within(mine).getByRole("button", { name: "Edit" })).toBeInTheDocument();
      expect(within(mine).getByRole("button", { name: "Delete" })).toBeInTheDocument();
      expect(within(moderated).queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
      expect(within(moderated).getByRole("button", { name: "Delete" })).toBeInTheDocument();
      expect(within(theirs).queryByRole("button")).not.toBeInTheDocument();
      expect(theirs).toHaveTextContent("(admin)");
    });
  });

  it("is labelled by the sidebar label and the question title", () => {
    renderSidebar();

    expect(
      screen.getByRole("group", {
        name: "Question guidance and comments What data will you collect",
      })
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderSidebar({ canCustomize: true, comments: [makeComment()] });

    expect(await axe(container)).toHaveNoViolations();
  });
});
