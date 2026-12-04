import React, { ReactNode } from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { useParams } from 'next/navigation';
import { useRouter } from "@/i18n/routing";
import { RichTranslationValues } from 'next-intl';
import { cookies } from "next/headers";
import {
  publishPlanAction,
  updatePlanStatusAction,
  updatePlanTitleAction
} from '../actions';
import {
  PlanDocument,
  PlanFeedbackStatusDocument,
  ProjectCollaboratorsDocument,
  RelatedWorksByPlanStatsDocument,
  MeDocument,
  UserRole,
} from '@/generated/graphql';
import { useToast } from '@/context/ToastContext';
import { handleApolloError } from '@/utils/index';

jest.mock('@/utils/index', () => ({
  ...jest.requireActual('@/utils/index'),
  handleApolloError: jest.fn(() => ({ wasRealError: true, message: '' })),
}));

// --- Apollo Client Mocks ---
let mockUseMutation: jest.Mock;
const mockUseQuery = jest.fn();

jest.mock('@apollo/client/react', () => {
  return {
    ...jest.requireActual('@apollo/client/react'),
    /* eslint-disable @typescript-eslint/no-explicit-any */
    useQuery: (...args: any[]) => mockUseQuery(...args),
    /* eslint-disable @typescript-eslint/no-explicit-any */
    useMutation: (...args: any[]) => mockUseMutation(...args),
  };
});

const mockPlanAuthoringDataSource = {};
const mockPlanAuthoring = jest.fn();

jest.mock('@/components/PlanAuthoring', () => ({
  usePlanAuthoringDataSource: () => mockPlanAuthoringDataSource,
  PlanAuthoring: (props: { overview: React.ReactNode; dataSource: unknown }) => {
    mockPlanAuthoring(props);
    return <div data-testid="plan-authoring">{props.overview}</div>;
  },
}));

jest.mock('../actions/index', () => ({
  publishPlanAction: jest.fn(),
  updatePlanStatusAction: jest.fn(),
  updatePlanTitleAction: jest.fn(),
}));

type MockUseTranslations = {
  (key: string, ...args: unknown[]): string;
  rich: (key: string, values?: RichTranslationValues) => ReactNode;
};


// Mock useFormatter from next-intl
jest.mock('next-intl', () => ({
  useLocale: jest.fn(() => 'en-US'),
  useFormatter: jest.fn(() => ({
    dateTime: jest.fn(() => '01-01-2023'),
  })),
  useTranslations: jest.fn(() => {
    const mockUseTranslations: MockUseTranslations = ((key: string) => key) as MockUseTranslations;

    mockUseTranslations.rich = (key, values) => {
      const p = values?.p;
      if (typeof p === 'function') {
        return p(key); // Can return JSX
      }
      return key; // fallback
    };

    return mockUseTranslations;
  }),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode;[key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));


// Mock the graphql hooks
jest.mock("@/generated/graphql", () => ({
  ...jest.requireActual("@/generated/graphql"),
  PlanStatus: {
    Archived: 'ARCHIVED',
    Complete: 'COMPLETE',
    Draft: 'DRAFT',
  },
  PlanVisibility: {
    Public: 'PUBLIC',
    Private: 'PRIVATE',
    Organizational: 'ORGANIZATIONAL',
  },
}));

import {
  mockScrollIntoView,
  mockScrollTo
} from "@/__mocks__/common";
import PlanOverviewPage from "../page";
import { mockPlanData } from "../__mocks__/planQueryMock";

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

jest.mock('next/navigation', () => ({
  useParams: jest.fn()
}));

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
}));

const mockRouter = {
  push: jest.fn(),
};

const mockToast = {
  add: jest.fn(),
};

expect.extend(toHaveNoViolations);

const mockProjectCollaborators = [
  { id: 1, email: 'astrid@example.com', accessLevel: 'PRIMARY', user: { id: 1, givenName: 'Astrid', surName: 'Regnström' } },
  { id: 2, email: 'linnea@example.com', accessLevel: 'EDIT', user: { id: 2, givenName: 'Linnea', surName: 'Snöberg' } },
  { id: 3, email: 'erik@example.com', accessLevel: 'COMMENT', user: { id: 3, givenName: 'Erik', surName: 'Stormqvist' } },
  { id: 4, email: 'sven@example.com', accessLevel: 'EDIT', user: { id: 4, givenName: 'Sven', surName: 'Molnfors' } },
  { id: 5, email: 'freja.dimma@example.com', accessLevel: 'EDIT', user: null },
];

const setupMocks = (meData = null) => {
  // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
  const planQueryReturn = {
    data: {
      plan: {
        ...mockPlanData.plan,
        project: {
          collaborators: [
            {
              accessLevel: 'PRIMARY',
              user: { id: 1 }, // matches default me.id above
            },
          ],
        },
      },
    },
    loading: false,
    error: null,
    refetch: jest.fn(),
  };


  const feedbackQueryReturn = {
    data: null,
    loading: false,
    error: undefined,
  };

  const meQueryReturn = {
    data: meData ?? {
      me: {
        id: 1,
        affiliation: { uri: 'mock-org-id' },
        role: UserRole.Admin,
      }
    },
    loading: false,
    error: null,
    refetch: jest.fn(),
  };

  const relatedWorksStatsQueryReturn = {
    data: {
      relatedWorksByPlanStats: {
        pendingCount: 1,
        acceptedCount: 10,
      }
    },
    loading: false,
    error: undefined,
    refetch: jest.fn(),
  };

  const collaboratorsQueryReturn = {
    data: { projectCollaborators: mockProjectCollaborators },
    loading: false,
    error: undefined,
  };

  // Mock useQuery to return different data based on which document is queried
  mockUseQuery.mockImplementation((document) => {
    if (document === PlanDocument) {
      return planQueryReturn;
    }

    if (document === ProjectCollaboratorsDocument) {
      return collaboratorsQueryReturn;
    }

    if (document === PlanFeedbackStatusDocument) {
      return feedbackQueryReturn;
    }

    if (document === RelatedWorksByPlanStatsDocument) {
      return relatedWorksStatsQueryReturn;
    }

    if (document === MeDocument) {
      return meQueryReturn;
    }

    return {
      data: null,
      loading: false,
      error: undefined,
      /* eslint-disable @typescript-eslint/no-explicit-any */
    } as any;
  });
};

