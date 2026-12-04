import { cdnAssetUrl } from "../cdn";

describe("cdnAssetUrl", () => {
  const originalEndpoint = process.env.CDN_ENDPOINT;

  beforeEach(() => {
    process.env.CDN_ENDPOINT = "cdn.example.com";
  });

  afterAll(() => {
    process.env.CDN_ENDPOINT = originalEndpoint;
  });

  it("should build a URL in the CDN assets folder", () => {
    expect(cdnAssetUrl("logos/portrait/DMP_Tool.png")).toBe("https://cdn.example.com/assets/logos/portrait/DMP_Tool.png");
  });

  it("should ignore a leading slash in the path", () => {
    expect(cdnAssetUrl("/HeatherBarnes.jpg")).toBe("https://cdn.example.com/assets/HeatherBarnes.jpg");
  });
});
