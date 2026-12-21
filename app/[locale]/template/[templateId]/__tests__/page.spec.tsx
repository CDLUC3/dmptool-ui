// Mock useFormatter and useTranslations from next-intl
jest.mock("next-intl", () => ({
  useTranslations: jest.fn(() => Object.assign(jest.fn((key) => key), {
    rich: jest.fn((key, values = {}) =>
      [key, ...Object.values(values).filter((value) => typeof value === "string")].join(" ")
    ),
  })),
}));
import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@/utils/test-utils";
import { useQuery, useMutation } from '@apollo/client/react';
import {
  CreateTemplateVersionDocument,
  TemplateDocument,
  TemplateVersionsDocument,
  SectionDocument,
} from "@/generated/graphql";
import { useToast } from "@/context/ToastContext";
import { useParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import logECS from "@/utils/clientLogger";
import TemplateEditPage from "../page";
import { updateTemplateAction, updateSectionDisplayOrderAction } from "../actions";
import {
  archiveTemplateStub,
  renameArchivedTemplateStub,
  unarchiveTemplateStub,
  useArchivedTemplatesStub,
} from "../../archivedTemplatesTempStub";
import { mockScrollIntoView, mockScrollTo } from "@/__mocks__/common";
import { axe, toHaveNoViolations } from "jest-axe";

expect.extend(toHaveNoViolations);

jest.mock("next/link", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const MockLink = ({ children, href }: any) => <a href={href}>{children}</a>;
  MockLink.displayName = "MockNextLink";
  return MockLink;
});

// Mock useFormatter and useTranslations from next-intl
jest.mock("next-intl", () => ({
  useFormatter: jest.fn(() => ({
    dateTime: jest.fn(() => "01-01-2023"),
  })),
  useTranslations: jest.fn(() => Object.assign(jest.fn((key) => key), {
    // Echo the string values so tests can check what was interpolated
    rich: jest.fn((key, values = {}) =>
      [key, ...Object.values(values).filter((value) => typeof value === "string")].join(" ")
    ),
  })),
}));

// Mock Apollo Client hooks
jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
}));

// Mock the useTemplateQuery hook
jest.mock("@/generated/graphql", () => ({
  ...jest.requireActual("@/generated/graphql"),
  TemplateVersionType: { Draft: "DRAFT", Published: "PUBLISHED" },
  TemplateVisibility: { Organization: "ORGANIZATION", Public: "PUBLIC" },
}));

jest.mock("../actions/index", () => ({
  updateTemplateAction: jest.fn(),
  updateSectionDisplayOrderAction: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useParams: jest.fn(),
}));

// TEMP-84-STUB
jest.mock("../../archivedTemplatesTempStub", () => ({
  archiveTemplateStub: jest.fn(),
  unarchiveTemplateStub: jest.fn(),
  renameArchivedTemplateStub: jest.fn(),
  useArchivedTemplatesStub: jest.fn(() => []),
}));

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
}));

const mockToast = {
  add: jest.fn(),
};

const mockUseRouter = useRouter as jest.Mock;

jest.mock("@/components/BackButton", () => {
  return {
    __esModule: true,
    default: () => <div>Mocked Back Button</div>,
  };
});

// The Links section is tested in components/TemplateLinks; here we only check when the page shows it
jest.mock("@/components/TemplateLinks", () => {
  return {
    __esModule: true,
    default: ({ templateId }: { templateId: number }) => (
      <div data-testid="mock-template-links">Template links for {templateId}</div>
    ),
  };
});

const mockArchiveTemplateData = {
  data: {
    archiveTemplate: {
      id: 15,
      name: "Test template",
      errors: {
        general: "Template could not be archived",
      },
    },
  },
};

const mockArchivedTemplate = {
  id: 123,
  name: "DMP Template from Dataverse",
  ownerDisplayName: null,
  archivedByName: null,
  archivedAt: "2026-12-17T10:00:00.000Z",
};

const mockSectionData = {
  id: 79,
  name: "Data Description",
  displayOrder: 1,
  questions: [
    {
      id: 1,
      displayOrder: 1,
      questionText: "Email field",
    },
    {
      id: 2,
      displayOrder: 2,
      questionText: "Process and Procedures",
    },
  ],
};

const mockTemplateData: {
  name: string;
  id: number | null; // Allow `id` to be `number` or `null`
  latestPublishVisibility: string;
  description: string;
  errors: null;
  latestPublishVersion: string;
  latestPublishDate: string;
  created: string;
  sections: {
    id: number;
    displayOrder: number;
    name: string;
    questions: {
      errors: null;
      displayOrder: number;
      guidanceText: string;
      id: number;
      questionText: string;
    }[];
  }[];
} = {
  name: "DMP Template from Dataverse",
  id: 15,
  latestPublishVisibility: "ORGANIZATION",
  description: "DMP Template from Dataverse",
  errors: null,
  latestPublishVersion: "v1",
  latestPublishDate: "1648835084000",
  created: "1412980160000",
  sections: [
    {
      id: 67,
      displayOrder: 1,
      name: "Data description",
      questions: [
        {
          errors: null,
          displayOrder: 1,
          guidanceText: '<p><br><a href="http://thedata.org/book/data-management-plan">Dataverse page on DMPs</a></p>',
          id: 67,
          questionText:
            "Briefly describe nature &amp; scale of data {simulated, observed, experimental information; samples; publications; physical collections; software; models} generated or collected.",
        },
      ],
    },
    {
      id: 68,
      displayOrder: 1,
      name: "NFS",
      questions: [
        {
          errors: null,
          displayOrder: 1,
          guidanceText: "Guidance text",
          id: 67,
          questionText: "National Science Foundation",
        },
      ],
    },
  ],
};

const mockTemplateVersions = [
  { version: "v1", versionType: "PUBLISHED", visibility: "ORGANIZATION", created: "1648835084000" },
];

// Cast with jest.mocked utility
const mockUseQuery = jest.mocked(useQuery);
const mockUseMutation = jest.mocked(useMutation);