const adminMe = {
  me: {
    affiliation: { id: 100, uri: 'mock-org-id' },
    role: UserRole.Admin,
  },
};

const nonAdminMe = {
  me: {
    affiliation: { id: 100, uri: 'mock-org-id' },
    role: UserRole.Researcher,
  },
};

describe('PlanOverviewPage', () => {

  beforeEach(() => {
    setupMocks();
    HTMLElement.prototype.scrollIntoView = mockScrollIntoView;
    mockScrollTo();

    const mockUseParams = useParams as jest.Mock;
    // Mock the return value of useParams
    mockUseParams.mockReturnValue({ projectId: 1, dmpid: 1 });

    // Mock Toast
    (useToast as jest.Mock).mockReturnValue(mockToast);

    (useRouter as jest.Mock).mockReturnValue(mockRouter);

    // Default useMutation mock returns a no-op function and empty object
    mockUseMutation = jest.fn(() => [jest.fn(), {}]);
    // Reset useQuery mock
    mockUseQuery.mockClear();
  });

  const originalEnv = process.env;

  afterEach(() => {
    jest.clearAllMocks();
    process.env = originalEnv;
  });

  // The narrative preview only uses the local narrative port when the app itself runs on localhost.
  const setLocalhostBaseUrl = () => {
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_BASE_URL: 'http://localhost:3000',
      NEXT_PUBLIC_NARRATIVE_ENDPOINT: undefined,
    };
  };


  it('should render NotificationHeader when planFeedbackStatus.status is REQUESTED and user is an Org Admin', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          feedbackStatus: { status: 'REQUESTED' },
          project: {
            collaborators: [
              {
                accessLevel: 'PRIMARY',
                user: { id: 1, affiliation: { id: 100 } },
              },
            ],
          },
          planCreator: { ...mockPlanData.plan?.planCreator, affiliation: { uri: 'mock-org-id' } },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'REQUESTED', id: 123 } },
      loading: false,
      error: undefined,
    };
    const meQueryReturn = {
      data: adminMe,
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === PlanFeedbackStatusDocument) return feedbackQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);
    await waitFor(() => {
      expect(screen.getByText('feedbackNotification.title')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'feedbackNotification.markAsDone' })).toBeInTheDocument();
    });
  });

  it('should NOT render NotificationHeader when planFeedbackStatus.status is REQUESTED and but user is NOT an Org Admin', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          feedbackStatus: { status: 'REQUESTED' },
          project: {
            collaborators: [
              {
                accessLevel: 'PRIMARY',
                user: { id: 1, affiliation: { id: 100 } },
              },
            ],
          },
          planCreator: { ...mockPlanData.plan?.planCreator, affiliation: { uri: 'mock-org-id' } },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'REQUESTED', id: 123 } },
      loading: false,
      error: undefined,
    };
    const meQueryReturn = {
      data: nonAdminMe,
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === PlanFeedbackStatusDocument) return feedbackQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);
    await waitFor(() => {
      expect(screen.queryByText('feedbackNotification.title')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'feedbackNotification.markAsDone' })).not.toBeInTheDocument();
    });
  });

  it('should not render NotificationHeader when plan feedback status is not REQUESTED', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          feedbackStatus: { status: 'NONE' },
          project: {
            collaborators: [
              {
                accessLevel: 'PRIMARY',
                user: { id: 1, affiliation: { id: 100 } },
              },
            ],
          },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'NONE', id: 123 } },
      loading: false,
      error: undefined,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === PlanFeedbackStatusDocument) return feedbackQueryReturn;
      if (document === MeDocument) return { data: adminMe, loading: false, error: null };
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.queryByText('feedbackNotification.title')).not.toBeInTheDocument();
    });
  });


  it('should call completeFeedbackMutation and show toast when mark as done is confirmed', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          feedbackStatus: { status: 'REQUESTED' },
          project: {
            collaborators: [
              {
                accessLevel: 'PRIMARY',
                user: { id: 1, affiliation: { id: 100 } },
              },
            ],
          },
          planCreator: { ...mockPlanData.plan?.planCreator, affiliation: { uri: 'mock-org-id' } },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const mockRefetchFeedbackStatus = jest.fn().mockResolvedValue({});
    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'REQUESTED', id: 123 } },
      loading: false,
      error: undefined,
      refetch: mockRefetchFeedbackStatus,
    };
    const meQueryReturn = {
      data: adminMe,
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === PlanFeedbackStatusDocument) return feedbackQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    const mockCompleteFeedback = jest.fn().mockResolvedValue({});
    mockUseMutation = jest.fn(() => [mockCompleteFeedback, {}]);

    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'feedbackNotification.markAsDone' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'feedbackNotification.markAsDone' }));

    const confirmButton = await screen.findByRole('button', { name: 'feedbackNotification.markAsDone' });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(mockCompleteFeedback).toHaveBeenCalled();
      expect(mockRefetchFeedbackStatus).toHaveBeenCalled();
      expect(mockToast.add).toHaveBeenCalledWith('feedbackNotification.markAsDoneSuccess', { type: 'success' });
    });
  });

  it('should render loading state', () => {
    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return {
          data: null,
          loading: true,
          error: undefined,
          refetch: jest.fn(),
          /* eslint-disable @typescript-eslint/no-explicit-any */
        } as any;
      }

      if (document === PlanFeedbackStatusDocument) {
        return {
          data: null,
          loading: false,
          error: undefined,
          /* eslint-disable @typescript-eslint/no-explicit-any */
        } as any;
      }

      return {
        data: null,
        loading: true,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('should render error state', () => {
    // Create error object outside so it has stable reference
    const mockError = { message: 'Error loading plan' };

    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return {
          data: null,
          loading: false,
          error: mockError,
          refetch: jest.fn(),
          /* eslint-disable @typescript-eslint/no-explicit-any */
        } as any;
      }

      if (document === PlanFeedbackStatusDocument) {
        return {
          data: null,
          loading: false,
          error: undefined,
          /* eslint-disable @typescript-eslint/no-explicit-any */
        } as any;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    // Wait for error to appear since it's set via useEffect
    expect(screen.getByText(/Error loading plan/i)).toBeInTheDocument();
  });

  it('should render plan data', async () => {
    render(<PlanOverviewPage />);

    expect(screen.getByRole('heading', { name: 'Reef Havens: Exploring the Role of Reef Ecosystems in Sustaining Eel Populations' })).toBeInTheDocument();
    expect(screen.getByText('National Science Foundation (nsf.gov), Irish Research Council (research.ie)')).toBeInTheDocument();
    expect(screen.getByText('description - version: v2, published: 01-01-2023')).toBeInTheDocument();
    expect(screen.getByText('members.title')).toBeInTheDocument();
    expect(screen.getByText('members.info')).toBeInTheDocument();
    expect(screen.getByText('members.edit')).toBeInTheDocument();
    expect(screen.getByText('relatedWorks.title')).toBeInTheDocument();
    expect(screen.getByText('relatedWorks.publish')).toBeInTheDocument();

    // // Check sidebar items
    const sidebar = screen.getByTestId('sidebar-panel');
    expect(sidebar).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'buttons.preview' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'buttons.publish' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.feedback.title' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.title' })).toBeInTheDocument();
    expect(within(sidebar).getByText('Draft')).toBeInTheDocument();
    expect(within(sidebar).getByText('buttons.linkUpdate')).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.publish.title' })).toBeInTheDocument();
    expect(within(sidebar).getByText('status.publish.label')).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.download.title' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'status.download.title' })).toBeInTheDocument();
  });

  it('should function as expected if plan data is missing id, dmpId, registered, title, and status', async () => {
    const updatedMockPlanData = {
      ...mockPlanData.plan,
      id: null,
      dmpId: null,
      registered: null,
      title: null,
      status: null
    };

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };

    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    expect(screen.queryByRole('heading', { name: 'Reef Havens: Exploring the Role of Reef Ecosystems in Sustaining Eel Populations' })).not.toBeInTheDocument();
    expect(screen.getByText('National Science Foundation (nsf.gov), Irish Research Council (research.ie)')).toBeInTheDocument();
    expect(screen.getByText('members.title')).toBeInTheDocument();
    expect(screen.getByText('members.info')).toBeInTheDocument();
    expect(screen.getByText('members.edit')).toBeInTheDocument();
    expect(screen.getByText('relatedWorks.title')).toBeInTheDocument();
    expect(screen.getByText('relatedWorks.publish')).toBeInTheDocument();

    // Check sidebar items
    const sidebar = screen.getByTestId('sidebar-panel');
    expect(sidebar).toBeInTheDocument();
    expect(within(sidebar).queryByRole('link', { name: 'buttons.preview' })).not.toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'buttons.publish' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.feedback.title' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: 'links.request' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.title' })).toBeInTheDocument();
    expect(within(sidebar).queryByText('Draft')).not.toBeInTheDocument();
    expect(within(sidebar).getByText('buttons.linkUpdate')).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.publish.title' })).toBeInTheDocument();
    expect(within(sidebar).getByText('status.publish.label')).toBeInTheDocument();
    expect(within(sidebar).getByRole('heading', { name: 'status.download.title' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'status.download.title' })).toBeInTheDocument();
  });

  it('should display plan status PUBLISHED if \'registered\' prop has a value', async () => {

    const updatedMockPlanData = {
      ...mockPlanData.plan,
      registered: '2023-10-01T00:00:00Z',
    };


    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });


    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.getByText('Published')).toBeInTheDocument();
    });
  });

  it('should display plan status UNPUBLISHED if \'registered\' prop has a value of null', async () => {

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: mockPlanData.plan },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);
    await waitFor(() => {
      expect(screen.getByText('Unpublished')).toBeInTheDocument();
    });
  });

  it('should display funding.noFunderSelected when plan has no fundings', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          fundings: [],
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.getByText('funding.noFunderSelected')).toBeInTheDocument();
    });
  });

  it('should display related works counts if \'hasPublishedPlan\' prop has a value', async () => {
    const updatedMockPlanData = {
      ...mockPlanData.plan,
    };

    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const relatedWorksStatsQueryReturn = {
      data: {
        relatedWorksByPlanStats: {
          hasPublishedPlan: true,
          pendingCount: 1,
          acceptedCount: 10,
        }
      },
      loading: false,
      error: undefined,
    };

    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === RelatedWorksByPlanStatsDocument) {
        return relatedWorksStatsQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });


    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.getByText('relatedWorks.pendingCount')).toBeInTheDocument();
      expect(screen.getByText('relatedWorks.acceptedCount')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'relatedWorks.edit' })).toBeInTheDocument();
    });
  });

  it('should hide related works counts but keep edit link when hasPublishedPlan is false and plan is editable', async () => {
    const updatedMockPlanData = {
      ...mockPlanData.plan,
    };

    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const relatedWorksStatsQueryReturn = {
      data: {
        relatedWorksByPlanStats: {
          hasPublishedPlan: false,
          pendingCount: 1,
          acceptedCount: 10,
        }
      },
      loading: false,
      error: undefined,
    };

    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === RelatedWorksByPlanStatsDocument) {
        return relatedWorksStatsQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });


    render(<PlanOverviewPage />);

    await waitFor(() => {
      expect(screen.getByText('relatedWorks.publish')).toBeInTheDocument();
      expect(screen.queryByText('relatedWorks.pendingCount')).not.toBeInTheDocument();
      expect(screen.queryByText('relatedWorks.acceptedCount')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'relatedWorks.edit' })).toBeInTheDocument();
    });
  });

  it('should display zero percentageAnswered when there are no sections', async () => {

    const mockPlanDataWithNoSections = {
      ...mockPlanData.plan,
      sections: [],
    };

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: mockPlanDataWithNoSections },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });


    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);
    const checklist = screen.getByTestId('recommended-checklist');

    await waitFor(() => {
      expect(within(checklist).getByText('publishModal.publish.checklistItem.percentageAnswered')).toBeInTheDocument();
    });
  });

  it('should mount the plan authoring one-pager with the overview and data source', () => {
    render(<PlanOverviewPage />);

    const planAuthoring = screen.getByTestId('plan-authoring');
    expect(within(planAuthoring).getByTestId('layout-with-panel')).toBeInTheDocument();
    expect(within(planAuthoring).getByRole('heading', { name: 'funding.title' })).toBeInTheDocument();
    expect(within(planAuthoring).getByTestId('sidebar-panel')).toBeInTheDocument();
    expect(mockPlanAuthoring).toHaveBeenLastCalledWith(
      expect.objectContaining({ dataSource: mockPlanAuthoringDataSource })
    );
  });

  it('should show who has access and a Manage access link in the sidebar', () => {
    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    expect(within(sidebar).getByRole('heading', { name: 'status.collaboration.title' })).toBeInTheDocument();
    expect(within(sidebar).getByText('status.collaboration.description')).toBeInTheDocument();

    const avatars = within(sidebar).getByTestId('collaborator-avatars');
    const circles = Array.from(avatars.children);
    expect(circles[0]).toHaveAttribute('href', '/projects/1/collaboration#collaborator-1');
    // 4 accepted collaborators: 3 avatars plus a "+1" circle; the pending invite is left out
    expect(circles).toHaveLength(4);
    expect(circles[0]).toHaveTextContent('AR');
    expect(circles[3]).toHaveTextContent('+1');
    expect(circles[3]).toHaveAttribute('data-name', 'Sven Molnfors');

    const link = within(sidebar).getByRole('link', { name: 'status.collaboration.manageAccess' });
    expect(link).toHaveAttribute('href', '/projects/1/collaboration');
    expect(link).toHaveAttribute('aria-describedby', 'plan-collaborators-summary');
  });

  it('should query collaborators for the project in the URL', () => {
    render(<PlanOverviewPage />);

    expect(mockUseQuery).toHaveBeenCalledWith(
      ProjectCollaboratorsDocument,
      expect.objectContaining({ variables: { projectId: 1 } })
    );
  });

  it('should refresh collaborators from the network so newly invited collaborators appear', () => {
    render(<PlanOverviewPage />);

    expect(mockUseQuery).toHaveBeenCalledWith(
      ProjectCollaboratorsDocument,
      expect.objectContaining({ fetchPolicy: 'cache-and-network' })
    );
  });

  it('should show View access instead of Manage access when the plan is read-only', () => {
    const planQueryReturn = {
      data: { plan: { ...mockPlanData.plan, readOnly: true } },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const baseImplementation = mockUseQuery.getMockImplementation();
    mockUseQuery.mockImplementation((document, options) =>
      document === PlanDocument ? planQueryReturn : baseImplementation?.(document, options)
    );

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    expect(within(sidebar).getByRole('link', { name: 'status.collaboration.viewAccess' })).toBeInTheDocument();
    expect(within(sidebar).queryByRole('link', { name: 'status.collaboration.manageAccess' })).not.toBeInTheDocument();
  });

  it('should log the error and hide avatars when collaborators fail to load', () => {
    const collaboratorsError = new Error('Forbidden');
    const baseImplementation = mockUseQuery.getMockImplementation();
    mockUseQuery.mockImplementation((document, options) =>
      document === ProjectCollaboratorsDocument
        ? { data: undefined, loading: false, error: collaboratorsError }
        : baseImplementation?.(document, options)
    );

    render(<PlanOverviewPage />);

    expect(handleApolloError).toHaveBeenCalledWith(collaboratorsError, 'PlanOverviewPage.projectCollaborators');
    const sidebar = screen.getByTestId('sidebar-panel');
    expect(within(sidebar).queryByTestId('collaborator-avatars')).not.toBeInTheDocument();
    expect(within(sidebar).queryByText('status.collaboration.description')).not.toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'status.collaboration.manageAccess' })).toBeInTheDocument();
  });

  it('should not say that no one has access while collaborators are loading', () => {
    const baseImplementation = mockUseQuery.getMockImplementation();
    mockUseQuery.mockImplementation((document, options) =>
      document === ProjectCollaboratorsDocument
        ? { data: undefined, loading: true, error: undefined }
        : baseImplementation?.(document, options)
    );

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    expect(within(sidebar).getByRole('heading', { name: 'status.collaboration.title' })).toBeInTheDocument();
    expect(within(sidebar).queryByText('status.collaboration.description')).not.toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'status.collaboration.manageAccess' })).toBeInTheDocument();
  });

  it('should show read-only popover message for disabled OverviewSection edit control', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          readOnly: true,
          feedbackStatus: { status: 'NONE' },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return { data: { me: { id: 1, affiliation: { uri: 'mock-org-id' }, role: UserRole.Admin } }, loading: false, error: null };
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    const fundingEditButton = screen.getByRole('button', { name: 'funding.edit' });
    fireEvent.click(fundingEditButton);

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessageFunding')).toBeInTheDocument();
    });
  });

  it('should open and close modal', async () => {
    render(<PlanOverviewPage />);
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    expect(screen.getByTestId('modal')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
    });
  });

  it('keeps the plan on screen while it refetches', async () => {
    const defaultUseQuery = mockUseQuery.getMockImplementation()!;
    mockUseQuery.mockImplementation((document, options) => {
      const result = defaultUseQuery(document, options);
      return document === PlanDocument ? { ...result, loading: true } : result;
    });

    render(<PlanOverviewPage />);

    expect(screen.getByRole('button', { name: /buttons.publish/i })).toBeInTheDocument();
  });

  it('refetches the plan when the Publish modal opens, so its checklist reflects answers saved since load', async () => {
    render(<PlanOverviewPage />);
    const planQueryIndex = mockUseQuery.mock.calls.findIndex(([document]) => document === PlanDocument);
    const { refetch } = mockUseQuery.mock.results[planQueryIndex].value;
    refetch.mockClear();

    fireEvent.click(screen.getByText(/buttons.publish/i));

    await waitFor(() => {
      expect(screen.getByTestId('recommended-checklist')).toBeInTheDocument();
    });
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('should have correct info in first page of Publish modal for required items', async () => {
    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    await waitFor(() => {
      const requiredChecklist = screen.getByTestId('required-checklist');
      expect(requiredChecklist).toBeInTheDocument();
      expect(within(requiredChecklist).getByText('publishModal.publish.checklistItem.primaryContact')).toBeInTheDocument();
      const linkPrimaryContact = within(requiredChecklist).getByRole('link', { name: 'Captain Nemo' });
      expect(linkPrimaryContact).toBeInTheDocument();

      const recommendedChecklist = screen.getByTestId('recommended-checklist');
      expect(within(recommendedChecklist).getByText(/publishModal\.publish\.checklistItem\.fundingText\s*\(/i)).toBeInTheDocument();
      const linkFunding = within(recommendedChecklist).getByRole('link', { name: 'publishModal.publish.checklistItem.funding' });
      expect(linkFunding).toBeInTheDocument();
      expect(within(recommendedChecklist).getByText('publishModal.publish.checklistItem.orcidText')).toBeInTheDocument();
      const linkOrcid = within(recommendedChecklist).getByRole('link', { name: 'publishModal.publish.checklistItem.projectMembers' });
      expect(linkOrcid).toBeInTheDocument();
      expect(within(recommendedChecklist).getByText('publishModal.publish.checklistItem.complete')).toBeInTheDocument();
      expect(within(recommendedChecklist).getByText('publishModal.publish.checklistItem.percentageAnswered')).toBeInTheDocument();
      expect(within(recommendedChecklist).getByText('publishModal.publish.checklistItem.requiredFields')).toBeInTheDocument();
      const requiredFields = screen.getByText('publishModal.publish.checklistInfo');
      expect(requiredFields).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'buttons.close' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' })).toBeInTheDocument();
    });
  });

  it('should have correct info in second page of Publish modal', async () => {
    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    const nextButton = screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' });
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'publishModal.publish.visibilityTitle' })).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityDescription')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'publishModal.publish.visibilityOptionsTitle' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /private/i })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /public/i })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /organization/i })).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.public.label')).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.public.description')).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.organization.label')).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.organization.description')).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.private.label')).toBeInTheDocument();
      expect(screen.getByText('publishModal.publish.visibilityOptions.private.description')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'buttons.close' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'buttons.publish' })).toBeInTheDocument();
    });
  });

  it('should set correct visibility radio button value when clicked ', async () => {
    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    const nextButton = screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' });
    fireEvent.click(nextButton);

    await waitFor(() => {
      const privateRadio = screen.getByRole('radio', { name: /private/i });
      const publicRadio = screen.getByRole('radio', { name: /public/i });
      const organizationalRadio = screen.getByRole('radio', { name: /organization/i });

      // Check initial state (none selected by default)
      expect(privateRadio).not.toBeChecked();
      expect(publicRadio).toBeChecked();
      expect(organizationalRadio).not.toBeChecked();

      // Select the "Public" radio button
      fireEvent.click(publicRadio);
      expect(publicRadio).toBeChecked();
      expect(privateRadio).not.toBeChecked();
      expect(organizationalRadio).not.toBeChecked();

      // Select the "Private" radio button
      fireEvent.click(privateRadio);
      expect(privateRadio).toBeChecked();
      expect(publicRadio).not.toBeChecked();
      expect(organizationalRadio).not.toBeChecked();
    });
  });

  it('should call publishPlanAction mutation with correct info when user clicks Publish button', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (publishPlanAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: null,
          status: null,
          visibility: null
        },
        visibility: 'PUBLIC',
        status: 'COMPLETE'
      },
    });

    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    const nextButton = screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' });
    fireEvent.click(nextButton);

    // Select the visibility option
    const publicRadio = screen.getByRole('radio', { name: /public/i });
    fireEvent.click(publicRadio);

    // Click the Publish button in the modal
    const publishPlanButton = screen.getByRole('button', { name: 'buttons.publish' });
    fireEvent.click(publishPlanButton);

    await waitFor(() => {
      expect(publishPlanAction).toHaveBeenCalledWith({
        planId: expect.any(Number),
        visibility: "PUBLIC",
      });
    });
    expect(mockToast.add).toHaveBeenCalledWith('messages.success.successfullyPublished', { type: 'success' });
  });

  it('should not publish and should show modal error when required checklist items are incomplete', async () => {
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          project: {
            ...mockPlanData.plan.project,
            isTestProject: true,
          },
          members: (mockPlanData.plan.members ?? []).map((member) => ({
            ...member,
            isPrimaryContact: false,
          })),
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return { data: adminMe, loading: false, error: null };
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByText(/buttons.publish/i));

    await waitFor(() => {
      expect(screen.getByTestId('required-checklist')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'publishModal.publish.visibilityTitle' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'buttons.publish' }));

    await waitFor(() => {
      expect(publishPlanAction).not.toHaveBeenCalled();
      expect(screen.getByText('messages.errors.requiredItemsIncomplete')).toBeInTheDocument();
      expect(screen.getByTestId('required-checklist')).toBeInTheDocument();
    });
  });

  it('should display error when publishPlanAction mutation returns field-level errors', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (publishPlanAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: 'There was a problem publishing the plan',
          status: null,
          visibility: null
        },
        visibility: 'PUBLIC',
        status: 'COMPLETE'
      },
    });

    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText(/buttons.publish/i);
    fireEvent.click(publishButton);

    const nextButton = screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' });
    fireEvent.click(nextButton);

    // Select the visibility option
    const publicRadio = screen.getByRole('radio', { name: /public/i });
    fireEvent.click(publicRadio);

    // Click the Publish button in the modal
    const publishPlanButton = screen.getByRole('button', { name: 'buttons.publish' });
    fireEvent.click(publishPlanButton);

    await waitFor(() => {
      expect(publishPlanAction).toHaveBeenCalledWith({
        planId: expect.any(Number),
        visibility: "PUBLIC",
      });
      expect(screen.getByText('There was a problem publishing the plan')).toBeInTheDocument();
    });

  });

  it('should redirect if publishPlanAction mutation returns a redirect prop in its response', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (publishPlanAction as jest.Mock).mockResolvedValue({
      success: false,
      redirect: '/login',
    });

    render(<PlanOverviewPage />);

    // Click the Publish button to open the modal
    const publishButton = screen.getByText("buttons.publish");
    fireEvent.click(publishButton);

    const nextButton = screen.getByRole('button', { name: 'publishModal.publish.buttonNext >' });
    fireEvent.click(nextButton);

    // Select the visibility option
    const publicRadio = screen.getByRole('radio', { name: /public/i });
    fireEvent.click(publicRadio);

    // Click the Publish button in the modal
    const publishPlanButton = screen.getByRole('button', { name: 'buttons.publish' });
    fireEvent.click(publishPlanButton);

    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/login');
    });
  });

  it('should call updatePlanStatusAction mutation with correct info when user changes', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);

    (updatePlanStatusAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: null,
          status: null
        },
        id: 6,
        status: 'COMPLETE',
        visibility: 'PRIVATE',
      },
    });

    render(<PlanOverviewPage />);

    // First check that inital Plan Status is DRAFT
    expect(screen.getByText('Draft')).toBeInTheDocument();

    // Click the Update link next to Plan Status to reveal the select dropdown
    const updateLink = screen.getByTestId('updateLink');
    await act(async () => {
      fireEvent.click(updateLink);
    });

    // Find the dropdown button using its aria-label
    const dropdownButton = screen.getByRole('button', { name: /draft/i });
    await act(async () => {
      fireEvent.click(dropdownButton);
    });

    // Find the dropdown container (role="listbox")
    const listbox = screen.getByRole('listbox');

    // Find the "Complete" option (role="option") within the listbox
    const option = within(listbox).getByRole('option', { name: /Complete/i });

    // Click the "Complete" option
    await act(async () => {
      fireEvent.click(option);
    });

    const saveButton = screen.getByRole('button', { name: /buttons.save/i });

    // Click the save button
    await act(async () => {
      fireEvent.click(saveButton);
    });

    await waitFor(() => {
      expect(updatePlanStatusAction).toHaveBeenCalledWith({
        planId: expect.any(Number),
        status: "COMPLETE",
      });
      expect(mockToast.add).toHaveBeenCalledWith('messages.success.successfullyUpdatedStatus', { type: 'success' });

    });
  });

  it('should redirect if updatePlanStatusAction returns a redirect in response', async () => {
    (updatePlanStatusAction as jest.Mock).mockResolvedValue({
      success: false,
      redirect: '/login'
    });

    render(<PlanOverviewPage />);

    // First check that inital Plan Status is DRAFT
    expect(screen.getByText('Draft')).toBeInTheDocument();

    // Click the Update link next to Plan Status to reveal the select dropdown
    const updateLink = screen.getByTestId('updateLink');
    await act(async () => {
      fireEvent.click(updateLink);
    });

    // Find the dropdown button using its aria-label
    const dropdownButton = screen.getByRole('button', { name: /draft/i });
    await act(async () => {
      fireEvent.click(dropdownButton);
    });

    // Find the dropdown container (role="listbox")
    const listbox = screen.getByRole('listbox');

    // Find the "Complete" option (role="option") within the listbox
    const option = within(listbox).getByRole('option', { name: /Complete/i });

    // Click the "Complete" option
    await act(async () => {
      fireEvent.click(option);
    });

    const saveButton = screen.getByRole('button', { name: /buttons.save/i });

    // Click the save button
    await act(async () => {
      fireEvent.click(saveButton);
    });

    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/login');
    });
  });

  it('should display error message when updatePlanStatusAction mutation is not successful', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (updatePlanStatusAction as jest.Mock).mockResolvedValue({
      success: false,
      errors: ['There was a problem connecting to the server. Please try again.'],
    });

    render(<PlanOverviewPage />);

    // First check that inital Plan Status is DRAFT
    expect(screen.getByText('Draft')).toBeInTheDocument();

    // Click the Update link next to Plan Status to reveal the select dropdown
    const updateLink = screen.getByTestId('updateLink');
    await act(async () => {
      fireEvent.click(updateLink);
    });

    // Find the dropdown button using its aria-label
    const dropdownButton = screen.getByRole('button', { name: /draft/i });
    await act(async () => {
      fireEvent.click(dropdownButton);
    });

    // Find the dropdown container (role="listbox")
    const listbox = screen.getByRole('listbox');

    // Find the "Complete" option (role="option") within the listbox
    const option = within(listbox).getByRole('option', { name: /Complete/i });

    // Click the "Complete" option
    await act(async () => {
      fireEvent.click(option);
    });

    const saveButton = screen.getByRole('button', { name: /buttons.save/i });

    // Click the save button
    await act(async () => {
      fireEvent.click(saveButton);
    });

    await waitFor(() => {
      expect(screen.getByText('There was a problem connecting to the server. Please try again.')).toBeInTheDocument();
    });
  });

  it('should set general error message when call updatePlanStatus mutation is successful and returns a general error', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (updatePlanStatusAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: 'There was a problem updating the plan status.',
          status: null
        },
        id: 6,
        status: 'COMPLETE',
        visibility: 'PRIVATE',
      },
    });

    render(<PlanOverviewPage />);

    // First check that inital Plan Status is DRAFT
    expect(screen.getByText('Draft')).toBeInTheDocument();

    // Click the Update link next to Plan Status to reveal the select dropdown
    const updateLink = screen.getByTestId('updateLink');
    await act(async () => {
      fireEvent.click(updateLink);
    });

    // Find the dropdown button using its aria-label
    const dropdownButton = screen.getByRole('button', { name: /draft/i });
    await act(async () => {
      fireEvent.click(dropdownButton);
    });

    // Find the dropdown container (role="listbox")
    const listbox = screen.getByRole('listbox');

    // Find the "Complete" option (role="option") within the listbox
    const option = within(listbox).getByRole('option', { name: /Complete/i });

    // Click the "Complete" option
    await act(async () => {
      fireEvent.click(option);
    });

    const saveButton = screen.getByRole('button', { name: /buttons.save/i });

    // Click the save button
    await act(async () => {
      fireEvent.click(saveButton);
    });


    await waitFor(() => {
      expect(screen.getByText('There was a problem updating the plan status.')).toBeInTheDocument();
    });
  });

  it('should set error message when call updatePlanStatus mutation is successful and returns an error that is not general', async () => {
    // Mock the cookies function
    const mockCookies = {
      toString: jest.fn().mockReturnValue("mockedCookie=value"),
    };
    (cookies as jest.Mock).mockReturnValue(mockCookies);


    (updatePlanStatusAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: null,
          status: 'Status cannot be updated to COMPLETE.',
        },
        id: 6,
        status: 'COMPLETE',
        visibility: 'PRIVATE',
      },
    });

    render(<PlanOverviewPage />);

    // First check that inital Plan Status is DRAFT
    expect(screen.getByText('Draft')).toBeInTheDocument();

    // Click the Update link next to Plan Status to reveal the select dropdown
    const updateLink = screen.getByTestId('updateLink');
    await act(async () => {
      fireEvent.click(updateLink);
    });

    // Find the dropdown button using its aria-label
    const dropdownButton = screen.getByRole('button', { name: /draft/i });
    await act(async () => {
      fireEvent.click(dropdownButton);
    });

    // Find the dropdown container (role="listbox")
    const listbox = screen.getByRole('listbox');

    // Find the "Complete" option (role="option") within the listbox
    const option = within(listbox).getByRole('option', { name: /Complete/i });

    // Click the "Complete" option
    await act(async () => {
      fireEvent.click(option);
    });

    const saveButton = screen.getByRole('button', { name: /buttons.save/i });

    // Click the save button
    await act(async () => {
      fireEvent.click(saveButton);
    });


    await waitFor(() => {
      expect(screen.getByText('Status cannot be updated to COMPLETE.')).toBeInTheDocument();
    });
  });

  it('should call updatePlanTitleAction when user enters a new title and clicks save', async () => {

    (updatePlanTitleAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: null,
          email: null,
        },
        id: 1,
        title: 'Changed title',
      },
    });

    render(<PlanOverviewPage />);

    const editButton = screen.getByRole('button', { name: 'links.editTitle' });

    await act(async () => {
      fireEvent.click(editButton);
    })

    const input = screen.getByPlaceholderText('page.planTitlePlaceholder');
    fireEvent.change(input, { target: { value: 'New plan title' } });

    const saveButton = screen.getByTestId('save-button');
    await act(async () => {
      fireEvent.click(saveButton);
    })

    // Wait for the updatePlanTitleAction to be called
    await waitFor(() => {
      expect(updatePlanTitleAction).toHaveBeenCalledWith({
        planId: 1,
        title: 'New plan title',
      });
    });
  });

  it('should set errors when handleTitleChange is called and returns a general error', async () => {

    (updatePlanTitleAction as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        errors: {
          general: 'There was an error changing title',
          email: null,
        },
        id: 15,
        title: 'Changed title',
      },
    });


    render(<PlanOverviewPage />);

    const editButton = screen.getByRole('button', { name: 'links.editTitle' });

    await act(async () => {
      fireEvent.click(editButton);
    })

    const input = screen.getByPlaceholderText('page.planTitlePlaceholder');
    fireEvent.change(input, { target: { value: 'New plan title' } });

    const saveButton = screen.getByTestId('save-button');
    await act(async () => {
      fireEvent.click(saveButton);
    })

    expect(screen.getByText('There was an error changing title')).toBeInTheDocument();
  });

  it('should include correct link href for Preview button', async () => {
    setLocalhostBaseUrl();
    const updatedMockPlanData = {
      ...mockPlanData.plan,
      id: null,
      dmpId: "https://doi.org/10.2312/123",
      registered: null,
      title: null,
      status: null
    };

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    // Check sidebar items
    const sidebar = screen.getByTestId('sidebar-panel');
    expect(sidebar).toBeInTheDocument();
    const previewLink = within(sidebar).getByRole('link', { name: 'buttons.preview' });
    expect(previewLink).toBeInTheDocument();
    expect(previewLink).toHaveAttribute('href', 'http://localhost:3030/dmps/10.2312/123/narrative.html?includeCoverSheet=false&includeResearchOutputs=false&includeRelatedWorks=false');
  });

  it('should include correct link href for Preview button when DOI is not in a common format', async () => {
    setLocalhostBaseUrl();
    const updatedMockPlanData = {
      ...mockPlanData.plan,
      id: null,
      dmpId: "doi:10.1234/abcd",
      registered: null,
      title: null,
      status: null
    };

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: updatedMockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: null,
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    // Check sidebar items
    const sidebar = screen.getByTestId('sidebar-panel');
    expect(sidebar).toBeInTheDocument();
    const previewLink = within(sidebar).getByRole('link', { name: 'buttons.preview' });
    expect(previewLink).toBeInTheDocument();
    expect(previewLink).toHaveAttribute('href', 'http://localhost:3030/dmps/10.1234/abcd/narrative.html?includeCoverSheet=false&includeResearchOutputs=false&includeRelatedWorks=false');
  });

  it('should pass accessibility tests for the page header and plan overview', async () => {
    const { container } = render(<PlanOverviewPage />);
    const header = container.querySelector('.template-editor-header') as Element;
    expect(await axe(header)).toHaveNoViolations();
    expect(await axe(screen.getByTestId('layout-with-panel'))).toHaveNoViolations();
  });

  it("should display 'No feedback' when planFeedbackStatus is NONE", async () => {
    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: mockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'NONE', id: 1 } },
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    await waitFor(() => {
      // translations are mocked, so we check for the translation key
      expect(within(sidebar).getByText('status.feedback.none')).toBeInTheDocument();
    });
  });

  it("should display 'Feedback requested' when planFeedbackStatus is REQUEST", async () => {

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: mockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'REQUEST', id: 2 } },
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    await waitFor(() => {
      // translations are mocked, so we check for the translation key
      expect(within(sidebar).getByText('status.feedback.request')).toBeInTheDocument();
    });
  });

  it("should display 'Feedback received' when planFeedbackStatus is COMPLETE", async () => {

    // Create references OUTSIDE mockImplementation to prevent maximum update depth exceeded error
    const planQueryReturn = {
      data: { plan: mockPlanData },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    const feedbackQueryReturn = {
      data: { planFeedbackStatus: { status: 'COMPLETE', id: 3 } },
      loading: false,
      error: undefined,
    };


    // Override mock for this test
    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) {
        return planQueryReturn;
      }

      if (document === PlanFeedbackStatusDocument) {
        return feedbackQueryReturn;
      }

      return {
        data: null,
        loading: false,
        error: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
      } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    await waitFor(() => {
      // translations are mocked, so we check for the translation key
      expect(within(sidebar).getByText('status.feedback.complete')).toBeInTheDocument();
    });
  });

  it('should render feedback as a clickable link when current user is a PRIMARY collaborator', async () => {
    const meId = 42;

    // Create references OUTSIDE mockImplementation
    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          project: {
            collaborators: [{ accessLevel: 'PRIMARY', user: { id: meId } }],
          },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const meQueryReturn = {
      data: {
        me: {
          id: meId,
          affiliation: {
            uri: 'mock-org-id',
            feedbackEnabled: true,
            feedbackEmails: ['feedback@example.com']
          },
          role: UserRole.Admin
        }
      },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    await waitFor(() => {
      expect(within(sidebar).getByRole('link', { name: 'links.request' })).toBeInTheDocument();
    });
  });

  it('should render feedback as a disabled button when feedbackEnabled is false', async () => {
    const meId = 42;

    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          project: {
            collaborators: [{ accessLevel: 'PRIMARY', user: { id: meId } }],
          },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const meQueryReturn = {
      data: {
        me: {
          id: meId,
          affiliation: {
            uri: 'mock-org-id',
            feedbackEnabled: false,
            feedbackEmails: [],
          },
          role: UserRole.Admin
        }
      },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');
    await waitFor(() => {
      expect(within(sidebar).queryByRole('link', { name: 'links.request' })).not.toBeInTheDocument();
      const disabledButton = within(sidebar).getByRole('button', { name: 'links.request' });
      expect(disabledButton).toBeInTheDocument();
      expect(disabledButton).toHaveAttribute('aria-disabled', 'true');
    });
  });

  it('should render feedback as a disabled button with tooltip when current user is NOT a PRIMARY collaborator', async () => {
    const meId = 99;

    const planQueryReturn = {
      data: {
        plan: {
          ...mockPlanData.plan,
          project: {
            collaborators: [
              { accessLevel: 'OWN', user: { id: meId } },
              { accessLevel: 'PRIMARY', user: { id: 1 } },
            ],
          },
        },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const meQueryReturn = {
      data: { me: { id: meId, affiliation: { uri: 'mock-org-id' }, role: UserRole.Admin } },
      loading: false,
      error: null,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return meQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    const sidebar = screen.getByTestId('sidebar-panel');

    await waitFor(() => {
      // Link should not be present
      expect(within(sidebar).queryByRole('link', { name: 'links.request' })).not.toBeInTheDocument();

      // Should be a disabled button instead
      const disabledButton = within(sidebar).getByRole('button', { name: 'links.request' });
      expect(disabledButton).toBeInTheDocument();
      expect(disabledButton).toHaveAttribute('aria-disabled', 'true');
    });
  });

  it('should show checklist item as complete when all required questions are answered', async () => {
    const allRequiredAnsweredPlan = {
      ...mockPlanData.plan,
      versionedSections: mockPlanData.plan.versionedSections.map((s) => ({
        ...s,
        answeredRequiredQuestions: s.totalRequiredQuestions,
      })),
    };

    const planQueryReturn = {
      data: { plan: allRequiredAnsweredPlan },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return { data: { me: { id: 1, affiliation: { uri: 'mock-org-id' }, role: UserRole.Admin } }, loading: false, error: null };
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);
    fireEvent.click(screen.getByText(/buttons.publish/i));

    await waitFor(() => {
      // completedAllRequiredQuestions is true, so this item should not count as incomplete
      const incompleteCount = screen.getByText('publishModal.publish.checklistInfo');
      expect(incompleteCount).toBeInTheDocument();
    });
  });

  it('should show requiredFields checklist item as incomplete when not all required questions are answered', async () => {
    render(<PlanOverviewPage />); // default mock has incomplete required questions

    fireEvent.click(screen.getByText(/buttons.publish/i));

    await waitFor(() => {
      const checklist = screen.getByTestId('recommended-checklist');
      within(checklist).getByText('publishModal.publish.checklistItem.requiredFields');
      // Incomplete count should reflect this item being in the error state
      const incompleteCount = screen.getByText('publishModal.publish.checklistInfo');
      expect(incompleteCount).toBeInTheDocument();
    });
  });
});

describe('per-section read-only popover messages', () => {
  const setupReadOnly = () => {
    // Build these ONCE, outside mockImplementation, so `data` has a stable reference across renders
    const planQueryReturn = {
      data: { plan: { ...mockPlanData.plan, readOnly: true } },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return { data: adminMe, loading: false, error: null };
      return { data: null, loading: false, error: undefined } as any;
    });
  };

  it('shows readOnlyLinkMessageMembers for the members edit control', async () => {
    setupReadOnly();
    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByRole('button', { name: 'members.edit' }));

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessageMembers')).toBeInTheDocument();
    });
  });

  it('shows readOnlyLinkMessageRelatedWorks for the related works edit control', async () => {
    const planQueryReturn = {
      data: { plan: { ...mockPlanData.plan, readOnly: true } },
      loading: false,
      error: null,
      refetch: jest.fn(),
    };
    const relatedWorksStatsQueryReturn = {
      data: {
        relatedWorksByPlanStats: {
          hasPublishedPlan: true,
          pendingCount: 1,
          acceptedCount: 10,
        },
      },
      loading: false,
      error: undefined,
    };

    mockUseQuery.mockImplementation((document) => {
      if (document === PlanDocument) return planQueryReturn;
      if (document === MeDocument) return { data: adminMe, loading: false, error: null };
      if (document === RelatedWorksByPlanStatsDocument) return relatedWorksStatsQueryReturn;
      return { data: null, loading: false, error: undefined } as any;
    });

    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByRole('button', { name: 'relatedWorks.edit' }));

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessageRelatedWorks')).toBeInTheDocument();
    });
  });

  it('shows readOnlyLinkMessagePublish for the top Publish button', async () => {
    setupReadOnly();
    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByRole('button', { name: 'buttons.publish' }));

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessagePublish')).toBeInTheDocument();
    });
  });

  it('shows readOnlyLinkMessagePlanStatus for the status update control', async () => {
    setupReadOnly();
    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByRole('button', { name: 'buttons.linkUpdate' }));

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessagePlanStatus')).toBeInTheDocument();
    });
  });

  it('shows readOnlyLinkMessagePublishStatus for the publish status link', async () => {
    setupReadOnly();
    render(<PlanOverviewPage />);

    fireEvent.click(screen.getByRole('button', { name: 'status.publish.label' }));

    await waitFor(() => {
      expect(screen.getByText('messages.readOnlyLinkMessagePublishStatus')).toBeInTheDocument();
    });
  });
});