import React from 'react';
import { act, render, screen, within } from '@/utils/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';

import ArchivedTemplatesPage from '../page';
import { useArchivedTemplatesStub } from '../../archivedTemplatesTempStub';

expect.extend(toHaveNoViolations);

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
}));

jest.mock('next-intl', () => ({
  useFormatter: jest.fn(() => ({
    dateTime: jest.fn(() => '12-17-2026'),
  })),
  useTranslations: jest.fn(() => jest.fn((key) => key)),
}));

// TEMP-84-STUB
jest.mock('../../archivedTemplatesTempStub', () => ({
  useArchivedTemplatesStub: jest.fn(() => []),
}));

const archivedTemplates = [
  {
    id: 12,
    name: 'NSF Generic – 2019 review (superseded)',
    ownerDisplayName: 'California Digital Library',
    archivedByName: 'Jane Admin',
    archivedAt: '2026-12-17T10:00:00.000Z',
  },
  {
    id: 7,
    name: 'NIH informal review',
    ownerDisplayName: 'California Digital Library',
    archivedByName: null,
    archivedAt: '2026-12-01T10:00:00.000Z',
  },
];

describe('ArchivedTemplatesPage', () => {
  beforeEach(() => {
    window.scrollTo = jest.fn();
    jest.mocked(useArchivedTemplatesStub).mockReturnValue(archivedTemplates);
  });

  it('should render the heading, description and breadcrumbs', () => {
    render(<ArchivedTemplatesPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'title' })).toBeInTheDocument();
    expect(screen.getByText('description')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'breadcrumbs.home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'breadcrumbs.templates' })).toHaveAttribute('href', '/template');
  });

  it('should list each archived template, marked Archived, with a View link to the template', () => {
    render(<ArchivedTemplatesPage />);

    const list = screen.getByRole('list', { name: 'templateList' });
    const items = within(list).getAllByTestId('template-list-item');
    expect(items).toHaveLength(2);

    const first = within(items[0]);
    expect(first.getByRole('heading', { level: 2 })).toHaveTextContent('NSF Generic – 2019 review (superseded)');
    expect(first.getByText('California Digital Library')).toBeInTheDocument();
    expect(first.getByText('status')).toBeInTheDocument();
    expect(first.getByText(/lastRevisedBy.*Jane Admin/)).toBeInTheDocument();
    expect(first.getByText(/lastUpdated.*12-17-2026/)).toBeInTheDocument();

    // The title and the View button both link to the template
    const links = first.getAllByRole('link', { name: 'view NSF Generic – 2019 review (superseded)' });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute('href', '/template/12'));
    expect(links[1]).toHaveTextContent('view');
  });

  it('should say when there are no archived templates', () => {
    jest.mocked(useArchivedTemplatesStub).mockReturnValue([]);
    render(<ArchivedTemplatesPage />);

    expect(screen.getByText('noArchivedTemplates')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'templateList' })).not.toBeInTheDocument();
  });

  it('should pass axe accessibility test', async () => {
    const { container } = render(<ArchivedTemplatesPage />);
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
