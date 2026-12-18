import { NextRequest, NextResponse } from 'next/server';
import { JwtPayload } from 'jsonwebtoken'

import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';
import { verifyJwtToken } from './lib/server/auth';
import logECS from '@/utils/clientLogger';
import { ACCESS_TOKEN_NAME, REFRESH_TOKEN_NAME, refreshAuthTokens } from "@/utils/authHelper";
import { routePath } from "@/utils/routes";
import { UserRole } from "@/generated/graphql";
import { locales, defaultLocale } from './config/i18nConfig';

interface JWTAccessToken extends JwtPayload {
  id: number,
  email: string,
  givenName: string,
  surName: string,
  role: string,
  languageId: string,
  jti: string,
  expiresIn: number,
}

// TODO: These routes will need to be updated.
const excludedPaths = [
  "/",
  "/email",
  "/favicon.ico",
  "/_next",
  "/api",
  "/login",
  "/signup",
  "/styleguide",
  "/contact",
  "/dmps",
  "/funder-requirements",
  "/public-plans",
  "/healthcheck",
  "/about",
  "/membership",
  "/faq",
  "/editorial-board",
  "/logos",
  "/help",
  "/terms",
  "/privacy",
  "/public-orgs",
  "/quick-start-guide",
  "/general-guidance",
];

function pathSegmentsWithoutLocale(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && locales.includes(segments[0])) {
    segments.shift();
  }
  return segments;
}

// Check if the first path segment (after any locale prefix) is an excluded path. Matching whole
// segments prevents e.g. "/email" from also excluding "/admin/email-preferences"
function isExcludedPath(pathname: string): boolean {
  const segments = pathSegmentsWithoutLocale(pathname);
  return excludedPaths.includes(`/${segments[0] ?? ""}`);
}

// /dashboard has no page. Login and SSO send users there so we can pick the page for their role, which is only
// in the http-only access token
function isDashboardPath(pathname: string): boolean {
  return `/${pathSegmentsWithoutLocale(pathname).join("/")}` === routePath("app.dashboard");
}

function dashboardPathForRole(role: string | undefined): string {
  switch (role) {
    case UserRole.Superadmin:
      return routePath("admin.index");
    case UserRole.Admin:
      return routePath("admin.projects");
    default:
      return routePath("projects.index");
  }
}

// Check if the request is for a server action
function isServerAction(request: NextRequest): boolean {
  // Server actions are POST requests with specific content types
  return (
    request.method === 'POST' &&
    (
      request.headers.get('content-type')?.includes('text/plain') ||
      request.headers.get('next-action') !== null ||
      request.headers.get('next-router-state-tree') !== null
    )
  );
}

const handleI18nRouting = createMiddleware(routing);

// Function to get locale from JWT token
async function getLocaleFromJWT(accessToken: string | undefined): Promise<{ locale: string | null; user: JWTAccessToken | null }> {
  try {
    if (!accessToken) return { locale: null, user: null };

    const user = await verifyJwtToken(accessToken) as JWTAccessToken | null;
    if (!user) return { locale: null, user: null };

    const { languageId } = user;
    return {
      locale: languageId && locales.includes(languageId) ? languageId : null,
      user,
    };
  } catch (error) {
    console.error('Error parsing JWT:', error);
    return { locale: null, user: null };
  }
}

