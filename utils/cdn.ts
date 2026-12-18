import logECS from "@/utils/clientLogger";

/**
 * Builds the URL of a file in the CDN's assets folder, e.g. cdnAssetUrl("logos/portrait/DMP_Tool.png").
 * CDN_ENDPOINT can be a domain (as set by the CloudFormation template) or a full URL. It is not exposed to the
 * browser, so only call this on the server. A missing or invalid CDN_ENDPOINT gives a broken asset link rather
 * than an error, because the layouts call this and an error there takes down every page.
 */
export const cdnAssetUrl = (path: string): string => {
  const endpoint = process.env.CDN_ENDPOINT?.trim() ?? "";
  const base = /^https?:\/\//i.test(endpoint) ? endpoint : `https://${endpoint}`;

  try {
    return new URL(`/assets/${path}`, base).href;
  } catch {
    logECS("warn", "cdnAssetUrl: CDN_ENDPOINT is missing or invalid", { cdnEndpoint: endpoint });
    return `/assets/${path}`;
  }
};
