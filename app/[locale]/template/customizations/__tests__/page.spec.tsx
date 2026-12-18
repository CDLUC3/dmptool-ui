import React from 'react';
import { act, fireEvent, render, screen, within, waitFor, cleanup } from '@/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '@apollo/client/testing/react';
import { InMemoryCache } from '@apollo/client';
import { useRouter } from '@/i18n/routing';
import { useToast } from '@/context/ToastContext';
import TemplateListCustomizationsPage from '../page';
import { axe, toHaveNoViolations } from 'jest-axe';
import {
  addCustomizationErrorMock,
  addCustomizationMock,
  addedCustomization,
  allItems,
  draftItem,
  mocks,
  notCustomizedItems,
  publishedItem,
  templateItem,
  templatesErrorMock,
  templatesQueryMock,
  unpublishedChangesItem,
} from '../__mocks__/customizableTemplates.mocks';

expect.extend(toHaveNoViolations);

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
  usePathname: jest.fn(() => '/template/customizations'),
}));

jest.mock('@/context/ToastContext', () => ({
  useToast: jest.fn(() => ({
    add: jest.fn(),
  })),
}));

// Returns the key, followed by the values when there are any, so tests can check both
jest.mock('next-intl', () => {
  const translate = (key: string, values?: Record<string, unknown>) =>
    values ? `${key} ${JSON.stringify(values)}` : key;
  translate.rich = (key: string, values: Record<string, (chunks: string) => React.ReactNode>) =>
    values.link ? values.link(key) : key;
  return {
    useFormatter: jest.fn(() => ({
      dateTime: jest.fn((date: Date) => date.toISOString().slice(0, 10)),
    })),
    useTranslations: jest.fn(() => translate),
  };
});

interface PageHeaderProps {
  title: string;
  description: string;
  actions: React.ReactNode;
  breadcrumbs: React.ReactNode;
}

jest.mock('@/components/PageHeader', () => {
  return {
    __esModule: true,
    default: ({ title, description, actions, breadcrumbs }: PageHeaderProps) => (
      <div data-testid="mock-page-header">
        <h1>{title}</h1>
        <p>{description}</p>
        <div data-testid="header-actions">{actions}</div>
        <div data-testid="breadcrumbs">{breadcrumbs}</div>
      </div>
    ),
  };
});

const titlesIn = (panel: HTMLElement) =>
  within(panel).getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);

const activePanel = () => screen.getByRole('tabpanel');

