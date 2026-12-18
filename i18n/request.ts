import { getRequestConfig } from 'next-intl/server';
import { mergeMessages } from '@/utils/mergeMessages';
import { formats, timeZone } from './formats';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure that a valid locale is used
  /* eslint-disable @typescript-eslint/no-explicit-any*/
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  // Define fallback locale
  const fallbackLocale = 'en-US';

  // Define allowed locales
  type AllowedLocale = 'en-US' | 'pt-BR';

  // Load messages for a specific locale
  const loadMessages = async (localeToLoad: AllowedLocale) => {
    const mainMessages = (await import(`@/messages/${localeToLoad}/global.json`)).default;
    const authPageMessages = (await import(`@/messages/${localeToLoad}/authPage.json`)).default;
    const templateMessages = (await import(`@/messages/${localeToLoad}/templateBuilder.json`)).default;
    const planBuilderProjectOverviewMessages = (await import(`@/messages/${localeToLoad}/planBuilderProjectOverview.json`)).default;
    const planBuilderPlanOverviewMessages = (await import(`@/messages/${localeToLoad}/planBuilderPlanOverview.json`)).default;
    const errorMessages = (await import(`@/messages/${localeToLoad}/errors.json`)).default;
    const messaging = (await import(`@/messages/${localeToLoad}/messaging.json`)).default;
    const relatedWorksMsgs = (await import(`@/messages/${localeToLoad}/relatedWorks.json`)).default;
    const planAuthoringMsgs = (await import(`@/messages/${localeToLoad}/planAuthoring.json`)).default;
    const landingPageMsgs = (await import(`@/messages/${localeToLoad}/landingPage.json`)).default;
    const aboutMsgs = (await import(`@/messages/${localeToLoad}/staticPages/about.json`)).default;
    const membershipMsgs = (await import(`@/messages/${localeToLoad}/staticPages/membership.json`)).default;
    const faqMsgs = (await import(`@/messages/${localeToLoad}/staticPages/faq.json`)).default;
    const editorialBoardMsgs = (await import(`@/messages/${localeToLoad}/staticPages/editorialBoard.json`)).default;
    const logosMsgs = (await import(`@/messages/${localeToLoad}/staticPages/logos.json`)).default;
    const helpMsgs = (await import(`@/messages/${localeToLoad}/staticPages/help.json`)).default;
    const termsMsgs = (await import(`@/messages/${localeToLoad}/staticPages/terms.json`)).default;
    const privacyMsgs = (await import(`@/messages/${localeToLoad}/staticPages/privacy.json`)).default;
    const publicOrgsMsgs = (await import(`@/messages/${localeToLoad}/staticPages/publicOrgs.json`)).default;
    const quickStartGuideMsgs = (await import(`@/messages/${localeToLoad}/staticPages/quickStartGuide.json`)).default;
    const generalGuidanceMsgs = (await import(`@/messages/${localeToLoad}/staticPages/generalGuidance.json`)).default;
    const homeMsgs = (await import(`@/messages/${localeToLoad}/staticPages/home.json`)).default;

    // Merge all message objects
    return {
      ...mainMessages,
      ...authPageMessages,
      ...templateMessages,
      ...messaging,
      ...planBuilderProjectOverviewMessages,
      ...planBuilderPlanOverviewMessages,
      ...relatedWorksMsgs,
      ...planAuthoringMsgs,
      ...landingPageMsgs,
      ...aboutMsgs,
      ...membershipMsgs,
      ...faqMsgs,
      ...editorialBoardMsgs,
      ...logosMsgs,
      ...helpMsgs,
      ...termsMsgs,
      ...privacyMsgs,
      ...publicOrgsMsgs,
      ...quickStartGuideMsgs,
      ...generalGuidanceMsgs,
      ...homeMsgs,
      errors: errorMessages,
    };
  };

  // First load the fallback (English) messages
  const fallbackMessages = await loadMessages(fallbackLocale);

  // Deep merging the messages with the fallback English messages, allows us to fallback to English translations when there
  // are missing translations in the locale messages
  let messages = fallbackMessages;
  if (locale !== fallbackLocale && ['en-US', 'pt-BR'].includes(locale)) {
    const localeMessages = await loadMessages(locale as AllowedLocale);  // Cast locale as AllowedLocale
    // Merge fallback messages with locale messages, prioritizing the locale messages
    messages = mergeMessages(fallbackMessages, localeMessages);
  }

  return {
    locale,
    messages,
    timeZone,
    formats
  };
});
