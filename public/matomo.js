// Matomo analytics. Klaro loads this file only after the user accepts analytics cookies
// (see components/CookieConsent). After that it stays active while they click around and
// MatomoPageViews reports those later pages.
(function () {
  // Only track production, so that local and stage traffic doesn't reach the live stats
  if (window.location.hostname !== "dmptool.org") return;

  const _paq = (window._paq = window._paq || []);
  // Send only the path: query strings can hold password reset tokens, and page titles can hold project names.
  // Later page views come from components/MatomoPageViews.
  _paq.push(["setCustomUrl", window.location.origin + window.location.pathname]);
  _paq.push(["setDocumentTitle", window.location.pathname]);
  _paq.push(["trackPageView"]);
  _paq.push(["enableLinkTracking"]);

  const matomoUrl = "https://matomo.cdlib.org/";
  _paq.push(["setTrackerUrl", matomoUrl + "matomo.php"]);
  _paq.push(["setSiteId", "20"]);

  const script = document.createElement("script");
  script.async = true;
  script.src = matomoUrl + "matomo.js";
  document.head.appendChild(script);
})();
