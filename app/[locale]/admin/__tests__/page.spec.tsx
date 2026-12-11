/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import {
  AdminFeedbackRequestNotificationsDocument,
  MeDocument,
  TemplateCustomizationsNeedingReviewDocument,
} from '@/generated/graphql';
import { mockScrollIntoView } from '@/__mocks__/common';
import AdminOverviewPage from '../page';

expect.extend(toHaveNoViolations);

jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
}));

import { useQuery } from '@apollo/client/react';

jest.mock('@/components/PageHeader', () => {
  return function MockPageHeader({ title, description, breadcrumbs }: { title: string; description?: string; breadcrumbs?: React.ReactNode }) {
    return (
      <div data-testid="page-header">
        <h1>{title}</h1>
        {description && <div data-testid="page-description">{description}</div>}
        {breadcrumbs}
      </div>
    );
  };
});

jest.mock('@/components/PageLinkCard', () => {
  return function MockPageLinkCard({ sections, layout }: { sections: any[]; layout?: string }) {
    return (
      <div data-testid="page-link-card" data-layout={layout}>
        {sections.map((section: any, i: number) =>
          section.items.map((item: any, j: number) => (
            <div key={`${i}-${j}`} data-testid={`link-item-${item.title}`}>
              {item.hasNotification && <span data-testid="notification-badge">{item.notificationCount}</span>}
            </div>
          ))
        )}
      </div>
    );
  };
});

jest.mock('@/components/Admin/NeedsAttention', () => {
  return function MockNeedsAttention({ items, totalCount, isLoading }: { items: any[]; totalCount: number; isLoading?: boolean }) {
    return (
      <ul data-testid="needs-attention" data-loading={String(Boolean(isLoading))} data-total={totalCount}>
        {items.map((item) => <li key={item.key}>{item.key}</li>)}
      </ul>
    );
  };
});

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock('@/utils/routes', () => ({
  routePath: (key: string) => `/${key}`,
}));

jest.mock('@/utils/index', () => ({
  handleApolloError: jest.fn((err: Error) => ({ wasRealError: err.name !== 'AbortError', message: err.message })),
}));

type QueryResult = { data?: any; loading?: boolean; error?: Error };

const mockQueries = ({ me = {}, feedback = {}, customizations = {} }: {
  me?: QueryResult;
  feedback?: QueryResult;
  customizations?: QueryResult;
}) => {
  (useQuery as unknown as jest.Mock).mockImplementation((document: unknown) => {
    if (document === MeDocument) return { loading: false, ...me };
    if (document === AdminFeedbackRequestNotificationsDocument) return { loading: false, ...feedback };
    if (document === TemplateCustomizationsNeedingReviewDocument) return { loading: false, ...customizations };
    throw new Error('Unexpected query');
  });
};

// Feedback request n was requested n days after the epoch, so a higher n is newer
const feedbackData = (ids: number[]) => ({
  adminNotifications: {
    items: ids.map((id) => ({
      id,
      notificationType: 'FEEDBACK_REQUESTED',
      created: null,
      createdBy: null,
      plan: { id: 100 + id, title: `Plan ${id}`, project: { id: 1 } },
      feedback: { id, requested: String(id * 86400000), completed: null },
    })),
  },
});

const customizationData = (ids: number[]) => ({
  customizableTemplates: {
    items: ids.map((id) => ({
      customizationId: id,
      customizationMigrationStatus: 'STALE',
      customizationLastCustomized: String(id * 86400000),
      versionedTemplateName: `Template ${id}`,
      versionedTemplateAffiliationName: 'NSF',
    })),
  },
});

const listedKeys = () => Array.from(screen.getByTestId('needs-attention').children).map((li) => li.textContent);

