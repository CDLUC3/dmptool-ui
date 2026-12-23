import type { KlaroConfig } from "klaro/dist/klaro-no-css";

// Klaro uses this name to find the Matomo script tag, and to store the user's choice in its cookie
export const MATOMO_SERVICE = "matomo-tracking";

export interface CookieConsentText {
  title: string;
  /** HTML */
  description: string;
  decline: string;
  accept: string;
}

/**
 * Klaro settings, based on the prebuilt config in the klaro-ui package (js/klaro-config.js). We don't use that
 * file itself because its text is built in, in English only.
 */
export const getKlaroConfig = (locale: string, text: CookieConsentText): KlaroConfig => ({
  lang: locale,
  htmlTexts: true,
  showNoticeTitle: true,
  cookieExpiresAfterDays: 30,
  acceptAll: true,
  hideLearnMore: true,
  translations: {
    [locale]: {
      consentNotice: { title: text.title, description: text.description },
      decline: text.decline,
      ok: text.accept,
    },
  },
  services: [
    {
      name: MATOMO_SERVICE,
      purposes: ["analytics"],
      default: true,
      // Run the script once, even if consent is turned off and on again
      onlyOnce: true,
      // Matomo's tracking cookies (_pk_id, _pk_ses, ...), deleted when the user declines
      cookies: [/^_pk_/],
    },
  ],
});