let apolloCache: InMemoryCache;
describe('TemplateListCustomizationsPage', () => {
  beforeEach(() => {
    apolloCache = new InMemoryCache();
    window.history.replaceState(null, '', '/template/customizations');
    HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  afterEach(async () => {
    // Flush pending Apollo microtasks
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
    });
    jest.clearAllMocks();
    await apolloCache.reset();
    cleanup();
  });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const renderPage = (apolloMocks: any[] = mocks) => render(
    <MockedProvider mocks={apolloMocks} cache={apolloCache}>
      <TemplateListCustomizationsPage />
    </MockedProvider>
  );
  /* eslint-enable @typescript-eslint/no-explicit-any */

  const openTab = async (name: RegExp) => {
    const tab = await screen.findByRole('tab', { name });
    await act(async () => {
      fireEvent.click(tab);
    });
  };

  it('should render the page header with correct title and description', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('title');
    expect(screen.getByText('description')).toBeInTheDocument();
    await screen.findAllByTestId('template-list-item');
  });

  it('should render breadcrumbs with correct links', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'breadcrumbs.home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'breadcrumbs.templates' })).toHaveAttribute('href', '/template');
  });

  it('should link to the organization templates page', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'organizationTemplatesPrompt' })).toHaveAttribute('href', '/template');
  });

  it('should show tabs with the number of customizations and templates, starting on the customizations', async () => {
    renderPage();

    const yoursTab = await screen.findByRole('tab', { name: 'tabs.yours {"count":3}' });
    expect(yoursTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'tabs.all {"count":5}' })).toHaveAttribute('aria-selected', 'false');
  });

  it('should list only the customizations, most recently edited first', async () => {
    renderPage();

    await screen.findAllByTestId('template-list-item');
    expect(titlesIn(activePanel())).toEqual([
      draftItem.versionedTemplateName,
      unpublishedChangesItem.versionedTemplateName,
      publishedItem.versionedTemplateName,
    ]);
    expect(within(activePanel()).getByRole('list', { name: 'results.listLabelYours' })).toBeInTheDocument();
    expect(screen.getByText('results.customizationsCount {"shown":3,"total":3}')).toBeInTheDocument();
  });

  it('should show each customization\'s status and the action that fits it', async () => {
    renderPage();

    const items = await screen.findAllByTestId('template-list-item');
    const [draft, unpublished, published] = items;

    expect(within(draft).getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.draft');
    expect(within(draft).getAllByRole('link', { name: `actions.continueDraft ${draftItem.versionedTemplateName}` })).toHaveLength(2);

    expect(within(unpublished).getAllByTestId('customization-status-badge').map(badge => badge.textContent)).toEqual([
      'templateStatus.published',
      'templateStatus.unPublished',
    ]);
    expect(within(unpublished).getAllByRole('link', { name: `links.update ${unpublishedChangesItem.versionedTemplateName}` })).toHaveLength(2);

    expect(within(published).getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.published');
    const publishedTitle = within(published).getByRole('heading', { level: 3 });
    expect(within(publishedTitle).getByRole('link')).toHaveAttribute('href', '/template/customizations/14');
  });

  it('should list every template alphabetically on the All templates tab, with Customize for those not customized', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');
    await openTab(/tabs\.all/);

    expect(screen.getByRole('tab', { name: /tabs\.all/ })).toHaveAttribute('aria-selected', 'true');
    expect(titlesIn(activePanel())).toEqual([
      'Arctic Research Template',
      'Biological Sciences',
      unpublishedChangesItem.versionedTemplateName,
      publishedItem.versionedTemplateName,
      draftItem.versionedTemplateName,
    ]);
    expect(window.location.hash).toBe('#all');

    const arctic = screen.getAllByTestId('template-list-item')[0];
    expect(within(arctic).getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.notCustomized');
    // Not customized yet, so neither link goes to a customization page
    const links = within(arctic).getAllByRole('link', { name: 'buttons.customize Arctic Research Template' });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).not.toHaveAttribute('href');
    }
  });

  it('should open the tab named in the URL hash', async () => {
    window.history.replaceState(null, '', '/template/customizations#all');
    renderPage();

    await screen.findAllByTestId('template-list-item');
    expect(screen.getByRole('tab', { name: /tabs\.all/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('should filter by template or organization name as the user types', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');

    fireEvent.change(within(activePanel()).getByRole('searchbox', { name: 'filters.searchLabel' }), {
      target: { value: 'energy' },
    });

    expect(titlesIn(activePanel())).toEqual([unpublishedChangesItem.versionedTemplateName]);
    expect(screen.getByText('results.customizationsCount {"shown":1,"total":1}')).toBeInTheDocument();
  });

  it('should filter by customization status', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');

    fireEvent.click(within(activePanel()).getByTestId('select-button'));
    await userEvent.click(await screen.findByRole('option', { name: 'templateStatus.draft' }));

    await waitFor(() => {
      expect(titlesIn(activePanel())).toEqual([draftItem.versionedTemplateName]);
    });
  });

  it('should include customizations with unpublished changes when filtering by Published', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');

    fireEvent.click(within(activePanel()).getByTestId('select-button'));
    await userEvent.click(await screen.findByRole('option', { name: 'templateStatus.published' }));

    await waitFor(() => {
      expect(titlesIn(activePanel())).toEqual([
        unpublishedChangesItem.versionedTemplateName,
        publishedItem.versionedTemplateName,
      ]);
    });

    fireEvent.click(within(activePanel()).getByTestId('select-button'));
    await userEvent.click(await screen.findByRole('option', { name: 'templateStatus.unPublished' }));

    await waitFor(() => {
      expect(titlesIn(activePanel())).toEqual([unpublishedChangesItem.versionedTemplateName]);
    });
  });

  it('should offer to clear the filters when nothing matches', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');

    fireEvent.change(within(activePanel()).getByRole('searchbox', { name: 'filters.searchLabel' }), {
      target: { value: 'no such template' },
    });
    expect(screen.getByText('results.noMatches')).toBeInTheDocument();
    expect(screen.queryByTestId('template-list-item')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'filters.clearFilters' }));

    expect(screen.getAllByTestId('template-list-item')).toHaveLength(3);
    expect(within(activePanel()).getByRole('searchbox', { name: 'filters.searchLabel' })).toHaveValue('');
  });

  it('should keep each tab\'s filters when switching tabs', async () => {
    renderPage();
    await screen.findAllByTestId('template-list-item');

    fireEvent.change(within(activePanel()).getByRole('searchbox', { name: 'filters.searchLabel' }), {
      target: { value: 'energy' },
    });
    await openTab(/tabs\.all/);
    expect(screen.getAllByTestId('template-list-item')).toHaveLength(5);

    await openTab(/tabs\.yours/);
    expect(within(activePanel()).getByRole('searchbox', { name: 'filters.searchLabel' })).toHaveValue('energy');
    expect(titlesIn(activePanel())).toEqual([unpublishedChangesItem.versionedTemplateName]);
  });

  it('should start on All templates when the organization has no customizations, and say so on the other tab', async () => {
    renderPage([templatesQueryMock(notCustomizedItems)]);

    expect(await screen.findByRole('tab', { name: 'tabs.all {"count":2}' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('template-list-item')).toHaveLength(2);

    await openTab(/tabs\.yours/);
    expect(screen.getByText('results.noCustomizations')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'results.browseAllTemplates' }));
    });
    expect(screen.getByRole('tab', { name: /tabs\.all/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('should show 10 templates at a time, with Load more for the rest', async () => {
    const manyTemplates = Array.from({ length: 12 }, (_, i) => templateItem({
      versionedTemplateId: 200 + i,
      versionedTemplateName: `Template ${String(i + 1).padStart(2, '0')}`,
    }));
    renderPage([templatesQueryMock(manyTemplates)]);

    expect(await screen.findAllByTestId('template-list-item')).toHaveLength(10);
    expect(screen.getByText('results.templatesCount {"shown":10,"total":12}')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId('load-more-all'));
    });

    expect(screen.getAllByTestId('template-list-item')).toHaveLength(12);
    expect(screen.queryByTestId('load-more-all')).not.toBeInTheDocument();
  });

  it('should load every page of templates', async () => {
    renderPage([
      templatesQueryMock(allItems.slice(0, 3), { nextCursor: 'cursor-1' }),
      templatesQueryMock(allItems.slice(3), { cursor: 'cursor-1' }),
    ]);

    expect(await screen.findByRole('tab', { name: 'tabs.all {"count":5}' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'tabs.yours {"count":3}' })).toBeInTheDocument();
  });

  it('should show an error when the templates can\'t be loaded', async () => {
    renderPage([templatesErrorMock]);

    expect(await screen.findByText('messages.error.loadTemplatesError')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('should pass axe accessibility test', async () => {
    const { container } = renderPage();
    await screen.findAllByTestId('template-list-item');

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('handleAddCustomization', () => {
    let mockPush: jest.Mock;
    let mockToastAdd: jest.Mock;
    const notCustomized = templateItem({ versionedTemplateId: 999, versionedTemplateName: 'Test Template' });

    beforeEach(() => {
      mockPush = jest.fn();
      mockToastAdd = jest.fn();
      (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
      (useToast as jest.Mock).mockReturnValue({ add: mockToastAdd });
    });

    const pressCustomize = async () => {
      const [, action] = await screen.findAllByRole('link', { name: 'buttons.customize Test Template' });
      await act(async () => {
        fireEvent.click(action);
      });
    };

    it('should open an existing customization without creating one', async () => {
      renderPage();

      const [, action] = await screen.findAllByRole('link', { name: `links.update ${publishedItem.versionedTemplateName}` });
      await act(async () => {
        fireEvent.click(action);
      });

      expect(mockPush).toHaveBeenCalledWith('/template/customizations/14');
    });

    it('should create a customization and open it', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationMock(999, addedCustomization(19, 999)),
      ]);

      await pressCustomize();

      await waitFor(() => {
        expect(mockToastAdd).toHaveBeenCalledWith(expect.any(String), { type: 'success' });
      });
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/template/customizations/19');
      });
    });

    it('should show the errors the mutation returns', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationMock(999, {
          ...addedCustomization(null, 999),
          errors: { __typename: 'TemplateCustomizationErrors', general: 'Something went wrong' },
        }),
      ]);

      await pressCustomize();

      expect(await screen.findByText('Something went wrong')).toBeInTheDocument();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should show an error when the mutation returns no id', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationMock(999, addedCustomization(null, 999)),
      ]);

      await pressCustomize();

      expect(await screen.findByText('messaging.somethingWentWrong')).toBeInTheDocument();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should show an error when the mutation fails', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationErrorMock(999),
      ]);

      await pressCustomize();

      expect(await screen.findByText('messaging.somethingWentWrong')).toBeInTheDocument();
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should show the loading state while creating the customization', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationMock(999, addedCustomization(19, 999), { delay: 100 }),
      ]);

      await pressCustomize();

      expect(await screen.findByTestId('loading-component')).toBeInTheDocument();
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/template/customizations/19');
      });
    });

    it('should hide the loading state and keep the list after an error', async () => {
      renderPage([
        templatesQueryMock([notCustomized]),
        addCustomizationErrorMock(999, { delay: 100 }),
      ]);

      await pressCustomize();

      expect(await screen.findByTestId('loading-component')).toBeInTheDocument();
      expect(await screen.findByText('messaging.somethingWentWrong')).toBeInTheDocument();
      expect(screen.queryByTestId('loading-component')).not.toBeInTheDocument();
      expect(screen.getAllByTestId('template-list-item')).toHaveLength(1);
    });
  });
});
