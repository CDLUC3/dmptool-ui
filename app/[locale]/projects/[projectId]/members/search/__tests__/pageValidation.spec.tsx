import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing/react';
import '@testing-library/jest-dom';

import { MemberRolesDocument } from '@/generated/graphql';
import { addProjectMemberAction } from '@/app/actions';
import ProjectsProjectMembersSearch from '../page';

// Unlike page.spec.tsx, this renders the real Form and the real useProjectMemberForm hook,
// so it covers the browser's built-in form validation and the error summary scrolling.

jest.mock('next/navigation', () => ({
  useParams: () => ({ projectId: '123' }),
}));

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/context/ToastContext', () => ({
  useToast: () => ({ add: jest.fn() }),
}));

jest.mock('@/app/actions', () => ({
  addProjectMemberAction: jest.fn(),
}));

const memberRolesMock = {
  request: { query: MemberRolesDocument },
  result: {
    data: {
      memberRoles: [
        { __typename: 'MemberRole', id: 1, label: 'Principal Investigator', displayOrder: 1, uri: 'http://credit.niso.org/test1/', description: '', isDefault: false },
      ],
    },
  },
};

const renderPage = async () => {
  render(
    <MockedProvider mocks={[memberRolesMock]}>
      <ProjectsProjectMembersSearch />
    </MockedProvider>
  );
  // Let the member roles query resolve
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

const submit = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /buttons.addToProject/ }));
  });
};

describe('ProjectsProjectMembersSearch form validation', () => {
  beforeEach(() => {
    window.scrollTo = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should scroll to the error summary every time Save is pressed with errors', async () => {
    await renderPage();

    fireEvent.change(document.getElementById('firstName')!, { target: { value: 'Jane' } });
    fireEvent.change(document.getElementById('lastName')!, { target: { value: 'Doe' } });

    // First save: affiliation and roles are missing
    await submit();
    const summary = screen.getByTestId('error-messages');
    expect(summary).toHaveTextContent('messaging.errors.affiliationRequired');
    expect(summary).toHaveFocus();
    expect(summary.scrollIntoView).toHaveBeenCalledTimes(1);

    // Second save without changes: invalid fields must not block the submit,
    // so the summary is scrolled to and focused again
    act(() => {
      document.getElementById('firstName')!.focus();
    });
    await submit();
    expect(screen.getByTestId('error-messages')).toHaveFocus();
    expect(summary.scrollIntoView).toHaveBeenCalledTimes(2);
    expect(addProjectMemberAction).not.toHaveBeenCalled();
  });
});
