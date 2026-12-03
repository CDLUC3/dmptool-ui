/** @jest-environment node */
import { authRequest } from "@/utils/authRequest";
import { refreshAuthTokens } from "@/utils/authHelper";

jest.mock("@/utils/authHelper", () => ({
  refreshAuthTokens: jest.fn(),
}));

const mockRefresh = jest.mocked(refreshAuthTokens);

describe("authRequest", () => {
  beforeEach(() => {
    mockRefresh.mockReset();
  });

  it("returns successful and non-authentication failures without refreshing", async () => {
    for (const status of [200, 403, 500]) {
      const response = new Response(null, { status });
      const request = jest.fn().mockResolvedValue(response);

      expect(await authRequest(request)).toBe(response);
      expect(request).toHaveBeenCalledTimes(1);
    }
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("refreshes once and retries an unauthorized request", async () => {
    const unauthorized = new Response(null, { status: 401 });
    const success = new Response(null, { status: 200 });
    const request = jest.fn().mockResolvedValueOnce(unauthorized).mockResolvedValueOnce(success);
    mockRefresh.mockResolvedValue({ response: success, message: {} });

    expect(await authRequest(request)).toBe(success);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("returns the original response when refreshing cannot authenticate", async () => {
    const unauthorized = new Response(null, { status: 401 });
    const request = jest.fn().mockResolvedValue(unauthorized);
    mockRefresh.mockResolvedValue({ shouldRedirect: true, redirectTo: "/login" });

    expect(await authRequest(request)).toBe(unauthorized);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("does not refresh again when the retried request is unauthorized", async () => {
    const unauthorized = new Response(null, { status: 401 });
    const request = jest.fn().mockResolvedValue(unauthorized);
    mockRefresh.mockResolvedValue({ response: new Response(null, { status: 200 }), message: {} });

    expect(await authRequest(request)).toBe(unauthorized);
    expect(request).toHaveBeenCalledTimes(2);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("preserves a 401 that the caller identifies as a non-token error", async () => {
    const unauthorized = new Response(null, { status: 401 });
    const request = jest.fn().mockResolvedValue(unauthorized);
    const shouldRefresh = jest.fn().mockResolvedValue(false);

    expect(await authRequest(request, { shouldRefresh })).toBe(unauthorized);
    expect(shouldRefresh).toHaveBeenCalledWith(unauthorized);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("propagates refresh and request failures", async () => {
    const error = new Error("network failure");
    const request = jest.fn().mockResolvedValue(new Response(null, { status: 401 }));
    mockRefresh.mockRejectedValue(error);
    await expect(authRequest(request)).rejects.toBe(error);
    expect(request).toHaveBeenCalledTimes(1);

    await expect(authRequest(jest.fn().mockRejectedValue(error))).rejects.toBe(error);
  });
});
