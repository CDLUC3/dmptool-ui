// Klaro doesn't ship types. This only covers what components/CookieConsent uses.
declare module "klaro/dist/klaro-no-css" {
  export interface KlaroService {
    name: string;
    purposes: string[];
    default?: boolean;
    onlyOnce?: boolean;
    cookies?: (string | RegExp)[];
  }

  export interface KlaroTranslation {
    consentNotice: { title: string; description: string };
    decline: string;
    ok: string;
  }

  export interface KlaroConfig {
    lang: string;
    htmlTexts: boolean;
    showNoticeTitle: boolean;
    cookieExpiresAfterDays: number;
    acceptAll: boolean;
    hideLearnMore: boolean;
    translations: Record<string, KlaroTranslation>;
    services: KlaroService[];
  }

  export function setup(config: KlaroConfig): void;
}
