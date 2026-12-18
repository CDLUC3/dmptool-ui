import { refreshAuthTokens } from "@/utils/authHelper";
import { waitFor } from "@testing-library/react";

describe("refreshAuthTokens concurrency", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("shares an in-flight browser refresh and allows a later refresh", async () => {
    let finishRefresh: (response: object) => void = () => {};
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: true, headers: { get: () => "csrf-token" } })
      .mockImplementationOnce(() => new Promise((resolve) => { finishRefresh = resolve; }))
      .mockResolvedValueOnce({ ok: true, headers: { get: () => "next-csrf-token" } })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    global.fetch = fetchMock;

    const first = refreshAuthTokens();
    const second = refreshAuthTokens();
    expect(first).toBe(second);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    finishRefresh({ ok: true, json: async () => ({ success: true }) });
    await expect(first).resolves.toEqual(await second);

    await refreshAuthTokens();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
