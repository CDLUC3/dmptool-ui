import { NextRequest, NextResponse } from 'next/server';
import { proxy } from '../proxy';
import { verifyJwtToken } from '@/lib/server/auth';
import { getAuthTokenServer } from '@/utils/getAuthTokenServer';
import { ACCESS_TOKEN_NAME, REFRESH_TOKEN_NAME } from "@/utils/authHelper";

const mockHandleI18nRouting = jest.fn();

// Mock next-intl/middleware BEFORE importing middleware
jest.mock('next-intl/middleware', () => ({
  __esModule: true,
  default: jest.fn(() => (req: unknown) => mockHandleI18nRouting(req)),
}));

// Mock the routing configuration
jest.mock('@/i18n/routing', () => ({
  routing: {
    locales: ['en-US', 'pt-BR'],
    defaultLocale: 'en-US',
  },
}));

// Mock the config
jest.mock('@/config/i18nConfig', () => ({
  locales: ['en-US', 'pt-BR'],
  defaultLocale: 'en-US',
}));


jest.mock('next/server', () => ({
  NextResponse: {
    next: jest.fn(),
    redirect: jest.fn(),
  },
}));

jest.mock('@/utils/clientLogger', () => ({
  __esModule: true,
  default: jest.fn()
}))

jest.mock('@/lib/server/auth', () => ({
  verifyJwtToken: jest.fn(),
}));

jest.mock('@/utils/getAuthTokenServer', () => ({
  getAuthTokenServer: jest.fn(),
}));

jest.mock('@/utils/authHelper', () => ({
  refreshAuthTokens: jest.fn(),
}));

(verifyJwtToken as jest.Mock).mockResolvedValue({ languageId: 'en-US' });
(getAuthTokenServer as jest.Mock).mockResolvedValue('mock-token');

describe('proxy', () => {
  let request: NextRequest;
  let response: NextResponse;

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    // Mock request and response objects
    response = {
      headers: {
        set: jest.fn(),
      },
    } as unknown as NextResponse;

    request = {
      cookies: {
        get: jest.fn().mockImplementation((key: string) => {
          if (key === ACCESS_TOKEN_NAME) return { name: ACCESS_TOKEN_NAME, value: 'accessToken' };
          if (key === REFRESH_TOKEN_NAME) return { name: REFRESH_TOKEN_NAME, value: 'refreshTokenValue' };
          return undefined;
        }),
        getAll: jest.fn().mockReturnValue([
          { name: ACCESS_TOKEN_NAME, value: 'accessToken' },
          { name: REFRESH_TOKEN_NAME, value: 'refreshTokenValue' }
        ]),
      },
      headers: new Headers({
        'Accept-Language': 'en-US',
      }),
      nextUrl: {
        pathname: '',
        href: 'http://localhost/test',
      },
      url: 'http://localhost/test',
    } as unknown as NextRequest;

    (NextResponse.next as jest.Mock).mockReturnValue(response);
    mockHandleI18nRouting.mockReturnValue(response);
  });

  it('should handle locale resolution correctly', async () => {
    request.nextUrl.pathname = '/';
    (getAuthTokenServer as jest.Mock).mockResolvedValue('mock-token');
    (verifyJwtToken as jest.Mock).mockResolvedValue({ languageId: 'pt-BR' });

    await proxy(request);

    const expectedUrl = new URL("http://localhost/pt-BR");
    expect(NextResponse.redirect).toHaveBeenCalledWith(expectedUrl);
  });

  it('should redirect to add locale prefix (not /login) when accessing /dmps without tokens', async () => {
    request.nextUrl.pathname = '/dmps/';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    await proxy(request);

    // /dmps is a public path — no login redirect, just locale-prefixing
    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/en-US/dmps/', request.url));
    expect(NextResponse.redirect).not.toHaveBeenCalledWith(new URL('/en-US/login', request.url));
  });

  it('should still redirect to /login for a protected path when both tokens are missing', async () => {
    request.nextUrl.pathname = '/some-protected-path/';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    const result = await proxy(request);

    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/en-US/login', request.url));
    expect(result).toBe(NextResponse.redirect(new URL('/login', request.url)));
  });

  it('should redirect to /login for a protected path that contains an excluded path as a substring', async () => {
    request.nextUrl.pathname = '/en-US/admin/email-preferences';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    await proxy(request);

    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/en-US/login', request.url));
  });

  it('should not redirect to /login for an excluded path with a locale prefix', async () => {
    request.nextUrl.pathname = '/en-US/email/email-confirmed';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    await proxy(request);

    expect(NextResponse.redirect).not.toHaveBeenCalled();
    expect(mockHandleI18nRouting).toHaveBeenCalledWith(request);
  });

  it('should not redirect to /login for the public Funder Requirements page', async () => {
    request.nextUrl.pathname = '/en-US/funder-requirements';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    await proxy(request);

    expect(NextResponse.redirect).not.toHaveBeenCalled();
    expect(mockHandleI18nRouting).toHaveBeenCalledWith(request);
  });

  it('should not redirect to /login for the public Plans page', async () => {
    request.nextUrl.pathname = '/en-US/public-plans';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // No tokens

    await proxy(request);

    expect(NextResponse.redirect).not.toHaveBeenCalled();
    expect(mockHandleI18nRouting).toHaveBeenCalledWith(request);
  });

  it('should hand off to next-intl when the URL has a locale and a token is present', async () => {
    request.nextUrl.pathname = '/en-US/protected';
    request.cookies.get = jest.fn().mockImplementation((key) => {
      if (key === ACCESS_TOKEN_NAME) return 'accessToken'; // Simulate accessToken is present
      return undefined;
    });

    const result = await proxy(request);

    expect(NextResponse.redirect).not.toHaveBeenCalled();
    expect(mockHandleI18nRouting).toHaveBeenCalledWith(request);
    expect(result).toBe(response);
  });

  it('should fall back to using default locale when verifyJwtToken fails', async () => {
    request.nextUrl.pathname = '/';
    (getAuthTokenServer as jest.Mock).mockResolvedValue('mock-token');
    (verifyJwtToken as jest.Mock).mockRejectedValue(new Error('Token verification failed'));
    // Mock console.error to avoid cluttering test output
    jest.spyOn(console, 'error').mockImplementation(() => { });

    await proxy(request);

    const expectedUrl = new URL("http://localhost/en-US");
    expect(NextResponse.redirect).toHaveBeenCalledWith(expectedUrl);
  });

  it('should keep the URL locale when redirecting to login', async () => {
    request.nextUrl.pathname = '/pt-BR/projects/5';
    request.cookies.get = jest.fn().mockReturnValue(undefined); // logged out, no NEXT_LOCALE

    await proxy(request);

    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/pt-BR/login', request.url));
  });

  it('should use the NEXT_LOCALE cookie when there is no JWT', async () => {
    request.nextUrl.pathname = '/dmps/abc';
    request.cookies.get = jest.fn((key: string) =>
      key === 'NEXT_LOCALE' ? { name: 'NEXT_LOCALE', value: 'pt-BR' } : undefined
    );

    await proxy(request);

    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/pt-BR/dmps/abc', request.url));
  });

  it('should match Accept-Language by language when there is no exact match', async () => {
    request.nextUrl.pathname = '/dmps/abc';
    request.cookies.get = jest.fn().mockReturnValue(undefined);
    request.headers.set('Accept-Language', 'pt,en;q=0.8');

    await proxy(request);

    expect(NextResponse.redirect).toHaveBeenCalledWith(new URL('/pt-BR/dmps/abc', request.url));
  });
});
