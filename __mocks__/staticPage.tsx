import React from "react";
import { render } from "@testing-library/react";
import { AbstractIntlMessages, createTranslator, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import globalMessages from "@/messages/en-US/global.json";

/**
 * Makes the mocked getTranslations from next-intl/server return real translators for the given en-US
 * messages, so static page tests fail if a key is missing. The spec must call jest.mock("next-intl/server").
 */
export const mockServerTranslations = (pageMessages: AbstractIntlMessages): AbstractIntlMessages => {
  const messages: AbstractIntlMessages = { ...globalMessages, ...pageMessages };

  (getTranslations as jest.Mock).mockImplementation(async (arg?: string | { namespace?: string }) => {
    const namespace = typeof arg === "string" ? arg : arg?.namespace;
    return createTranslator({ locale: "en-US", messages, namespace });
  });

  return messages;
};

/** Renders an async server page with the client-side intl provider its client components need */
export const renderServerPage = async (
  Page: () => Promise<React.ReactElement>,
  messages: AbstractIntlMessages,
) => {
  const page = await Page();
  return render(
    <NextIntlClientProvider locale="en-US" timeZone="UTC" messages={messages}>
      {page}
    </NextIntlClientProvider>
  );
};
