import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { useTranslations } from 'next-intl';
import Footer from '../index';
import '@testing-library/jest-dom';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock('next-intl', () => ({
  useTranslations: jest.fn(),
}));

// Footer component will be updated, so put in minimal tests for now
describe('Footer', () => {
  beforeEach(() => {
    (useTranslations as jest.Mock).mockReturnValue(
      (key: string, values?: Record<string, string | number>) => (values ? `${key} ${values.year}` : key)
    );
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
    expect(screen.getByText('github')).toBeInTheDocument();
    expect(screen.getByText('blog')).toBeInTheDocument();
    expect(screen.getByText('accessibility')).toBeInTheDocument();

    // Check for disclaimers
    expect(screen.getByAltText('ucopLogoAlt')).toBeInTheDocument();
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

  it('should not render any links with an empty or placeholder href', () => {
    const { container } = render(<Footer />);

    expect(container.querySelectorAll('a[href=""], a[href="#"]')).toHaveLength(0);
  });

  it('should render external links with target="_blank"', () => {
    render(<Footer />);

    // Check for external links
    const githubLink = screen.getByText('github');
    const blogLink = screen.getByText('blog');
    const accessibilityLink = screen.getByText('accessibility');

    expect(githubLink).toHaveAttribute('href', 'https://github.com/cdluc3/dmptool/wiki');
    expect(githubLink).toHaveAttribute('target', '_blank');

    expect(blogLink).toHaveAttribute('href', 'https://blog.dmptool.org');
    expect(blogLink).toHaveAttribute('target', '_blank');

    expect(accessibilityLink).toHaveAttribute('href', 'https://www.cdlib.org/about/accessibility.html');
    expect(accessibilityLink).toHaveAttribute('target', '_blank');
  });

  it('should pass axe accessibility test', async () => {
    const { container } = render(<Footer />);

    await act(async () => {
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
