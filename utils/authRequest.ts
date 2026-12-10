import { refreshAuthTokens } from "@/utils/authHelper";
import { navigateTo } from "@/utils/navigation";

type AuthRequestOptions = {
  shouldRefresh?: (response: Response) => Promise<boolean>;
};

/**
 * Retry a request once after refreshing the browser's authentication cookies.
 * The callback must create a fresh request, including a new CSRF token if needed.
 */
export async function authRequest(
  request: () => Promise<Response>,
  { shouldRefresh }: AuthRequestOptions = {},
): Promise<Response> {
  const response = await request();
  if (response.status !== 401 || (shouldRefresh && !(await shouldRefresh(response)))) {
    return response;
  }

  const result = await refreshAuthTokens();
  if (result?.shouldRedirect) {
    // The refresh token is gone too; the session can't be recovered, so send the user to log in
    navigateTo(result.redirectTo);
    return response;
  }
  if (!result.response?.ok) {
    return response;
  }

  return request();
}
