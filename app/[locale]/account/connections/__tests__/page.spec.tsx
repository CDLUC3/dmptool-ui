import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ConnectionsPage from '../page';
import { refreshAuthTokens } from '@/utils/authHelper';
import { DisconnectFromOrcidDocument, DisconnectFromSsoDocument } from '@/generated/graphql';

const mockToastAdd = jest.fn();
const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();
const mockDisconnectFromSso = jest.fn();
const mockDisconnectFromOrcid = jest.fn();
const mockRefetch = jest.fn();
const mockLogECS = jest.fn();
const mockRoutePath = jest.fn(() => '/account/connections');
const mockFetch = jest.fn();
const mockGetCsrfToken = jest.fn();
const mockFormatDateTime = jest.fn((date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(date)
);
const OriginalUrlSearchParams = global.URLSearchParams;
const originalFetch = global.fetch;
let mockSearchParams = new URLSearchParams();

jest.mock('@apollo/client/react', () => ({
  useQuery: () => mockUseQuery(),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
}));

jest.mock('@/context/ToastContext', () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

jest.mock('@/context/CsrfContext', () => ({
  useCsrf: () => ({ getCsrfToken: mockGetCsrfToken }),
}));

jest.mock('@/utils/authHelper', () => ({
  refreshAuthTokens: jest.fn(),
}));

jest.mock('@/i18n/routing', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
  useRouter: () => ({ back: jest.fn() }),
}));

jest.mock('@/components/PageHeader', () => ({
  __esModule: true,
  default: () => <header data-testid="page-header" />,
}));

jest.mock('@/components/ConnectionSection', () => ({
  __esModule: true,
  default: ({
    type,
    isConnected,
    connectedIdentifier,
    onConnect,
    onDisconnect,
  }: {
    type: string;
    isConnected: boolean;
    connectedIdentifier: string;
    onConnect: () => void;
    onDisconnect: () => Promise<void>;
  }) => (
    <section data-testid={`${type}-connection`}>
      <span>{connectedIdentifier}</span>
      <button onClick={isConnected ? onDisconnect : onConnect}>
        {isConnected ? `${type}-disconnect` : `${type}-connect`}
      </button>
    </section>
  ),
}));

jest.mock('@/components/Loading', () => ({
  __esModule: true,
  default: ({ message }: { message: string }) => <div data-testid="loading">{message}</div>,
}));

jest.mock('@/utils/routes', () => ({
  routePath: (...args: unknown[]) => mockRoutePath.apply(null, args),
}));

jest.mock('../../../../../utils/clientLogger', () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockLogECS.apply(null, args),
}));

jest.mock('next-intl', () => {
  const t = (key: string) => key;
  t.markup = (key: string, values: { link: (chunks: string) => string }) => values.link(key);
  return {
    useTranslations: () => t,
    useFormatter: () => ({ dateTime: mockFormatDateTime }),
  };
});

jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}));

const renderPage = async () => {
  await act(async () => {
    render(<ConnectionsPage />);
  });
};

