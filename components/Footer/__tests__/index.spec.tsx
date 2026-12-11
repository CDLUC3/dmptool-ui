import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { useTranslations } from 'next-intl';
import Footer from '../index';
import '@testing-library/jest-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import { useAuthContext } from '@/context/AuthContext';

expect.extend(toHaveNoViolations);

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(),
}));

jest.mock('@/context/AuthContext', () => ({
  useAuthContext: jest.fn(),
}));

// Footer component will be updated, so put in minimal tests for now
describe('Footer', () => {
  beforeEach(() => {
    (useTranslations as jest.Mock).mockReturnValue(
      (key: string, values?: Record<string, string | number>) => (values ? `${key} ${values.year}` : key)
    );
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: false });
  });

  it('should render the footer with the correct structure', () => {
    render(<Footer />);

    expect(useTranslations).toHaveBeenCalledWith('Footer');

    // Check for the logo
    expect(screen.getByAltText('logoAlt')).toBeInTheDocument();

    // Check for the "Get Started" button
    expect(screen.getByText('getStarted')).toBeInTheDocument();

    // Check for Quick Links section
    expect(screen.getByText('quickLinks')).toBeInTheDocument();
    expect(screen.getByText('funderRequirements')).toBeInTheDocument();
    expect(screen.getByText('publicPlans')).toBeInTheDocument();
    expect(screen.getByText('help')).toBeInTheDocument();
    expect(screen.getByText('termsAndPrivacy')).toBeInTheDocument();
    expect(screen.getByText('contact')).toBeInTheDocument();
    expect(screen.getByText('login')).toBeInTheDocument();

    // Check for External Links section
    expect(screen.getByText('externalLinks')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'github (opensInNewTab)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'blog (opensInNewTab)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'accessibility (opensInNewTab)' })).toBeInTheDocument();

    // Check for disclaimers
    expect(screen.getByAltText('cdlLogoLink')).toBeInTheDocument();
    expect(screen.getByText(/serviceOf/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`copyright ${new Date().getFullYear()}`))).toBeInTheDocument();
  });

  it('should link the Get Started button and quick links to their routes', () => {
    render(<Footer />);

    const expectedHrefs: Record<string, string> = {
      getStarted: '/login',
      funderRequirements: '/funder-requirements',
      publicPlans: '/public-plans',
      help: '/help',
      termsAndPrivacy: '/terms',
      contact: '/contact',
      login: '/login',
    };
    Object.entries(expectedHrefs).forEach(([name, href]) => {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    });
  });

  it('should link the Get Started button to the projects dashboard when the user is logged in', () => {
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: true });
    render(<Footer />);

    expect(screen.getByRole('link', { name: 'getStarted' })).toHaveAttribute('href', '/projects');
  });

  it('should link the Get Started button to login while the auth state is unknown', () => {
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: null });
    render(<Footer />);

    expect(screen.getByRole('link', { name: 'getStarted' })).toHaveAttribute('href', '/login');
  });

  it('should link the CDL logo to the California Digital Library website in a new tab', () => {
    render(<Footer />);

    const cdlLink = screen.getByRole('link', { name: 'cdlLogoLink (opensInNewTab)' });
    expect(cdlLink).toHaveAttribute('href', 'https://cdlib.org/');
    expect(cdlLink).toHaveAttribute('target', '_blank');
    expect(cdlLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('should not render any links with an empty or placeholder href', () => {
    const { container } = render(<Footer />);

    expect(container.querySelectorAll('a[href=""], a[href="#"]')).toHaveLength(0);
  });

  it('should open the external links in a new tab and tell screen reader users', () => {
    render(<Footer />);

    const expectedHrefs: Record<string, string> = {
      github: 'https://github.com/cdluc3/dmptool/wiki',
      blog: 'https://blog.dmptool.org',
      accessibility: 'https://www.cdlib.org/about/accessibility.html',
    };
    Object.entries(expectedHrefs).forEach(([name, href]) => {
      const link = screen.getByRole('link', { name: `${name} (opensInNewTab)` });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.querySelector('svg')).toBeInTheDocument();
    });
  });

  it('should pass axe accessibility test', async () => {
    const { container } = render(<Footer />);

    await act(async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