async function getLocale(request: NextRequest, jwtResult: { locale: string | null; user: JWTAccessToken | null }) {
  try {
    if (jwtResult.locale) return jwtResult.locale;

    // Explicit choice remembered by next-intl
    const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
    if (cookieLocale && locales.includes(cookieLocale)) return cookieLocale;

    //Fall back to Accept-Language header
    const acceptLanguage = request.headers.get('Accept-Language');
    if (acceptLanguage) {
      const preferred = acceptLanguage.split(',').map(l => l.split(';')[0].trim().toLowerCase());
      for (const tag of preferred) {
        const match =
          locales.find(l => l.toLowerCase() === tag) ??                  // exact: pt-br
          locales.find(l => l.split('-')[0].toLowerCase() === tag.split('-')[0]); // language: pt
        if (match) return match;
      }
    }
    //Otherwise, use Default locale
    return defaultLocale;
  } catch (error) {
    console.log('Error detecting locale:', error);
    return defaultLocale;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  /* TODO: might want to add a 'redirect' query param to url to redirect user after
   login to the original page they were trying to get to.*/

  // Exclude paths from authentication checks
  const isExcluded = isExcludedPath(pathname);

  // Also exclude server actions from authentication middleware
  const isServerActionRequest = isServerAction(request);

  // Build cookie header string from NextRequest cookies
  const cookieHeader = request.cookies
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");

  const accessToken = request.cookies.get(ACCESS_TOKEN_NAME);
  const refreshToken = request.cookies.get(REFRESH_TOKEN_NAME);

  const jwtResult = await getLocaleFromJWT(accessToken?.value);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-is-authenticated", jwtResult.user ? "true" : "false");

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // Locale already in the URL (e.g. /pt-BR/projects), if any
  const firstSegment = pathname.split("/")[1];
  const urlLocale = locales.includes(firstSegment) ? firstSegment : null;

  // Prefer the URL's locale; otherwise fall back to JWT → cookie → browser → default
  const locale = urlLocale ?? (await getLocale(request, jwtResult));

  // Redirect to login if no tokens are found
  if (!isExcluded && !isServerActionRequest) {
    if (!accessToken && !refreshToken) {
      return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
    }

    //Refresh tokens if necessary
    if (!accessToken && refreshToken) {
      try {
        const refreshResult = await refreshAuthTokens(cookieHeader);

        if (refreshResult?.response) {
          const backendResponse = refreshResult.response;
          // We need to redirect to the same URL to ensure cookies are set properly in browser
          const newResponse = NextResponse.redirect(request.url);

          // Copy Set-Cookie headers from backend response to NextResponse
          backendResponse.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") {
              newResponse.headers.append("set-cookie", value);
            }
          });

          return newResponse;
        }

        // If refresh helper tells us to redirect, do it now
        if (refreshResult?.shouldRedirect) {
          const redirectResponse = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
          // Clear the expired refresh token so subsequent requests don't keep trying to refresh
          redirectResponse.cookies.set(REFRESH_TOKEN_NAME, "", { maxAge: 0 });
          return redirectResponse;
        }
      } catch (error) {
        logECS("error", "refreshing", {
          error,
          url: { path: "middleware" },
        });
        const redirectResponse = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
        // Clear the expired refresh token so subsequent requests don't keep trying to refresh
        redirectResponse.cookies.set(REFRESH_TOKEN_NAME, "", { maxAge: 0 });
        return redirectResponse;
      }
    }
  }

  if (isDashboardPath(pathname)) {
    return NextResponse.redirect(new URL(`/${locale}${dashboardPathForRole(jwtResult.user?.role)}`, request.url));
  }

  if (!urlLocale) {
    const newUrl = new URL(`/${locale}${pathname === "/" ? "" : pathname}`, request.url);
    if (request.nextUrl.search) {
      newUrl.search = request.nextUrl.search;
    }
    return NextResponse.redirect(newUrl);
  }

  const i18nResponse = handleI18nRouting(request);
  if (i18nResponse) {
    i18nResponse.headers.set("x-is-authenticated", jwtResult.user ? "true" : "false");
    return i18nResponse;
  }

  // Add url info to custom header. Need this for just the /dmps landing page
  if (request.nextUrl.pathname.startsWith("/en-US/dmps")) {
    response.headers.set("x-url", request.nextUrl.href);
  }

  return handleI18nRouting(request);
}

export const config = {
  // Don't run middleware for api endpoints, static files, health checks, or anything in our public folder or _next files
  matcher: [
    "/((?!api|_next|static|healthcheck|public|.*\\.(?:ico|png|jpg|jpeg|gif|svg|css|js|json|woff2?|ttf|map|txt|xml)$).*)",
  ],
};