describe('AdminOverviewPage', () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = mockScrollIntoView;
    mockQueries({});
  });

  it('renders the page title, breadcrumbs and the organization name', () => {
    mockQueries({
      me: { data: { me: { affiliation: { name: 'Org name', displayName: 'University of California (UC)' } } } },
    });
    render(<AdminOverviewPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'title' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'breadcrumbs.home' })).toHaveAttribute('href', '/app.home');
    expect(screen.getByTestId('page-description')).toHaveTextContent('University of California (UC)');
  });

  it('falls back to the organization name, and leaves the description out until it loads', () => {
    mockQueries({ me: { data: { me: { affiliation: { name: 'Org name', displayName: null } } } } });
    const { unmount } = render(<AdminOverviewPage />);
    expect(screen.getByTestId('page-description')).toHaveTextContent('Org name');
    unmount();

    mockQueries({});
    render(<AdminOverviewPage />);
    expect(screen.queryByTestId('page-description')).not.toBeInTheDocument();
  });

  it('shows the link sections as a grid, starting with projects and plans, without a notifications badge', () => {
    render(<AdminOverviewPage />);
    const card = screen.getByTestId('page-link-card');
    expect(card).toHaveAttribute('data-layout', 'grid');
    expect(Array.from(card.children).slice(0, 5).map((item) => item.getAttribute('data-testid'))).toEqual([
      'link-item-sections.organisationTemplatesAndPlans.items.projectAndPlans.title',
      'link-item-sections.organisationTemplatesAndPlans.items.notifications.title',
      'link-item-sections.organisationTemplatesAndPlans.items.organizationTemplates.title',
      'link-item-sections.organisationTemplatesAndPlans.items.templateCustomizations.title',
      'link-item-sections.organisationTemplatesAndPlans.items.guidance.title',
    ]);
    expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
  });

  it('checks recent notifications and customizations on every visit', () => {
    render(<AdminOverviewPage />);
    expect(useQuery).toHaveBeenCalledWith(AdminFeedbackRequestNotificationsDocument, {
      variables: { paginationOptions: { type: 'CURSOR', limit: 100 } },
      fetchPolicy: 'cache-and-network',
    });
    expect(useQuery).toHaveBeenCalledWith(TemplateCustomizationsNeedingReviewDocument, {
      fetchPolicy: 'cache-and-network',
    });
  });

  it('lists the five newest feedback requests and template updates together, with the total', () => {
    mockQueries({
      feedback: { data: feedbackData([1, 3, 5, 7, 9]) },
      customizations: { data: { customizableTemplates: { items: [...customizationData([2, 4, 6, 8]).customizableTemplates.items, null] } } },
    });
    render(<AdminOverviewPage />);

    expect(screen.getByTestId('needs-attention')).toHaveAttribute('data-loading', 'false');
    expect(screen.getByTestId('needs-attention')).toHaveAttribute('data-total', '9');
    expect(listedKeys()).toEqual(['feedback-9', 'customization-8', 'feedback-7', 'customization-6', 'feedback-5']);
  });

  it('shows Needs your attention as loading until both lists have arrived', () => {
    mockQueries({ feedback: { data: feedbackData([1]) }, customizations: { loading: true } });
    const { unmount } = render(<AdminOverviewPage />);
    expect(screen.getByTestId('needs-attention')).toHaveAttribute('data-loading', 'true');
    unmount();

    mockQueries({ feedback: { loading: true }, customizations: { data: customizationData([]) } });
    render(<AdminOverviewPage />);
    expect(screen.getByTestId('needs-attention')).toHaveAttribute('data-loading', 'true');
  });

  it('shows an error instead of Needs your attention when either list cannot be loaded', () => {
    mockQueries({ customizations: { error: new Error('Network error') } });
    const { unmount } = render(<AdminOverviewPage />);
    expect(screen.getByText('needsAttention.loadFailed')).toBeInTheDocument();
    expect(screen.queryByTestId('needs-attention')).not.toBeInTheDocument();
    unmount();

    mockQueries({ feedback: { error: new Error('Network error') } });
    render(<AdminOverviewPage />);
    expect(screen.getByText('needsAttention.loadFailed')).toBeInTheDocument();
  });

  it('ignores aborted requests', () => {
    const aborted = new Error('aborted');
    aborted.name = 'AbortError';
    mockQueries({ feedback: { error: aborted } });
    render(<AdminOverviewPage />);

    expect(screen.queryByText('needsAttention.loadFailed')).not.toBeInTheDocument();
  });

  it('should pass axe accessibility test', async () => {
    mockQueries({ feedback: { data: feedbackData([1]) }, customizations: { data: customizationData([2]) } });
    const { container } = render(<AdminOverviewPage />);
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