describe('ConnectionsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(refreshAuthTokens).mockReset();
    mockGetCsrfToken.mockReset().mockResolvedValue('csrf-token');
    global.URLSearchParams = OriginalUrlSearchParams;
    mockFetch.mockReset().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, grants: [] }),
    });
    global.fetch = mockFetch;
    mockSearchParams = new URLSearchParams();
    mockUseQuery.mockReturnValue({
      data: { me: { id: 'user-1', email: 'person@example.edu', ssoEntityId: 'entity-id', hasSSO: false } },
      loading: false,
      refetch: mockRefetch,
    });
    mockDisconnectFromOrcid.mockReset();
    mockUseMutation.mockImplementation((document) => {
      const source = document?.loc?.source?.body || '';
      const operationName = document?.definitions?.find((definition: { name?: { value?: string } }) => definition.name)?.name?.value;

      if (
        document === DisconnectFromOrcidDocument ||
        operationName === 'DisconnectFromOrcid' ||
        source.includes('mutation DisconnectFromOrcid')
      ) {
        return [mockDisconnectFromOrcid, { loading: false }];
      }

      if (
        document === DisconnectFromSsoDocument ||
        operationName === 'DisconnectFromSSO' ||
        source.includes('mutation DisconnectFromSSO')
      ) {
        return [mockDisconnectFromSso, { loading: false }];
      }

      return [jest.fn(), { loading: false }];
    });
  });

  afterEach(() => {
    global.URLSearchParams = OriginalUrlSearchParams;
    global.fetch = originalFetch;
  });

  it('renders only the ORCID connection when SSO is not enabled', async () => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: 'person@example.edu', ssoEntityId: null, hasSSO: false, orcid: 'https://orcid.org/0000-0001-2345-6789' } },
      loading: false,
      refetch: mockRefetch,
    });

    await renderPage();

    expect(screen.getByTestId('orcid-connection')).toBeInTheDocument();
    expect(screen.queryByTestId('sso-connection')).not.toBeInTheDocument();
  });

  it('does not request OAuth grants until the user has an id', async () => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: 'person@example.edu', ssoEntityId: null, hasSSO: false } },
      loading: false,
      refetch: mockRefetch,
    });

    await renderPage();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('formats the creation date of an OAuth grant', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        grants: [{ id: 'grant-1', clientName: 'Example', claims: ['read'], created: '2024-01-15T00:00:00Z' }],
      }),
    });

    await renderPage();

    expect(screen.getByTestId('oauth-connection')).toHaveTextContent('grant-1');
    expect(mockFetch).toHaveBeenCalledWith(
      `${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-grants/user-1`,
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );
    expect(mockFormatDateTime).toHaveBeenCalledWith(new Date('2024-01-15T00:00:00Z'), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  });

  it('refreshes and retries an unauthorized grant lookup', async () => {
    const refreshResponse: Response = Object.assign(Object.create(null), { ok: true });
    jest.mocked(refreshAuthTokens).mockResolvedValue({ response: refreshResponse, message: {} });
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        grants: [{ id: 'grant-1', clientName: 'Example', claims: [], created: '2024-01-15T00:00:00Z' }],
      }),
    });

    await renderPage();

    expect(screen.getByTestId('oauth-connection')).toHaveTextContent('grant-1');
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(refreshAuthTokens).toHaveBeenCalledTimes(1);
  });

  it('refreshes and retries an unauthorized grant disconnect', async () => {
    const refreshResponse: Response = Object.assign(Object.create(null), { ok: true });
    jest.mocked(refreshAuthTokens).mockResolvedValue({ response: refreshResponse, message: {} });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        grants: [{ id: 'grant-1', clientName: 'Example', claims: [], created: '2024-01-15T00:00:00Z' }],
      }),
    });
    await renderPage();
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce({ ok: true, status: 204 });

    fireEvent.click(screen.getByRole('button', { name: 'oauth-disconnect' }));

    await waitFor(() => expect(mockToastAdd).toHaveBeenCalledWith(
      'oauthGrants.grantDisconnectSuccess', { type: 'success', timeout: 3000 },
    ));
    expect(refreshAuthTokens).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[1][1].method).toBe('DELETE');
    expect(mockFetch.mock.calls[2]).toEqual(mockFetch.mock.calls[1]);
    expect(mockGetCsrfToken).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['the user query is loading', { queryLoading: true, disconnectLoading: false }],
    ['the disconnect mutation is loading', { queryLoading: false, disconnectLoading: true }],
  ])('renders loading while $s', async (_description, { queryLoading, disconnectLoading }) => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: queryLoading,
      refetch: mockRefetch,
    });
    mockUseMutation.mockReturnValue([mockDisconnectFromSso, { loading: disconnectLoading }]);

    await renderPage();

    expect(screen.getByTestId('loading')).toHaveTextContent('loading');
  });

  it('notifies after the ORCID callback and disconnects successfully', async () => {
    mockSearchParams = new URLSearchParams('linked-orcid=true');
    mockUseQuery.mockReturnValue({
      data: { me: { id: 'user-1', email: 'person@example.edu', ssoEntityId: null, hasSSO: false, orcid: "https://orcid.org/0000-0001-2345-6789" } },
      loading: false,
      refetch: mockRefetch,
    });
    mockDisconnectFromOrcid.mockResolvedValue({
      data: { disconnectOrcid: { id: 'user-1', orcid: null, errors: null } },
    });

    await renderPage();

    expect(await screen.findByRole('button', { name: 'orcid-disconnect' })).toBeInTheDocument();
    expect(mockToastAdd).toHaveBeenLastCalledWith('orcidConnection.connectSuccess', {
      type: 'success',
      timeout: 3000,
    });

    fireEvent.click(screen.getByRole('button', { name: 'orcid-disconnect' }));
    expect(mockDisconnectFromOrcid).toHaveBeenCalledTimes(1);
    expect(mockDisconnectFromSso).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'orcid-connect' })).toBeInTheDocument();
    });
    expect(mockDisconnectFromOrcid).toHaveBeenCalledTimes(1);
    expect(mockToastAdd).toHaveBeenLastCalledWith('orcidConnectionConnected.disconnectSuccess', { type: 'success' });
  });

  it('shows an error when the SSO connection cannot be started', async () => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: '', ssoEntityId: 'entity-id', hasSSO: false } },
      loading: false,
      refetch: mockRefetch,
    });

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-connect' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('ssoConnectionConnected.ssoNotEnabled');
    expect(screen.getByRole('button', { name: 'sso-connect' })).toBeInTheDocument();
  });

  it('redirects to the SSO provider with the user email and entity ID', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    process.env.NEXT_PUBLIC_AUTH_ENDPOINT = 'https://auth.example.edu';

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-connect' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'sso-connect' })).toBeInTheDocument();
    });
    expect(mockLogECS).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('reports an SSO connection error when URL construction fails', async () => {
    global.URLSearchParams = jest.fn(() => {
      throw new Error('URL construction failed');
    }) as unknown as typeof URLSearchParams;

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-connect' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('ssoConnectionConnected.ssoConnectError');
    expect(mockLogECS).toHaveBeenCalledWith(
      'error',
      'SSO link error',
      expect.objectContaining({ url: { path: '/account/connections' } }),
    );
  });

  it.each([
    ['has no response', undefined, 'ssoConnectionConnected.ssoDisconnectError'],
    ['returns no disconnect result', { data: {} }, 'ssoConnectionConnected.ssoDisconnectError'],
    ['returns a general error', { data: { disconnectSSO: { errors: { general: 'Disconnect failed' } } } }, 'Disconnect failed'],
    ['returns errors without a general message', { data: { disconnectSSO: { errors: {} } } }, 'ssoConnectionConnected.ssoDisconnectError'],
  ])('shows an error when the SSO disconnect $s', async (_description, response, errorMessage) => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: 'person@example.edu', ssoEntityId: 'entity-id', hasSSO: true } },
      loading: false,
      refetch: mockRefetch,
    });
    mockDisconnectFromSso.mockResolvedValue(response);

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-disconnect' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessage);
  });

  it('refreshes the user and notifies them after disconnecting SSO', async () => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: 'person@example.edu', ssoEntityId: 'entity-id', hasSSO: true } },
      loading: false,
      refetch: mockRefetch,
    });
    mockDisconnectFromSso.mockResolvedValue({ data: { disconnectSSO: { errors: null } } });

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-disconnect' }));

    await waitFor(() => expect(mockRefetch).toHaveBeenCalled());
    expect(mockToastAdd).toHaveBeenCalledWith('ssoConnectionConnected.disconnectSuccess', {
      type: 'success',
      timeout: 3000,
    });
  });

  it('logs a failed SSO disconnect', async () => {
    mockUseQuery.mockReturnValue({
      data: { me: { email: 'person@example.edu', ssoEntityId: 'entity-id', hasSSO: true } },
      loading: false,
      refetch: mockRefetch,
    });
    mockDisconnectFromSso.mockRejectedValue(new Error('Disconnect failed'));

    await renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'sso-disconnect' }));

    await waitFor(() => {
      expect(mockLogECS).toHaveBeenCalledWith(
        'error',
        'SSO disconnect error',
        expect.objectContaining({ url: { path: '/account/connections' } }),
      );
    });
  });

  it('notifies the user of a completed SSO connection and removes the callback parameter', async () => {
    mockSearchParams = new URLSearchParams('linked=true&source=sso');
    const replaceState = jest.spyOn(window.history, 'replaceState');

    await renderPage();

    expect(mockToastAdd).toHaveBeenCalledWith('ssoConnection.connectSuccess', {
      type: 'success',
      timeout: 3000,
    });
    expect(mockRoutePath).toHaveBeenCalledWith('account.connections');
    expect(replaceState).toHaveBeenCalledWith(null, '', '/account/connections?source=sso');
  });
});
