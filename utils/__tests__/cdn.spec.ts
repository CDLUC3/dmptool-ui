import logECS from "@/utils/clientLogger";
import { cdnAssetUrl } from "../cdn";

jest.mock("@/utils/clientLogger", () => jest.fn());

describe("cdnAssetUrl", () => {
  const originalEndpoint = process.env.CDN_ENDPOINT;

  afterAll(() => {
    process.env.CDN_ENDPOINT = originalEndpoint;
  });

  it.each([
    "cdn.example.com",
    "https://cdn.example.com",
    "https://cdn.example.com/",
    " cdn.example.com ",
  ])("should build a URL in the CDN assets folder when CDN_ENDPOINT is %p", (endpoint) => {
    process.env.CDN_ENDPOINT = endpoint;

    expect(cdnAssetUrl("logos/portrait/DMP_Tool.png")).toBe("https://cdn.example.com/assets/logos/portrait/DMP_Tool.png");
  });

  it("should keep an http URL for local CDNs", () => {
    process.env.CDN_ENDPOINT = "http://localhost:4566";

    expect(cdnAssetUrl("wham.jpg")).toBe("http://localhost:4566/assets/wham.jpg");
  });

  it("should return a relative path and log a warning instead of throwing when CDN_ENDPOINT is missing", () => {
    delete process.env.CDN_ENDPOINT;

    expect(cdnAssetUrl("wham.jpg")).toBe("/assets/wham.jpg");
    expect(logECS).toHaveBeenCalledWith("warn", expect.stringContaining("CDN_ENDPOINT"), { cdnEndpoint: "" });
  });
});
