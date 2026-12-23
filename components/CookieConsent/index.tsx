'use client'

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { logECS } from "@/utils/index";
import { getKlaroConfig, MATOMO_SERVICE } from "./klaroConfig";
import "./cookieConsent.scss";

const PRIVACY_STATEMENT_URL = "https://cdlib.org/about/policies-and-guidelines/privacy-statement/";
const COOKIE_NOTICE_URL = "https://cdlib.org/about/policies-and-guidelines/privacy-policy/#cookie-notice";

const externalLink = (href: string) => (chunks: string) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer">${chunks}</a>`;

/**
 * Adds the Matomo script tag, switched off. When the user consents, Klaro swaps it for a working copy.
 *
 * Don't move this tag into JSX. Klaro deletes the original tag, and React crashes if it later tries to
 * remove an element that is already gone (this happened when switching language).
 */
const addMatomoScript = () => {
  if (document.querySelector(`script[data-name="${MATOMO_SERVICE}"]`)) return;

  const script = document.createElement("script");
  script.type = "text/plain";
  script.dataset.type = "application/javascript";
  script.dataset.name = MATOMO_SERVICE;
  script.dataset.src = "/matomo.js";
  document.head.appendChild(script);
};

/**
 * Shows the cookie consent banner, using Klaro.
 *
 * The klaro-ui package has a ready-made script for this (klaro-ui/dist/js/klaro-config.js), but CDL's text is built
 * into it in English only. We set up Klaro ourselves so that the text comes from our translations (the CookieConsent
 * section of messages/<locale>/global.json) and changes when the user switches language. We still use klaro-ui's
 * stylesheet, which is imported in app/[locale]/layout.tsx.
 */
const CookieConsent: React.FC = () => {
  const t = useTranslations("CookieConsent");
  const locale = useLocale();

  const title = t("title");
  const intro = t("intro");
  const details = t.markup("details", {
    privacy: externalLink(PRIVACY_STATEMENT_URL),
    cookies: externalLink(COOKIE_NOTICE_URL),
  });
  const decline = t("decline");
  const accept = t("accept");

  useEffect(() => {
    let isCurrent = true;

    // Klaro needs the browser, so it can't be imported on the server
    import("klaro/dist/klaro-no-css").then((klaro) => {
      if (!isCurrent) return;
      addMatomoScript();
      // Calling setup again after a language change updates the open banner, and keeps a choice already made
      klaro.setup(getKlaroConfig(locale, {
        title,
        description: `<p>${intro}</p><p>${details}</p>`,
        decline,
        accept,
      }));
    }).catch((error) => {
      // For example, an ad blocker. Without Klaro there is no consent, so nothing is tracked
      logECS("warn", "CookieConsent: Klaro could not be loaded", { error });
    });

    return () => {
      isCurrent = false;
    };
  }, [locale, title, intro, details, decline, accept]);

  return null;
};

export default CookieConsent;