const setupMocks = () => {
  // Create stable references OUTSIDE mockImplementation
  const stableTemplateQueryReturn = {
    data: { template: mockTemplateData },
    loading: false,
    error: null,
  };

  const stableVersionsQueryReturn = {
    data: { templateVersions: mockTemplateVersions },
    loading: false,
    error: null,
    refetch: jest.fn(),
  };

  mockUseQuery.mockImplementation((document) => {
    if (document === TemplateDocument) {
      return stableTemplateQueryReturn as any;
    }
    if (document === TemplateVersionsDocument) {
      return stableVersionsQueryReturn as any;
    }
    if (document === SectionDocument) {
      return {
        data: {
          section: mockSectionData,
        },
        loading: false,
        error: null,
        refetch: jest.fn(),
      };
    }
    return {
      data: null,
      loading: false,
      error: undefined
    };
  });

  const mockMutationFn = jest.fn().mockResolvedValue({
    data: {
      key: 'value'
    },
  });

  mockUseMutation.mockImplementation((document) => {
    if (document === CreateTemplateVersionDocument) {
      return [
        mockMutationFn,
        { loading: false, error: undefined }
      ] as any;
    }

    return [jest.fn(), { loading: false, error: undefined }] as any;
  });
};
describe("TemplateEditPage", () => {
  beforeEach(() => {
    setupMocks();
    jest.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = mockScrollIntoView;
    mockScrollTo();
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    mockUseRouter.mockReturnValue({
      push: jest.fn(),
    });

    (useToast as jest.Mock).mockReturnValue(mockToast);

    jest.mocked(useArchivedTemplatesStub).mockReturnValue([]);
    jest.mocked(archiveTemplateStub).mockResolvedValue({
      data: { archiveTemplate: { id: 123, name: "DMP Template from Dataverse", errors: { general: null } } },
    });
    jest.mocked(unarchiveTemplateStub).mockResolvedValue({
      data: { unarchiveTemplate: { id: 123, errors: { general: null } } },
    });
  });

  it("should render loading state", async () => {
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return {
          data: null,
          loading: true,
          error: null,
        } as any;
      }
      if (document === SectionDocument) {
        return {
          data: {
            section: mockSectionData,
          },
          loading: false,
          error: null,
          refetch: jest.fn(),
        };
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    render(<TemplateEditPage />);

    expect(screen.getByText("messaging.loading")).toBeInTheDocument();
  });

  it("should render data returned from template query correctly", async () => {
    render(<TemplateEditPage />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("DMP Template from Dataverse");

    const versionText = screen.getByText(/version: v1/i);
    expect(versionText).toBeInTheDocument();

    const lastUpdatedText = screen.getByText(/lastUpdated: 01-01-2023/i);
    expect(lastUpdatedText).toBeInTheDocument();

    const viewHistory = screen.getByRole("link", { name: "links.viewHistory" });
    expect(viewHistory).toHaveAttribute("href", "/template/123/history");

    // Find all section cards
    const sectionCards = screen.getAllByTestId("section-edit-card");

    // Find the card that contains 'Data description'
    const sectionCard1 = sectionCards.find((card) => within(card).queryByText("Data Description"));

    expect(sectionCard1).toBeInTheDocument();

    const questionCards = screen.getAllByTestId("question-edit-card");

    const questionCard1 = questionCards.find((card) => within(card).queryByText("Process and Procedures"));
    expect(questionCard1).toBeInTheDocument();
  });

  it("should close dialog when 'Publish template' form submitted", async () => {

    const mockMutationFn = jest.fn().mockResolvedValueOnce({
      data: {
        createTemplateVersion: {
          errors: {
            general: null,
          },
        },
      },
    });

    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });

    render(<TemplateEditPage />);

    // Open publish modal
    const publishTemplateButton = screen.getByRole("button", { name: "button.publishTemplate" });

    // Click to open publish modal
    await act(async () => {
      fireEvent.click(publishTemplateButton);
    });

    // Should show visibility "Organization" as selected, since the template was previously published with that visibility setting
    const privateOption = screen.getByTestId("visPrivate");
    expect(privateOption).toHaveAttribute("data-selected", "true");

    // Fill in change log
    const textarea = screen.getByTestId("changeLog");
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Some change log" } });
    });

    // To select the "public" radio button:
    const publicRadio = screen.getByDisplayValue("public");

    await act(async () => {
      fireEvent.click(publicRadio);
    });

    // Submit the publish form
    const saveAndPublishButton = screen.getByRole("button", { name: "button.saveAndPublish" });
    await act(async () => {
      fireEvent.click(saveAndPublishButton);
    });

    // Wait for mutation response
    await waitFor(() => {
      //Should have hidden the dialog window again
      const modalElement = screen.queryByTestId("modal");
      expect(modalElement).toBeNull();
    });
  });

  it("should update the visibility text when publish visibility changes", async () => {
    render(<TemplateEditPage />);

    // Simulate the user triggering the publishTemplate button
    const publishTemplateButton = screen.getByRole("button", { name: /button.publishtemplate/i });
    fireEvent.click(publishTemplateButton);
    await waitFor(() => {
      expect(screen.getByTestId("visPublic")).toBeInTheDocument();
    });

    const publicOption = screen.getByTestId("visPublic");
    const privateOption = screen.getByTestId("visPrivate");

    expect(publicOption).toBeInTheDocument();
    expect(privateOption).toBeInTheDocument();

    // Test the public option
    fireEvent.click(publicOption);
    await waitFor(() => {
      const visBullet = screen.getByTestId("visText");
      expect(visBullet).toBeInTheDocument();
      expect(visBullet).toHaveTextContent("bullet.publishingTemplate3");
    });

    // Test the Private Option
    fireEvent.click(privateOption);
    await waitFor(() => {
      const visBullet = screen.getByTestId("visText");
      expect(visBullet).toBeInTheDocument();
      expect(visBullet).toHaveTextContent("bullet.publishingTemplate3Private");
    });
  });

  it("should display draft status when there is no publish date", async () => {
    const mockTemplateDataWithNoPublishDate = {
      __typename: "Template",
      id: 395,
      name: "Test Template",
      description: null,
      errors: {
        __typename: "TemplateErrors",
        general: null,
        name: null,
        ownerId: null
      },
      latestPublishVersion: "",
      latestPublishDate: null,
      created: "2026-01-06 16:02:26",
      sections: [
        {
          __typename: "Section",
          id: 1815,
          name: "Section One",
          bestPractice: false,
          displayOrder: 1,
          isDirty: false,
          questions: [
            {
              __typename: "Question",
              errors: {
                __typename: "QuestionErrors",
                general: null,
              },
              displayOrder: 1,
              guidanceText: "",
              id: 3688,
              questionText: "Text area question123",
              sectionId: 1815,
              templateId: 395
            }
          ]
        }
      ],
      owner: {
        __typename: "Affiliation",
        displayName: "California Digital Library (cdlib.org)",
        id: 1
      },
      latestPublishVisibility: "PUBLIC",
      bestPractice: false,
      isDirty: true
    };

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateDataWithNoPublishDate },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    render(<TemplateEditPage />);

    expect(screen.getByText("status.draft")).toBeInTheDocument();
  });

  it("should display published status when there is a publish date and isDirty is false", async () => {
    const mockPublishedTemplateWithNoEdits = {
      __typename: "Template",
      id: 395,
      name: "Test Template",
      description: null,
      errors: {
        __typename: "TemplateErrors",
        general: null,
        name: null,
        ownerId: null
      },
      latestPublishVersion: "",
      latestPublishDate: "1767715403000",
      created: "2026-01-06 16:02:26",
      sections: [
        {
          __typename: "Section",
          id: 1815,
          name: "Section One",
          bestPractice: false,
          displayOrder: 1,
          isDirty: false,
          questions: [
            {
              __typename: "Question",
              errors: {
                __typename: "QuestionErrors",
                general: null,
              },
              displayOrder: 1,
              guidanceText: "",
              id: 3688,
              questionText: "Text area question123",
              sectionId: 1815,
              templateId: 395
            }
          ]
        }
      ],
      owner: {
        __typename: "Affiliation",
        displayName: "California Digital Library (cdlib.org)",
        id: 1
      },
      latestPublishVisibility: "PUBLIC",
      bestPractice: false,
      isDirty: false
    };

    const stableTemplateQueryReturn = {
      data: { template: mockPublishedTemplateWithNoEdits },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    render(<TemplateEditPage />);


    expect(screen.getByText("status.published")).toBeInTheDocument();
  });

  it("should display \"Unpublished changes\" status when there is a publish date and isDirty is true", async () => {
    const mockPublishedTemplateWithNoEdits = {
      __typename: "Template",
      id: 395,
      name: "Test Template",
      description: null,
      errors: {
        __typename: "TemplateErrors",
        general: null,
        name: null,
        ownerId: null
      },
      latestPublishVersion: "",
      latestPublishDate: "1767715403000",
      created: "2026-01-06 16:02:26",
      sections: [
        {
          __typename: "Section",
          id: 1815,
          name: "Section One",
          bestPractice: false,
          displayOrder: 1,
          isDirty: false,
          questions: [
            {
              __typename: "Question",
              errors: {
                __typename: "QuestionErrors",
                general: null,
              },
              displayOrder: 1,
              guidanceText: "",
              id: 3688,
              questionText: "Text area question123",
              sectionId: 1815,
              templateId: 395
            }
          ]
        }
      ],
      owner: {
        __typename: "Affiliation",
        displayName: "California Digital Library (cdlib.org)",
        id: 1
      },
      latestPublishVisibility: "PUBLIC",
      bestPractice: false,
      isDirty: true
    };

    const stableTemplateQueryReturn = {
      data: { template: mockPublishedTemplateWithNoEdits },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      return {
        data: null,
        loading: false,
        error: undefined
      };
    });
    render(<TemplateEditPage />);

    expect(screen.getByText("status.unpublishedChanges")).toBeInTheDocument();
  });

  it("should display errors.saveTemplate error message if no result when calling saveTemplate", async () => {
    const mockMutationFn = jest.fn().mockResolvedValueOnce({
      data: null
    });

    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Open publish modal
    const publishTemplateButton = screen.getByRole("button", { name: "button.publishTemplate" });
    await act(async () => {
      fireEvent.click(publishTemplateButton);
    });

    // Fill in change log
    const textarea = screen.getByTestId("changeLog");
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Some change log" } });
    });

    // To select the "public" radio button:
    const publicRadio = screen.getByDisplayValue("public");

    await act(async () => {
      fireEvent.click(publicRadio);
    });

    // Submit the publish form
    const saveAndPublishButton = screen.getByRole("button", { name: "button.saveAndPublish" });
    await act(async () => {
      fireEvent.click(saveAndPublishButton);
    });

    // Wait for the error to be added to the page
    await waitFor(() => {
      expect(screen.getByText("errors.saveTemplateError")).toBeInTheDocument();
    });
  });

  it("should show visibility error when publishing without selecting visibility", async () => {
    const mockMutationFn = jest.fn();

    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });

    const stableTemplateQueryReturn = {
      data: { template: { ...mockTemplateData, latestPublishDate: null } },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<TemplateEditPage />);

    fireEvent.click(screen.getByRole("button", { name: /button.publishtemplate/i }));
    fireEvent.change(screen.getByTestId("changeLog"), { target: { value: "This is a test comment." } });
    fireEvent.click(screen.getByRole("button", { name: /button.saveandpublish/i }));

    await waitFor(() => {
      expect(screen.getByText("messages.errors.selectVisibilityError")).toBeInTheDocument();
    });
    expect(mockMutationFn).not.toHaveBeenCalled();
    expect(screen.queryByTestId("lastPublishedVisibility")).not.toBeInTheDocument();
  });

  it("should show the change log error when publishing without a change log", async () => {
    render(<TemplateEditPage />);

    fireEvent.click(screen.getByRole("button", { name: /button.publishtemplate/i }));
    fireEvent.click(screen.getByRole("button", { name: /button.saveandpublish/i }));

    await waitFor(() => {
      expect(screen.getByText("messages.errors.changeLogRequiredError")).toBeInTheDocument();
    });
  });

  it("should show the last published visibility when the template was published before", async () => {
    render(<TemplateEditPage />);

    fireEvent.click(screen.getByRole("button", { name: /button.publishtemplate/i }));

    await waitFor(() => {
      expect(screen.getByTestId("lastPublishedVisibility")).toHaveTextContent("lastPublishedVisibility v1");
    });
  });

  it("should base the last published note and default visibility on the last published version, not a later draft", async () => {
    const templateAfterDraft = {
      ...mockTemplateData,
      latestPublishVersion: "v3",
      latestPublishVisibility: "ORGANIZATION",
    };
    const versions = [
      { version: "v3", versionType: "DRAFT", visibility: "ORGANIZATION", created: "1700000000000" },
      { version: "v10", versionType: "PUBLISHED", visibility: "PUBLIC", created: "1690000000000" },
      { version: "v9", versionType: "PUBLISHED", visibility: "ORGANIZATION", created: "1680000000000" },
    ];
    const stableTemplateQueryReturn = { data: { template: templateAfterDraft }, loading: false, error: null };
    const stableVersionsQueryReturn = { data: { templateVersions: versions }, loading: false, error: null, refetch: jest.fn() };

    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) return stableTemplateQueryReturn as any;
      if (document === TemplateVersionsDocument) return stableVersionsQueryReturn as any;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<TemplateEditPage />);

    fireEvent.click(screen.getByRole("button", { name: /button.publishtemplate/i }));

    await waitFor(() => {
      expect(screen.getByTestId("lastPublishedVisibility")).toHaveTextContent("v10");
    });
    expect(screen.getByTestId("lastPublishedVisibility")).toHaveTextContent("radioBtn.public");
    expect(screen.getByTestId("visPublic")).toHaveAttribute("data-selected", "true");
  });

  it("should set correct error when useCreate returns error", async () => {

    const mockMutationFn = jest.fn(() => Promise.reject(new Error("Mutation failed")));

    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });


    render(<TemplateEditPage />);


    // Simulate the user triggering the publishTemplate button
    const publishTemplateButton = screen.getByRole("button", { name: /button.publishtemplate/i });
    fireEvent.click(publishTemplateButton);

    // Locate the textarea using data-testid
    const textarea = screen.getByTestId("changeLog");

    // Simulate user typing into the textarea
    fireEvent.change(textarea, { target: { value: "This is a test comment." } });

    const saveAndPublishButton = screen.getByRole("button", { name: /button.saveandpublish/i });
    fireEvent.click(saveAndPublishButton);

    // Wait for the error to be added to the page
    await waitFor(() => {
      expect(screen.getByText("errors.saveTemplateError")).toBeInTheDocument();
    });
  });

  describe("archiving", () => {
    const openArchiveDialog = async () => {
      fireEvent.click(screen.getByTestId("archive-template"));
      return await screen.findByTestId("archive-dialog");
    };

    it("should ask for confirmation before archiving, explaining what archiving does", async () => {
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      expect(within(dialog).getByRole("heading", { name: "archiveDialog.heading" })).toBeInTheDocument();
      expect(within(dialog).getByText("archiveDialog.intro")).toBeInTheDocument();
      expect(within(dialog).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
        "archiveDialog.plansKeepWorking",
        "archiveDialog.removedFromOrganization",
        "archiveDialog.unpublished",
        "archiveDialog.recoverable",
      ]);
      expect(archiveTemplateStub).not.toHaveBeenCalled();
    });

    it("should not say the template will be unpublished when it isn't published", async () => {
      // The same object on every render, or the page keeps re-running its effect on `data`
      const unpublishedTemplate = { data: { template: { ...mockTemplateData, latestPublishDate: null } }, loading: false, error: null };
      const noData = { data: null, loading: false, error: undefined };
      mockUseQuery.mockImplementation((document) => (document === TemplateDocument ? unpublishedTemplate : noData) as any);
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      expect(within(dialog).queryByText("archiveDialog.unpublished")).not.toBeInTheDocument();
      expect(within(dialog).getAllByRole("listitem")).toHaveLength(3);
    });

    it("should close the dialog without archiving when Cancel is pressed", async () => {
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "buttons.cancel" }));

      await waitFor(() => {
        expect(screen.queryByTestId("archive-dialog")).not.toBeInTheDocument();
      });
      expect(archiveTemplateStub).not.toHaveBeenCalled();
    });

    it("should show that it's archiving, and not let the dialog be closed, until archiving finishes", async () => {
      let finishArchiving: (response: Awaited<ReturnType<typeof archiveTemplateStub>>) => void = () => {};
      jest.mocked(archiveTemplateStub).mockReturnValueOnce(new Promise((resolve) => {
        finishArchiving = resolve;
      }));
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "button.archiveTemplate" }));

      const archivingButton = await within(dialog).findByRole("button", { name: "button.archiving" });
      expect(within(archivingButton).getByTestId("spinner")).toBeInTheDocument();
      expect(within(dialog).getByRole("button", { name: "buttons.cancel" })).toBeDisabled();

      fireEvent.keyDown(dialog, { key: "Escape" });
      expect(screen.getByTestId("archive-dialog")).toBeInTheDocument();

      await act(async () => {
        finishArchiving({
          data: { archiveTemplate: { id: 123, name: "DMP Template from Dataverse", errors: { general: null } } },
        });
      });

      await waitFor(() => {
        expect(screen.queryByTestId("archive-dialog")).not.toBeInTheDocument();
      });
    });

    it("should archive the template, close the dialog, and show a loading screen while it goes to the templates page", async () => {
      // A navigation that hasn't finished yet
      mockUseRouter.mockReturnValue({ push: jest.fn(() => new Promise(() => {})) });
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "button.archiveTemplate" }));

      await waitFor(() => {
        expect(archiveTemplateStub).toHaveBeenCalledWith({
          id: 123,
          name: "DMP Template from Dataverse",
          ownerDisplayName: null,
          archivedByName: null,
        });
      });
      await waitFor(() => {
        expect(mockUseRouter().push).toHaveBeenCalledWith("/template");
      });
      expect(screen.queryByTestId("archive-dialog")).not.toBeInTheDocument();
      expect(mockToast.add).toHaveBeenCalledWith("messages.successfullyArchived", { type: "success" });
      expect(await screen.findByTestId("loading-component")).toHaveTextContent("messages.returningToTemplates");
    });

    it("should display correct error when archiving template fails", async () => {
      jest.mocked(archiveTemplateStub).mockRejectedValueOnce(new Error("Archive failed"));
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "button.archiveTemplate" }));

      expect(await screen.findByText("errors.archiveTemplateError")).toBeInTheDocument();
      expect(screen.queryByTestId("archive-dialog")).not.toBeInTheDocument();
      expect(mockUseRouter().push).not.toHaveBeenCalled();
      expect(logECS).toHaveBeenCalledWith("error", "handleArchiveTemplate", expect.anything());
    });

    it("should display the general error if archiving returns one", async () => {
      jest.mocked(archiveTemplateStub).mockResolvedValueOnce(mockArchiveTemplateData);
      render(<TemplateEditPage />);

      const dialog = await openArchiveDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: "button.archiveTemplate" }));

      expect(await screen.findByText("Template could not be archived")).toBeInTheDocument();
      expect(mockUseRouter().push).not.toHaveBeenCalled();
      expect(mockToast.add).not.toHaveBeenCalled();
    });
  });

  describe("when the template is archived", () => {
    beforeEach(() => {
      jest.mocked(useArchivedTemplatesStub).mockReturnValue([mockArchivedTemplate]);
    });

    it("should show that it's archived across the page, and keep the edit controls", () => {
      render(<TemplateEditPage />);

      expect(screen.getByTestId("archived-banner")).toHaveTextContent("archived.banner");
      expect(screen.getByText("archived.status")).toBeInTheDocument();
      expect(screen.getByText("archived.visibility")).toBeInTheDocument();

      expect(screen.getByRole("button", { name: "links.editTemplateTitle" })).toBeInTheDocument();
      expect(screen.getAllByTestId("section-edit-card").length).toBeGreaterThan(0);
      expect(screen.getByRole("button", { name: "button.saveAsDraft" })).toBeInTheDocument();

      // It has to be unarchived before it can be published or archived again
      expect(screen.queryByRole("button", { name: "button.publishTemplate" })).not.toBeInTheDocument();
      expect(screen.queryByTestId("archive-template")).not.toBeInTheDocument();
    });

    it("should not show the archived banner for a template that isn't archived", () => {
      jest.mocked(useArchivedTemplatesStub).mockReturnValue([{ ...mockArchivedTemplate, id: 999 }]);
      render(<TemplateEditPage />);

      expect(screen.queryByTestId("archived-banner")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "button.publishTemplate" })).toBeInTheDocument();
    });

    it("should ask for confirmation, then unarchive the template", async () => {
      render(<TemplateEditPage />);

      fireEvent.click(within(screen.getByTestId("archived-banner")).getByRole("button", { name: "button.unarchiveTemplate" }));
      const dialog = await screen.findByTestId("unarchive-dialog");
      expect(within(dialog).getByRole("heading", { name: "unarchiveDialog.heading" })).toBeInTheDocument();
      expect(within(dialog).getByText("unarchiveDialog.description")).toBeInTheDocument();
      expect(unarchiveTemplateStub).not.toHaveBeenCalled();

      fireEvent.click(within(dialog).getByRole("button", { name: "button.unarchiveTemplate" }));

      await waitFor(() => {
        expect(unarchiveTemplateStub).toHaveBeenCalledWith(123);
      });
      await waitFor(() => {
        expect(screen.queryByTestId("unarchive-dialog")).not.toBeInTheDocument();
      });
      expect(mockToast.add).toHaveBeenCalledWith("messages.successfullyUnarchived", { type: "success" });
    });

    it("should keep the template archived when Cancel is pressed in the unarchive dialog", async () => {
      render(<TemplateEditPage />);

      fireEvent.click(screen.getByRole("button", { name: "button.unarchiveTemplate" }));
      const dialog = await screen.findByTestId("unarchive-dialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "buttons.cancel" }));

      await waitFor(() => {
        expect(screen.queryByTestId("unarchive-dialog")).not.toBeInTheDocument();
      });
      expect(unarchiveTemplateStub).not.toHaveBeenCalled();
    });

    it("should display an error when unarchiving fails", async () => {
      jest.mocked(unarchiveTemplateStub).mockRejectedValueOnce(new Error("Unarchive failed"));
      render(<TemplateEditPage />);

      fireEvent.click(screen.getByRole("button", { name: "button.unarchiveTemplate" }));
      const dialog = await screen.findByTestId("unarchive-dialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "button.unarchiveTemplate" }));

      expect(await screen.findByText("errors.unarchiveTemplateError")).toBeInTheDocument();
      expect(mockToast.add).not.toHaveBeenCalled();
      expect(logECS).toHaveBeenCalledWith("error", "handleUnarchiveTemplate", expect.anything());
    });

    it("should display the general error if unarchiving returns one", async () => {
      jest.mocked(unarchiveTemplateStub).mockResolvedValueOnce({
        data: { unarchiveTemplate: { id: 123, errors: { general: "Template could not be unarchived" } } },
      });
      render(<TemplateEditPage />);

      fireEvent.click(screen.getByRole("button", { name: "button.unarchiveTemplate" }));
      const dialog = await screen.findByTestId("unarchive-dialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "button.unarchiveTemplate" }));

      expect(await screen.findByText("Template could not be unarchived")).toBeInTheDocument();
      expect(mockToast.add).not.toHaveBeenCalled();
    });

    it("should pass accessibility tests", async () => {
      await act(async () => {
        const { container } = render(<TemplateEditPage />);
        expect(await axe(container)).toHaveNoViolations();
      });
    });
  });

  it("should set errors when handleTitleChange is called and returns a general error", async () => {

    (updateTemplateAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: "There was an error changing title",
          email: null,
        },
        id: 15,
        name: "Changed title",
        latestPublishVisibility: "ORGANIZATION",
      },
    });

    render(<TemplateEditPage />);

    const editButton = screen.getByRole("button", { name: "links.editTemplateTitle" });

    await act(async () => {
      fireEvent.click(editButton);
    });

    const input = screen.getByPlaceholderText("editTitle");
    fireEvent.change(input, { target: { value: "New template name" } });

    const saveButton = screen.getByTestId("save-button");
    await act(async () => {
      fireEvent.click(saveButton);
    });

    expect(screen.getByText("There was an error changing title")).toBeInTheDocument();
  });

  it("should display Template Title input field when user clicks on Edit Template", async () => {

    render(<TemplateEditPage />);

    const editTemplateButton = screen.getByRole("button", { name: "links.editTemplateTitle" });
    fireEvent.click(editTemplateButton);

    // Check if the input field is displayed
    const inputField = screen.getByPlaceholderText("editTitle");
    expect(inputField).toBeInTheDocument();
  });

  it("should call updateTemplateAction when user enters a new title and clicks save", async () => {

    (updateTemplateAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: null,
          email: null,
        },
        id: 15,
        name: "New Template Title",
        latestPublishVisibility: "ORGANIZATION",
      },
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Simulate clicking the "Edit template name" button
    const editTemplateButton = screen.getByRole("button", { name: "links.editTemplateTitle" });
    await act(async () => {
      fireEvent.click(editTemplateButton);
    });

    // Simulate typing a new title into the input field
    const inputField = screen.getByPlaceholderText("editTitle");
    await act(async () => {
      fireEvent.change(inputField, { target: { value: "New Template Title" } });
    });

    // Simulate clicking the "Save" button
    const saveButton = screen.getByTestId("save-button");
    await act(async () => {
      fireEvent.click(saveButton);
    });

    // Wait for the updateTemplateAction to be called
    await waitFor(() => {
      expect(updateTemplateAction).toHaveBeenCalledWith({
        templateId: 15,
        name: "New Template Title", // Ensure the updated title is passed
      });
    });
    expect(renameArchivedTemplateStub).toHaveBeenCalledWith(123, "New Template Title");
  });

  it("should log error if updateTemplate is called with no templateId", async () => {
    mockTemplateData.id = null; // Set templateId to null

    (updateTemplateAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        error: {
          general: null,
          email: null,
        },
        id: 15,
        name: "New Template Title",
        latestPublishVisibility: "ORGANIZATION",
      },
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Simulate clicking the "Edit template name" button
    const editTemplateButton = screen.getByRole("button", { name: "links.editTemplateTitle" });
    await act(async () => {
      fireEvent.click(editTemplateButton);
    });

    // Simulate typing a new title into the input field
    const inputField = screen.getByPlaceholderText("editTitle");
    await act(async () => {
      fireEvent.change(inputField, { target: { value: "New Template Title" } });
    });

    // Simulate clicking the "Save" button
    const saveButton = screen.getByTestId("save-button");
    await act(async () => {
      fireEvent.click(saveButton);
    });

    // Wait for the updateTemplateAction to be called
    await waitFor(() => {
      expect(logECS).toHaveBeenCalledWith(
        "error",
        "updateTemplate",
        expect.objectContaining({
          error: "templateId is null",
          url: { path: "/template/unknown" },
        }),
      );
    });
  });

  it("should call updateSectionDisplayOrderAction when a section is moved", async () => {
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    const mockedSections = [
      {
        id: 25,
        name: "Products of the research",
        bestPractice: false,
        displayOrder: 2,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  </ul>',
            id: 104,
            questionText:
              "<p>Describe the types of data and products that will be generated in the research, such as images of astronomical objects, spectra, data tables, time series, theoretical formalisms, computational strategies, software, and curriculum materials.</p>",
            sectionId: 25,
            templateId: 5,
          },
        ],
      },
      {
        id: 26,
        name: "Data format",
        bestPractice: false,
        displayOrder: 3,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  <li><a title="Ten Simple Rules for the Care and Feeding of Scientific Data&nbsp;" href="https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003542">Ten Simple Rules for the Care and Feeding of Scientific Data </a>&nbsp;(Suggestions on effective methods for sharing astronomical data)</li>  </ul>',
            id: 105,
            questionText:
              '<p>Describe the format in which the data or products are stored (e.g., ASCII, html, FITS, <span style="font-weight: 400;">HD5, Virtual Observatory-compliant</span> tables, XML files, etc.). Include a description of <span style="font-weight: 400;">any</span> metadata that will make the actual data products useful to the general researcher. Where data are stored in unusual or not generally accessible formats, explain how the data may be converted to a more accessible format or otherwise made available to interested parties. In general, solutions and remedies should be provided.</p>',
            sectionId: 26,
            templateId: 5,
          },
        ],
      },
    ];

    // Arrange: mock template with two sections
    const mockTemplateWithSections = {
      ...mockTemplateData,
      sections: mockedSections,
    };

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateWithSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    // Mock updateSectionDisplayOrderAction to resolve successfully
    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: true,
      errors: [],
      data: {},
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Find the "Move Down" button for the first section
    // SectionEditContainer should render a button for moving down
    const moveDownButtons = screen.getAllByLabelText("buttons.moveUp");
    expect(moveDownButtons.length).toBeGreaterThan(0);

    // Act: Click the first "Move Down" button
    await act(async () => {
      fireEvent.click(moveDownButtons[0]);
    });

    // Assert: updateSectionDisplayOrderAction called with correct args
    await waitFor(() => {
      expect(updateSectionDisplayOrderAction).toHaveBeenCalledWith({
        sectionId: 25,
        newDisplayOrder: 1,
      });
    });

    // The successful move should be announced to screen readers
    expect(screen.getByText("messages.sectionMoved")).toBeInTheDocument();
  });

  it("should not move a section above the section containing its display logic trigger question", async () => {
    const mockUseParams = useParams as jest.Mock;
    mockUseParams.mockReturnValue({ templateId: "123" });

    // Question 105 in section 26 has display logic that is triggered by question 104 in section 25
    const mockedSections = [
      {
        id: 25,
        name: "Products of the research",
        bestPractice: false,
        displayOrder: 1,
        isDirty: false,
        questions: [
          { displayOrder: 1, id: 104, questionText: "Trigger question", sectionId: 25, templateId: 5, conditionGroups: [] },
        ],
      },
      {
        id: 26,
        name: "Data format",
        bestPractice: false,
        displayOrder: 2,
        isDirty: false,
        questions: [
          {
            displayOrder: 1,
            id: 105,
            questionText: "Dependent question",
            sectionId: 26,
            templateId: 5,
            conditionGroups: [{ id: 1, triggerQuestionId: 104 }],
          },
        ],
      },
    ];

    const stableTemplateQueryReturn = {
      data: { template: { ...mockTemplateData, sections: mockedSections } },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Click "Move Up" for the second section (Data format)
    const moveUpButtons = screen.getAllByLabelText("buttons.moveUp");
    await act(async () => {
      fireEvent.click(moveUpButtons[1]);
    });

    expect(updateSectionDisplayOrderAction).not.toHaveBeenCalled();
    // The questions whose display logic is blocking the move are listed, with links to edit them
    const conflictMessage = screen.getByTestId("error-messages");
    expect(conflictMessage).toHaveTextContent("errors.displayLogicOrderConflict");
    expect(within(conflictMessage).getByRole("link", { name: "Dependent question" })).toHaveAttribute("href", "/template/123/q/105?tab=logic&trigger=104");
    expect(mockToast.add).not.toHaveBeenCalled();
  });

  it("should display error if calling updateSectionDisplayOrderAction returns errors", async () => {
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    const mockedSections = [
      {
        id: 25,
        name: "Products of the research",
        bestPractice: false,
        displayOrder: 2,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  </ul>',
            id: 104,
            questionText:
              "<p>Describe the types of data and products that will be generated in the research, such as images of astronomical objects, spectra, data tables, time series, theoretical formalisms, computational strategies, software, and curriculum materials.</p>",
            sectionId: 25,
            templateId: 5,
          },
        ],
      },
      {
        id: 26,
        name: "Data format",
        bestPractice: false,
        displayOrder: 3,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  <li><a title="Ten Simple Rules for the Care and Feeding of Scientific Data&nbsp;" href="https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003542">Ten Simple Rules for the Care and Feeding of Scientific Data </a>&nbsp;(Suggestions on effective methods for sharing astronomical data)</li>  </ul>',
            id: 105,
            questionText:
              '<p>Describe the format in which the data or products are stored (e.g., ASCII, html, FITS, <span style="font-weight: 400;">HD5, Virtual Observatory-compliant</span> tables, XML files, etc.). Include a description of <span style="font-weight: 400;">any</span> metadata that will make the actual data products useful to the general researcher. Where data are stored in unusual or not generally accessible formats, explain how the data may be converted to a more accessible format or otherwise made available to interested parties. In general, solutions and remedies should be provided.</p>',
            sectionId: 26,
            templateId: 5,
          },
        ],
      },
    ];

    // Arrange: mock template with two sections
    const mockTemplateWithSections = {
      ...mockTemplateData,
      sections: mockedSections,
    };

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateWithSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    // Mock updateSectionDisplayOrderAction to resolve successfully
    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: false,
      errors: ["There was an error moving the section"],
      data: {},
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Find the "Move Down" button for the first section
    // SectionEditContainer should render a button for moving down
    const moveDownButtons = screen.getAllByLabelText("buttons.moveUp");
    expect(moveDownButtons.length).toBeGreaterThan(0);

    // Act: Click the first "Move Down" button
    await act(async () => {
      fireEvent.click(moveDownButtons[0]);
    });

    // Assert: updateSectionDisplayOrderAction called with correct args
    await waitFor(() => {
      expect(screen.getByText("There was an error moving the section")).toBeInTheDocument();
    });
  });

  it("should not move a section when the server rejects it for display logic and should show the display logic message", async () => {
    const mockUseParams = useParams as jest.Mock;
    mockUseParams.mockReturnValue({ templateId: "123" });

    // The page loaded before any display logic existed, so the frontend check allows the move
    const mockedSections = [
      { id: 25, name: "Products of the research", bestPractice: false, displayOrder: 1, isDirty: false, questions: [{ id: 104, conditionGroups: [] }] },
      { id: 26, name: "Data format", bestPractice: false, displayOrder: 2, isDirty: false, questions: [{ id: 105, questionText: "Dependent question", conditionGroups: [] }] },
    ];

    // Since then, question 105 in Data format was given display logic triggered by question 104
    const latestSections = [
      mockedSections[0],
      { ...mockedSections[1], questions: [{ id: 105, questionText: "Dependent question", conditionGroups: [{ id: 1, triggerQuestionId: 104 }] }] },
    ];

    const stableTemplateQueryReturn = {
      data: { template: { ...mockTemplateData, sections: mockedSections } },
      loading: false,
      error: null,
      refetch: jest.fn(async () => ({ data: { template: { ...mockTemplateData, sections: latestSections } } })),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: true,
      errors: [],
      data: {
        errors: {
          general: "This section contains questions used in display logic.",
        },
      },
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Try to move the second section (Data format) up twice. If the rejected move never appeared to happen,
    // the second button still belongs to Data format, so both attempts should be for section 26
    await act(async () => {
      fireEvent.click(screen.getAllByLabelText("buttons.moveUp")[1]);
    });
    await act(async () => {
      fireEvent.click(screen.getAllByLabelText("buttons.moveUp")[1]);
    });

    expect(updateSectionDisplayOrderAction).toHaveBeenCalledTimes(2);
    expect(updateSectionDisplayOrderAction).toHaveBeenNthCalledWith(1, { sectionId: 26, newDisplayOrder: 1 });
    expect(updateSectionDisplayOrderAction).toHaveBeenNthCalledWith(2, { sectionId: 26, newDisplayOrder: 1 });

    // The same message as the frontend check is shown instead of the server's message, listing the questions whose
    // display logic is blocking the move, with links to edit them
    const conflictMessage = screen.getByTestId("error-messages");
    expect(conflictMessage).toHaveTextContent("errors.displayLogicOrderConflict");
    expect(within(conflictMessage).getByRole("link", { name: "Dependent question" })).toHaveAttribute("href", "/template/123/q/105?tab=logic&trigger=104");
    expect(mockToast.add).not.toHaveBeenCalled();
    expect(screen.queryByText("This section contains questions used in display logic.")).not.toBeInTheDocument();

    // The rejected move should not be announced to screen readers
    expect(screen.queryByText("messages.sectionMoved")).not.toBeInTheDocument();
  });

  it("should display error if updateSectionDisplayOrderAction returns general error", async () => {
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    const mockedSections = [
      {
        id: 25,
        name: "Products of the research",
        bestPractice: false,
        displayOrder: 2,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  </ul>',
            id: 104,
            questionText:
              "<p>Describe the types of data and products that will be generated in the research, such as images of astronomical objects, spectra, data tables, time series, theoretical formalisms, computational strategies, software, and curriculum materials.</p>",
            sectionId: 25,
            templateId: 5,
          },
        ],
      },
      {
        id: 26,
        name: "Data format",
        bestPractice: false,
        displayOrder: 3,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  <li><a title="Ten Simple Rules for the Care and Feeding of Scientific Data&nbsp;" href="https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003542">Ten Simple Rules for the Care and Feeding of Scientific Data </a>&nbsp;(Suggestions on effective methods for sharing astronomical data)</li>  </ul>',
            id: 105,
            questionText:
              '<p>Describe the format in which the data or products are stored (e.g., ASCII, html, FITS, <span style="font-weight: 400;">HD5, Virtual Observatory-compliant</span> tables, XML files, etc.). Include a description of <span style="font-weight: 400;">any</span> metadata that will make the actual data products useful to the general researcher. Where data are stored in unusual or not generally accessible formats, explain how the data may be converted to a more accessible format or otherwise made available to interested parties. In general, solutions and remedies should be provided.</p>',
            sectionId: 26,
            templateId: 5,
          },
        ],
      },
    ];

    // Arrange: mock template with two sections
    const mockTemplateWithSections = {
      ...mockTemplateData,
      sections: mockedSections,
    };

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateWithSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });
    // Mock updateSectionDisplayOrderAction to resolve successfully
    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: true,
      errors: [],
      data: {
        errors: {
          general: "There was an error moving the section",
        },
      },
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Find the "Move Down" button for the first section
    // SectionEditContainer should render a button for moving down
    const moveDownButtons = screen.getAllByLabelText("buttons.moveUp");
    expect(moveDownButtons.length).toBeGreaterThan(0);

    // Act: Click the first "Move Down" button
    await act(async () => {
      fireEvent.click(moveDownButtons[0]);
    });

    // Assert: updateSectionDisplayOrderAction called with correct args
    await waitFor(() => {
      expect(screen.getByText("There was an error moving the section")).toBeInTheDocument();
    });
  });

  it("should not call server action when display order would be less than 1", async () => {
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    const mockedSections = [
      {
        id: 67,
        name: "Data Description",
        bestPractice: false,
        displayOrder: 1,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  </ul>',
            id: 104,
            questionText:
              "<p>Describe the types of data and products that will be generated in the research, such as images of astronomical objects, spectra, data tables, time series, theoretical formalisms, computational strategies, software, and curriculum materials.</p>",
            sectionId: 25,
            templateId: 5,
          },
        ],
      },
      {
        id: 68,
        name: "Data format",
        bestPractice: false,
        displayOrder: 1,
        isDirty: false,
        questions: [
          {
            errors: {
              general: null,
            },
            displayOrder: 1,
            guidanceText:
              '<ul>  <li><a href="http://www.nsf.gov/bfa/dias/policy/dmpdocs/ast.pdf">NSF-AST Advice to PIs on DMPs</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf20001&amp;org=NSF">NSF Proposal &amp; Award Policies &amp; Procedures Guide (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/pubs/policydocs/pappg20_1/pappg_2.jsp#IIC2j">NSF plans for data management and sharing of the products of research (PAPPG)</a></li>  <li><a href="https://www.nsf.gov/publications/pub_summ.jsp?ods_key=nsf18041">NSF Frequently Asked Questions (FAQs) for Public Access</a></li>  <li><a title="Ten Simple Rules for the Care and Feeding of Scientific Data&nbsp;" href="https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003542">Ten Simple Rules for the Care and Feeding of Scientific Data </a>&nbsp;(Suggestions on effective methods for sharing astronomical data)</li>  </ul>',
            id: 105,
            questionText:
              '<p>Describe the format in which the data or products are stored (e.g., ASCII, html, FITS, <span style="font-weight: 400;">HD5, Virtual Observatory-compliant</span> tables, XML files, etc.). Include a description of <span style="font-weight: 400;">any</span> metadata that will make the actual data products useful to the general researcher. Where data are stored in unusual or not generally accessible formats, explain how the data may be converted to a more accessible format or otherwise made available to interested parties. In general, solutions and remedies should be provided.</p>',
            sectionId: 26,
            templateId: 5,
          },
        ],
      },
    ];

    // Arrange: mock template with two sections
    const mockTemplateWithSections = {
      ...mockTemplateData,
      sections: mockedSections,
    };

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateWithSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturn = {
      data: {
        section: mockedSections,
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    mockUseQuery.mockImplementation((document) => {
      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }

      if (document === SectionDocument) {
        return stableSectionQueryReturn as any;
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    // Mock updateSectionDisplayOrderAction to resolve successfully
    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: true,
      errors: [],
      data: {},
    });

    render(<TemplateEditPage />);

    // Find all section cards
    const sectionCards = screen.getAllByTestId("section-edit-card");
    // Find the card that contains 'Data Description'
    const sectionCard1 = sectionCards.find((card) => within(card).queryByText(/labels.section 1/));
    expect(sectionCard1).toBeTruthy(); // Ensure it's found

    // Get the move up button inside that card
    const moveUpButton = within(sectionCard1!).getByRole("button", {
      name: "buttons.moveUp",
    });

    // Click the "Move Up" button
    await act(async () => {
      fireEvent.click(moveUpButton);
    });

    expect(updateSectionDisplayOrderAction).not.toHaveBeenCalled();

    expect(mockToast.add).toHaveBeenCalledWith("errors.displayOrderAlreadyAtTop", { type: "error" });
  });

  it("should optimistically update section order when a section is moved (updateLocalSectionOrder)", async () => {
    const mockTemplateId = 123;
    const mockUseParams = useParams as jest.Mock;

    const sectionA = {
      id: 1,
      name: "Section A",
      displayOrder: 1,
      questions: [],
    };
    const sectionB = {
      id: 2,
      name: "Section B",
      displayOrder: 2,
      questions: [],
    };

    const mockTemplateWithSections = {
      ...mockTemplateData,
      sections: [sectionA, sectionB],
    };

    mockUseParams.mockReturnValue({ templateId: `${mockTemplateId}` });

    const stableTemplateQueryReturn = {
      data: { template: mockTemplateWithSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturnA = {
      data: { section: sectionA },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const stableSectionQueryReturnB = {
      data: { section: sectionB },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document, options) => {
      // Type guard to ensure options is an object and not a symbol
      const variables = options && typeof options === 'object' && 'variables' in options
        ? options.variables
        : undefined;

      if (document === TemplateDocument) {
        return stableTemplateQueryReturn as any;
      }
      if (document === SectionDocument) {
        if (variables?.sectionId === 1) {
          return stableSectionQueryReturnA as any;
        }
        if (variables?.sectionId === 2) {
          return stableSectionQueryReturnB as any;
        }
      }
      return {
        data: null,
        loading: false,
        error: undefined
      };
    });

    (updateSectionDisplayOrderAction as jest.Mock).mockResolvedValue({
      success: true,
      errors: [],
      data: {},
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Find all section headings in order
    const getSectionHeadings = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

    // Check that both "Section A" and "Section B" are present in the headings
    expect(getSectionHeadings()).toEqual(
      expect.arrayContaining(["labels.section 1 Section A", "labels.section 2 Section B", "heading.archiveTemplate"]),
    );
    // Find the "Move Down" button for Section A and click it
    const moveDownButtons = screen.getAllByLabelText("buttons.moveDown");
    await act(async () => {
      fireEvent.click(moveDownButtons[0]);
    });

    // After click, order should be: Section B, Section A (optimistic update)
    expect(getSectionHeadings()).toEqual(
      expect.arrayContaining(["labels.section 1 Section B", "labels.section 2 Section A", "heading.archiveTemplate"]),
    );
  });

  it("should set pageErrors when createTemplateVersionMutation returns a general error", async () => {

    const mockMutationFn = jest.fn().mockResolvedValueOnce({
      data: {
        createTemplateVersion: {
          errors: { general: "General publish error" },
        },
      },
    });
    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });

    render(<TemplateEditPage />);

    // Open publish modal
    const publishTemplateButton = screen.getByRole("button", { name: "button.publishTemplate" });
    await act(async () => {
      fireEvent.click(publishTemplateButton);
    });

    // Fill in change log
    const textarea = screen.getByTestId("changeLog");
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Some change log" } });
    });

    // To select the "public" radio button:
    const publicRadio = screen.getByDisplayValue("public");

    await act(async () => {
      fireEvent.click(publicRadio);
    });

    // Submit the publish form
    const saveAndPublishButton = screen.getByRole("button", { name: "button.saveAndPublish" });
    await act(async () => {
      fireEvent.click(saveAndPublishButton);
    });

    // Wait for the general error to appear in the page error area
    expect(screen.getByText("General publish error")).toBeInTheDocument();
  });

  it("should set no errors if createTemplateVersionMutation does not return errors.general", async () => {

    const mockMutationFn = jest.fn().mockResolvedValueOnce({
      data: {
        createTemplateVersion: {
          errors: { general: null },
        },
      },
    });
    mockUseMutation.mockImplementation((document) => {
      if (document === CreateTemplateVersionDocument) {
        return [mockMutationFn, { loading: false, error: undefined }] as any;
      }
      return [jest.fn(), { loading: false, error: undefined }] as any;
    });

    await act(async () => {
      render(<TemplateEditPage />);
    });

    // Open publish modal
    const publishTemplateButton = screen.getByRole("button", { name: "button.publishTemplate" });
    await act(async () => {
      fireEvent.click(publishTemplateButton);
    });

    // Fill in change log
    const textarea = screen.getByTestId("changeLog");
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Some change log" } });
    });

    // To select the "public" radio button:
    const publicRadio = screen.getByDisplayValue("public");

    await act(async () => {
      fireEvent.click(publicRadio);
    });

    // Submit the publish form
    const saveAndPublishButton = screen.getByRole("button", { name: "button.saveAndPublish" });
    await act(async () => {
      fireEvent.click(saveAndPublishButton);
    });

    expect(screen.queryByText("General publish error")).not.toBeInTheDocument();
  });

  it("should pass accessibility tests", async () => {

    let container: HTMLElement;
    await act(async () => {
      const renderResult = render(<TemplateEditPage />);
      container = renderResult.container;
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Links section", () => {
    const renderWithOwner = (owner: { displayName: string; id: number; funder: boolean } | null) => {
      const templateWithOwner = { data: { template: { ...mockTemplateData, owner } }, loading: false, error: null };
      const versions = { data: { templateVersions: mockTemplateVersions }, loading: false, error: null, refetch: jest.fn() };
      mockUseQuery.mockImplementation((document) => {
        if (document === TemplateDocument) return templateWithOwner as any;
        if (document === TemplateVersionsDocument) return versions as any;
        return { data: null, loading: false, error: undefined } as any;
      });
      render(<TemplateEditPage />);
    };

    it("should show the Links section when the template is owned by a funder", () => {
      renderWithOwner({ displayName: "National Science Foundation", id: 1, funder: true });
      expect(screen.getByTestId("mock-template-links")).toHaveTextContent("Template links for 123");

      // The Links section has its own side panel, separate from the publish and settings panel
      const panel = screen.getByTestId("template-links-panel");
      expect(panel).toHaveClass("status-panel-content", "side-panel", "linksPanel");
      expect(panel).toContainElement(screen.getByTestId("mock-template-links"));
      const otherPanels = Array.from(document.querySelectorAll(".status-panel-content.side-panel"))
        .filter((element) => element !== panel);
      expect(otherPanels.length).toBeGreaterThan(0);
      otherPanels.forEach((element) => expect(element).not.toContainElement(panel));
    });

    it("should not show the Links section when the template is not owned by a funder", () => {
      renderWithOwner({ displayName: "University of California", id: 2, funder: false });
      expect(screen.queryByTestId("mock-template-links")).not.toBeInTheDocument();
      expect(screen.queryByTestId("template-links-panel")).not.toBeInTheDocument();
    });

    it("should not show the Links section when the template has no owner", () => {
      renderWithOwner(null);
      expect(screen.queryByTestId("mock-template-links")).not.toBeInTheDocument();
      expect(screen.queryByTestId("template-links-panel")).not.toBeInTheDocument();
    });
  });
});
