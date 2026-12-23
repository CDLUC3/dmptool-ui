'use client'

import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/routing";

declare global {
  interface Window {
    // Matomo's command queue. Only exists once public/matomo.js has run, i.e. in production after consent
    _paq?: unknown[][];
  }
}

/**
 * Sends a Matomo page view for each in-app navigation. The first page view comes from public/matomo.js,
 * because in-app navigation doesn't reload the page and so doesn't run that script again. Every page after first
 * page is counted by MatomoPageViews, which runs on the client after each navigation. It sets the referrer to the 
 * previous page, and the URL to the current page.
 */
const MatomoPageViews: React.FC = () => {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const previousUrl = useRef("");

  useEffect(() => {
    // Leave out the query string, which can hold secrets such as password reset tokens
    const { origin, pathname: fullPath } = window.location;
    const url = origin + fullPath;

    if (previousPathname.current !== pathname && window._paq) {
      window._paq.push(["setReferrerUrl", previousUrl.current]);
      window._paq.push(["setCustomUrl", url]);
      // document.title can hold project names, and often still belongs to the previous page here
      window._paq.push(["setDocumentTitle", fullPath]);
      window._paq.push(["trackPageView"]);
    }

    previousPathname.current = pathname;
    previousUrl.current = url;
  }, [pathname]);

  return null;
};

export default MatomoPageViews;
