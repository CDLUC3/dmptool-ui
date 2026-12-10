'use client';

import React, { ReactNode, useEffect } from 'react';
import BackButton from "@/components/BackButton";
import './pageheader.scss';
import { stripHtml } from "@/utils/general";

const ESCAPED_CHARACTERS: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
};

// stripHtml (sanitize-html) escapes characters such as "&" in its output. The title is shown as text, not HTML,
// so turn them back into the characters, or React shows "&amp;"
const toPlainText = (title: string): string =>
  (stripHtml(title) ?? '').replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => ESCAPED_CHARACTERS[entity]);

interface PageHeaderProps {
  /** The main title of the page */
  title: string;
  /** Optional description text below the title */
  description?: ReactNode;
  /** Whether to show the back button - defaults to true */
  showBackButton?: boolean;
  /** Optional breadcrumbs component */
  breadcrumbs?: ReactNode;
  /** Optional actions (buttons) to be displayed */
  actions?: ReactNode;
  /** Additional CSS classes */
  className?: string;
}

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  showBackButton = true,
  breadcrumbs,
  actions,
  className = ''
}: PageHeaderProps) => {


  const plainTitle = toPlainText(title);

  useEffect(() => {
    // Don't set document.title if plainTitle is empty or undefined
    if (!plainTitle || plainTitle.trim() === '') {
      return; // Skip this render, wait for the real title
    }

    document.title = `${plainTitle} | DMP Tool`;
    window.scrollTo(0, 0);
  }, [plainTitle]);


  return (
    <div className={`template-editor-header ${className}`.trim()}>
      {/* Breadcrumbs slot */}
      {breadcrumbs && (
        <div className="mb-4">
          {breadcrumbs}
        </div>
      )}

      {/* Back button */}
      {showBackButton && (
        <BackButton />
      )}

      <div className="pageheader-container">
        {/* Title and description section */}
        <div className="">
          <h1 className="pageheader-title">{plainTitle}</h1>
          {description && (
            <p className="pageheader-intro">
              {description}
            </p>
          )}
        </div>

        {/* Actions slot - can contain one or multiple buttons */}
        {actions && (
          <div className="heading-buttons-actions">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
