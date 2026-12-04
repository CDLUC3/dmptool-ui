/**
 * Builds the URL of a file in the CDN's assets folder, e.g. cdnAssetUrl("logos/portrait/DMP_Tool.png").
 * CDN_ENDPOINT is not exposed to the browser, so only call this from server components.
 */
export const cdnAssetUrl = (path: string): string =>
  `https://${process.env.CDN_ENDPOINT}/assets/${path.replace(/^\/+/, "")}`;
