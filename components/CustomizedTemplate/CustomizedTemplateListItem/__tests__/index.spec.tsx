import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@/utils/test-utils';
import CustomizedTemplateListItem from '../index';
import { CustomizedTemplatesProps } from '@/app/types';

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: jest.fn(() => jest.fn((key: string, values?: Record<string, string>) =>
    values ? `${key} ${JSON.stringify(values)}` : key
  )),
}));

// Mock DmpIcon
jest.mock('@/components/Icons', () => ({
  DmpIcon: ({ icon }: { icon: string }) => <span data-testid={`icon-${icon}`}>{icon}</span>,
}));

describe('CustomizedTemplateListItem', () => {
  const mockHandleAddCustomization = jest.fn();

  const baseItem: CustomizedTemplatesProps = {
    id: 1,
    title: 'NSF-DMS: Mathematical Sciences',
    link: '/en-US/template/223/customize',
    funder: 'National Science Foundation',
    lastCustomized: '02-08-2026',
    lastCustomizedByName: 'John Doe',
    customizationStatus: 'templateStatus.published',
    customizationState: 'published',
    defaultExpanded: false,
    templateModified: '02-08-2026',
  };
  beforeEach(() => {
    mockHandleAddCustomization.mockClear();
  });


  it('should render the template title and funder', () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    expect(screen.getByText('NSF-DMS: Mathematical Sciences')).toBeInTheDocument();
    expect(screen.getByText('National Science Foundation')).toBeInTheDocument();
  });

  it('should render title as a link when link is provided', () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    // Query by text content inside the heading instead
    const heading = screen.getByRole('heading', { level: 3 });
    const titleLink = within(heading).getByRole('link');

    expect(titleLink).toHaveTextContent('NSF-DMS: Mathematical Sciences');
    expect(titleLink).toHaveAttribute('href', '/en-US/template/223/customize');
  });

  it('should render all metadata when fully customized', () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const metadata = screen.getByTestId('template-metadata');

    expect(within(metadata).getByText('templateStatus.lastEdited {"date":"02-08-2026"}')).toBeInTheDocument();
    expect(within(metadata).queryByText(/John Doe/)).not.toBeInTheDocument();
    expect(within(metadata).getByText(/templateStatus.customizationStatus/)).toHaveClass('hidden-accessibly');
    expect(within(metadata).getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.published');
    // The original template's date is on its own line, below the customization details
    expect(within(metadata).queryByText(/templateStatus.templateLastUpdated/)).not.toBeInTheDocument();
    expect(screen.getByTestId('template-modified')).toHaveTextContent(
      'templateStatus.templateLastUpdated {"date":"02-08-2026"}'
    );
  });

  it('should style the status badge for the customization state', () => {
    const { rerender } = render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);
    expect(screen.getByTestId('customization-status-badge')).toHaveClass('badge', 'badgePublished');

    rerender(<CustomizedTemplateListItem
      item={{ ...baseItem, customizationStatus: 'templateStatus.draft', customizationState: 'draft' }}
      handleAddCustomization={mockHandleAddCustomization}
    />);
    expect(screen.getByTestId('customization-status-badge')).toHaveClass('badgeDraft');
    expect(screen.getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.draft');
  });

  it('should label the action Continue draft for a draft customization', () => {
    render(<CustomizedTemplateListItem
      item={{ ...baseItem, customizationStatus: 'templateStatus.draft', customizationState: 'draft' }}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const links = screen.getAllByRole('link', { name: 'actions.continueDraft NSF-DMS: Mathematical Sciences' });
    expect(links).toHaveLength(2);
    expect(links[1]).toHaveTextContent('actions.continueDraft');
    expect(links[1]).toHaveClass('button-link', 'button--primary');
  });

  it('should render minimal metadata for non-customized template', () => {
    const notCustomizedItem: CustomizedTemplatesProps = {
      id: 1,
      title: 'NSF-DMS: Mathematical Sciences',
      link: '/en-US/template/223/customize',
      funder: 'National Science Foundation',
      lastCustomized: null,
      customizationStatus: 'templateStatus.notCustomized',
      customizationState: 'notCustomized',
      defaultExpanded: false,
      templateModified: '02-08-2026',
    };

    render(<CustomizedTemplateListItem
      item={notCustomizedItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const metadata = screen.getByTestId('template-metadata');

    // Should NOT show when it was last edited
    expect(within(metadata).queryByText(/templateStatus.lastEdited/)).not.toBeInTheDocument();

    // Should show customization status and template modified
    expect(within(metadata).getByTestId('customization-status-badge')).toHaveTextContent('templateStatus.notCustomized');
    expect(within(metadata).getByTestId('customization-status-badge')).toHaveClass('badgeNotCustomized');
    expect(screen.getByTestId('template-modified')).toHaveTextContent(
      'templateStatus.templateLastUpdated {"date":"02-08-2026"}'
    );
  });

  it('should show warning icon when status is hasChanged', () => {
    const hasChangedItem = {
      ...baseItem,
      customizationStatus: 'templateStatus.hasChanged',
      customizationState: 'hasChanged' as const,
    };
    render(<CustomizedTemplateListItem
      item={hasChangedItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    expect(screen.getByTestId('icon-warning')).toBeInTheDocument();
  });

  it('should show Published and Unpublished changes badges, with no icon, when there are unpublished changes', () => {
    const unpublishedItem = {
      ...baseItem,
      customizationStatus: 'templateStatus.unPublished',
      customizationState: 'unpublishedChanges' as const,
    };
    render(<CustomizedTemplateListItem
      item={unpublishedItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const [published, unpublished] = screen.getAllByTestId('customization-status-badge');
    expect(published).toHaveTextContent('templateStatus.published');
    expect(published).toHaveClass('badgePublished');
    expect(unpublished).toHaveTextContent('templateStatus.unPublished');
    expect(unpublished).toHaveClass('badgeUnpublishedChanges');
    expect(screen.getByTestId('template-metadata')).toHaveTextContent(
      'templateStatus.customizationStatus: templateStatus.published, templateStatus.unPublished'
    );
    expect(screen.queryByTestId('icon-edit-square')).not.toBeInTheDocument();
    expect(screen.queryByTestId('icon-warning')).not.toBeInTheDocument();
  });

  it('should show when a customization with unpublished changes was last edited', () => {
    render(<CustomizedTemplateListItem
      item={{ ...baseItem, customizationStatus: 'templateStatus.unPublished', customizationState: 'unpublishedChanges' }}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const metadata = screen.getByTestId('template-metadata');
    expect(within(metadata).getByText('templateStatus.lastEdited {"date":"02-08-2026"}')).toBeInTheDocument();
    expect(metadata.querySelector('.badges')).toHaveClass('separator');
  });

  it('should not show icon when status is published', () => {
    const publishedItem = {
      ...baseItem,
      customizationStatus: 'templateStatus.published',
    };
    render(<CustomizedTemplateListItem
      item={publishedItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    expect(screen.queryByTestId('icon-warning')).not.toBeInTheDocument();
    expect(screen.queryByTestId('icon-edit-square')).not.toBeInTheDocument();
  });

  it('should not add separator class to first metadata item when no preceding content', () => {
    const minimalItem: CustomizedTemplatesProps = {
      id: 1,
      title: 'Test Template',
      link: '/test',
      funder: 'Test Funder',
      lastCustomized: '02-08-2026',
      customizationStatus: 'templateStatus.published',
      defaultExpanded: false,
      templateModified: null,
    };

    render(<CustomizedTemplateListItem
      item={minimalItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const metadata = screen.getByTestId('template-metadata');

    const lastEditedSpan = within(metadata).getByText(/templateStatus\.lastEdited/).closest('span');

    // It should NOT have the separator class since there's no preceding content
    expect(lastEditedSpan).not.toHaveClass('separator');
  });


  it('should render update button and call handleAddCustomization when clicked', async () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    // Query by text content directly
    const updateButton = screen.getAllByLabelText('links.update NSF-DMS: Mathematical Sciences');
    expect(updateButton[1]).toBeInTheDocument();

    await waitFor(async () => {
      fireEvent.click(updateButton[1]);
    });
    expect(mockHandleAddCustomization).toHaveBeenCalledWith(baseItem);
  });


  it('should start a customization from the title and the Customize button when the template is not customized yet', async () => {
    const notCustomizedItem: CustomizedTemplatesProps = {
      ...baseItem,
      id: undefined,
      link: undefined,
      lastCustomized: null,
      lastCustomizedByName: undefined,
      customizationStatus: 'templateStatus.notCustomized',
      customizationState: 'notCustomized',
    };
    render(<CustomizedTemplateListItem
      item={notCustomizedItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const links = screen.getAllByRole('link', { name: 'buttons.customize NSF-DMS: Mathematical Sciences' });
    // Both the title and the Customize button, and neither goes to a customization page that doesn't exist yet
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).not.toHaveAttribute('href');
    }
    // A secondary button, so it stands apart from the customizations' actions
    expect(links[1]).toHaveClass('button-link', 'secondary');

    fireEvent.click(links[0]);
    await waitFor(() => {
      expect(mockHandleAddCustomization).toHaveBeenCalledWith(notCustomizedItem);
    });
  });

  it('should have correct ARIA attributes', () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    // Check listitem role
    const listItem = screen.getByRole('listitem');
    expect(listItem).toBeInTheDocument();

    // Check heading has ID
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading).toHaveAttribute('id', 'nsf-dms:-mathematical-sciences-heading');
  });

  it('should have correct data-testid attribute', () => {
    render(<CustomizedTemplateListItem
      item={baseItem}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    expect(screen.getByTestId('template-list-item')).toBeInTheDocument();
    expect(screen.getByTestId('template-metadata')).toBeInTheDocument();
  });

  it('should not render empty customization status', () => {
    const itemWithEmptyStatus = {
      ...baseItem,
      customizationStatus: '',
    };
    render(<CustomizedTemplateListItem
      item={itemWithEmptyStatus}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    const metadata = screen.getByTestId('template-metadata');
    expect(within(metadata).queryByText(/templateStatus.customizationStatus/)).not.toBeInTheDocument();
  });

  it('should handle missing templateModified gracefully', () => {
    const itemWithoutModified = {
      ...baseItem,
      templateModified: null,
    };
    render(<CustomizedTemplateListItem
      item={itemWithoutModified}
      handleAddCustomization={mockHandleAddCustomization}
    />);

    expect(screen.queryByTestId('template-modified')).not.toBeInTheDocument();
    expect(screen.queryByText(/templateStatus.templateLastUpdated/)).not.toBeInTheDocument();
  });
});