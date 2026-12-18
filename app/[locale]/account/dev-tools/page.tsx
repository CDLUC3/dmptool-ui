"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useToast } from "@/context/ToastContext";
import { useCsrf } from "@/context/CsrfContext";
import PageHeader from "@/components/PageHeader";
import { Breadcrumb, Breadcrumbs, Button, Form } from "react-aria-components";
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";
import styles from "@/app/[locale]/account/dev-tools/devTools.module.scss";
import ErrorMessages from "@/components/ErrorMessages";
import { ContentContainer, LayoutWithPanel } from "@/components/Container";
import { useQuery } from "@apollo/client/react";
import { MeDocument } from "@/generated/graphql";
import Loading from "@/components/Loading";
import FormInput from "../../../../components/Form/FormInput";
import { SanitizeHTML } from "@/utils";
import { isValidEmail} from "@/utils/validation";
import logECS from "../../../../utils/clientLogger";
import AccountSidebarNav, { AccountSidebarNavPagesEnum } from "@/components/AccountSidebarNav";
import { authRequest } from "@/utils/authRequest";

interface OAuthClient {
  client_id: string;
  client_secret: string;
  client_name: string;
  extraClientMetadata?: {
    contactName?: string;
    contactEmail?: string;
  };
}

interface DeveloperToolsFields {
  clientId?: string;
  clientSecret?: string;
  clientName?: string;
  contactName?: string;
  contactEmail?: string;
}

const EMPTY_FIELDS: DeveloperToolsFields = {
  clientId: "",
  clientSecret: "",
  clientName: "",
  contactName: "",
  contactEmail: "",
};

const DeveloperToolsPage: React.FC = () => {
  const t = useTranslations("DeveloperTools");
  const globalT = useTranslations("Global");
  const toast = useToast();
  const { getCsrfToken } = useCsrf();
  const errorRef = useRef<HTMLDivElement>(null);

  const { data, loading: queryLoading, error: queryError, refetch } = useQuery(MeDocument);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState<DeveloperToolsFields>({
    ...EMPTY_FIELDS,
    // Pre-fill contact name and email from the logged-in user
    contactName: [data?.me?.givenName, data?.me?.surName].filter(Boolean).join(" ") || "",
    contactEmail: data?.me?.email || "",
    clientName: [data?.me?.givenName, data?.me?.surName].filter(Boolean).join(" ") || "",
  });
  const [errors, setErrors] = useState<Record<string, string | null | undefined>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const clearErrors = () => {
    //Remove all field errors
    setErrors({});
  };

  // Clear any errors for the current active field
  const clearActiveFieldError = (name: string) => {
    // Clear error for active field
    setErrors((prevErrors) => ({
      ...prevErrors,
      [name]: "",
    }));
  };

  // Update form data
  const handleUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    clearActiveFieldError(name);
    setFormData({ ...formData, [name]: value });
  };

  // Handle any changes to form field values
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleUpdate(e);
  };

  // Client-side validation of fields
  const validateField = (name: string, value?: string) => {
    let error = "";
    switch (name) {
      case "contactName":
        if (!value || value.length <= 2) {
          error = t("contactNameValidation");
        }
        break;
      case "contactEmail":
        if (!value || !isValidEmail(value)) {
          error = t("contactEmailValidation");
        }
        break;
      case "clientName":
        if (value && value.length <= 2) {
          error = t("clientNameValidation");
        }
        break;
      case "clientId":
        if (!value || value.length <= 8) {
          error = t("clientIdValidation");
        }
        break;
      case "clientSecret":
        if (!value || value.length <= 8) {
          error = t("clientSecretValidation");
        }
        break;
    }

    setErrors((prevErrors) => ({
      ...prevErrors,
      [name]: error,
    }));
    return error;
  };

  // Check whether form is valid before submitting
  const isFormValid = (registering = false): boolean => {
    // Initialize a flag for form validity
    let isValid = true;
    clearErrors();

    const initialRegistrationFields = ["clientName", "contactName", "contactEmail"];

    // Iterate over formData to validate each field
    Object.keys(formData).forEach((key) => {
      const name = key as keyof DeveloperToolsFields;

      // If the user is registering for the first time, only validate the initial registration fields
      if (!registering || initialRegistrationFields.includes(name)) {
        const value = formData[name];

        // Call validateField to update errors for each field
        const error = validateField(name, value);
        if (error) {
          isValid = false;
        }
      }
    });

    return isValid;
  };

  function handleOAuthClientResponse(client: OAuthClient) {
    setFormData((prevData) => ({
      ...prevData,
      clientId: client.client_id || "",
      clientSecret: client.client_secret || "",
      clientName: client.client_name || "",
      contactName: client.extraClientMetadata?.contactName || "",
      contactEmail: client.extraClientMetadata?.contactEmail || "",
    }));
  }

  // Handle the generation of new client secret
  function handleCredentialGeneration() {
    if (data && data.me) {
      // Clear any existing errors
      clearErrors();
      setIsRegenerating(true);

      setFormData((prevData) => ({
        ...prevData,
        clientSecret: crypto.randomUUID(),
      }));

      setIsRegenerating(false);
    }
  }

  // Fetch the OAuth client for the logged-in user
  async function fetchOAuthClient() {
    if (data && data.me) {
      const userId = data.me.id;
      try {
        const response = await authRequest(() => fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-clients/${userId}`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }));

        if (response.ok) {
          // If the client is found, update the form data with the retrieved client information
          const body = await response.json();
          if (body?.success && body.client) {
            handleOAuthClientResponse(body.client);
          }

        } else if (response.status === 404) {
          // No client found for the user, so set the form data to empty fields and pre-fill contact name and email
          setFormData(() => ({
            ...EMPTY_FIELDS,
            contactName: [data.me?.givenName, data.me?.surName].filter(Boolean).join(" ") || "",
            contactEmail: data.me?.email || "",
            clientName: [data.me?.givenName, data.me?.surName].filter(Boolean).join(" ") || "",
          }));

        } else {
          // Otherwise show a generic error message
          toast.add(t("errorFetchingClient"), { type: "error" });
        }
      } catch (error) {
        logECS("error", "fetchOAuthClient", {
          error,
          url: { path: routePath("account.dev-tools") },
        });
        toast.add(t("errorFetchingClient"), { type: "error" });
      }
    }
  }

  // Handle form submission for initial registration
  async function handleRegistration(event: React.FormEvent<HTMLFormElement>) {
    if (data && data.me) {
      event.preventDefault();
      setIsRegistering(true);
      clearErrors();

      const addOAuthClient = async (csrfToken: string | null) => {
        return await fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-clients`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrfToken || "",
          },
          body: JSON.stringify({
            clientName: formData.clientName,
            contactName: formData.contactName,
            contactEmail: formData.contactEmail,
          }),
        });
      };

      try {
        if (isFormValid(true)) {
          const response = await authRequest(async () => {
            let result = await addOAuthClient(await getCsrfToken());
            if (result.status === 403) {
              result = await addOAuthClient(await getCsrfToken());
            }
            return result;
          });

          if (response.ok) {
            const body = await response.json();
            if (body?.success && body.client) {
              handleOAuthClientResponse(body.client);
              toast.add(t("clientRegistered"), { type: "success" });
            } else {
              toast.add(body.error || [t("errorRegistering")], { type: "error" });
            }
          } else {
            toast.add(t("errorRegistering"));
          }

          setIsRegistering(false);
        }
      } catch (error) {
        logECS("error", "handleRegistration", {
          error,
          url: { path: routePath("account.dev-tools") },
        });
        toast.add(t("errorRegistering"));
      }
      setIsRegistering(false);
    }
  }

  // Handle form update submission
  async function handleUpdateForm(event: React.FormEvent<HTMLFormElement>) {
    if (data && data.me) {
      event.preventDefault();
      setIsUpdating(true);
      clearErrors();

      const updateOAuthClient = async (csrfToken: string | null) => {
        return await fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-clients/${formData.clientId}`, {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrfToken || "",
          },
          body: JSON.stringify({
            clientName: formData.clientName,
            contactName: formData.contactName,
            contactEmail: formData.contactEmail,
            clientSecret: formData.clientSecret,
          }),
        });
      };

      try {
        if (isFormValid()) {
          const response = await authRequest(async () => {
            let result = await updateOAuthClient(await getCsrfToken());
            if (result.status === 403) {
              result = await updateOAuthClient(await getCsrfToken());
            }
            return result;
          });

          if (response.ok) {
            const body = await response.json();
            if (body?.success && body.client) {
              handleOAuthClientResponse(body.client);
              toast.add(t("clientUpdated"), { type: "success" });
            } else {
              toast.add(body.error || [t("errorUpdating")], { type: "error" });
            }
          } else {
            toast.add(t("errorUpdating"));
          }

          setIsRegistering(false);
        }
      } catch (error) {
        logECS("error", "handleUpdateForm", {
          error,
          url: { path: routePath("account.dev-tools") },
        });
        toast.add(t("errorUpdating"));
      }

      setIsUpdating(false);
    }
  }

  // Check if the user has admin privileges and set the isAdmin state accordingly
  useEffect(() => {
    if (data && data.me) {
      if (["ADMIN", "SUPERADMIN"].includes(data?.me?.role || "")) {
        setIsAdmin(true);
      }
      setIsLoading(true);
      void fetchOAuthClient();
      setIsLoading(false);
    }
  }, [data]);

  // Handle errors from loading of user data
  useEffect(() => {
    if (queryError) {
      refetch();
    }
  }, [queryError, refetch]);

  // Generate a link to the API documentation
  function getAPIDocsLink(label: string = "API documentation") {
    const url: string = process.env.NEXT_PUBLIC_API_DOCS_URL || "http://localhost:4060/api/v3/documentation";
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }

  // Generate a link to the contact page for API integration inquiries
  function getContactLink() {
    const url: string = routePath("app.contact");
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${t("contactUsLink")}</a>`;
  }

  // Show loading message on first page load when getting user
  const loading = queryLoading || isLoading;
  if (loading) {
    return (
      <Loading
        variant="page"
        message={globalT("messaging.loading")}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        showBackButton={true}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb>
              <Link href={routePath("app.home")}>{globalT("breadcrumbs.home")}</Link>
            </Breadcrumb>
            <Breadcrumb>{t("title")}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-developer-tools"
      />

      <ErrorMessages
        errors={errors}
        ref={errorRef}
      />

      <LayoutWithPanel>
        <ContentContainer>
          <Form
            onSubmit={formData.clientId ? handleUpdateForm : handleRegistration}
            validationBehavior="aria"
          >
            <div className="sectionContainer mt-0">
              <div className="sectionContent">
                <SanitizeHTML
                  html={t("instructions", { link: getAPIDocsLink(t("instructionsLink")) })}
                  options={{ allowedTags: ["a"], allowedAttributes: { a: ["href", "target", "rel"] } }}
                />

                <p>{isAdmin ? t("helpTextAdmin") : t("helpTextResearcher")}</p>

                <SanitizeHTML
                  html={t("instructionsAuthCode", { link: getContactLink() })}
                  options={{ allowedTags: ["a"], allowedAttributes: { a: ["href", "target", "rel"] } }}
                />
              </div>
            </div>

            <div className="sectionContainer mt-0">
              <div className="sectionContent">
                <div className={styles.formGroup}>
                  <FormInput
                    name="clientName"
                    type="text"
                    label={t("clientName")}
                    placeholder={formData.clientName}
                    value={formData.clientName}
                    onChange={handleInputChange}
                    isInvalid={!!errors["clientName"]}
                    errorMessage={errors["clientName"] ?? ""}
                    helpMessage={t("clientNameHelp")}
                  />

                  <FormInput
                    name="contactName"
                    type="text"
                    label={t("contactName")}
                    placeholder={formData.contactName}
                    value={formData.contactName}
                    onChange={handleInputChange}
                    isInvalid={!!errors["contactName"]}
                    errorMessage={errors["contactName"] ?? ""}
                    helpMessage={t("contactNameHelp")}
                  />

                  <FormInput
                    name="contactEmail"
                    type="email"
                    label={t("contactEmail")}
                    placeholder={formData.contactEmail}
                    value={formData.contactEmail}
                    onChange={handleInputChange}
                    isInvalid={!!errors["contactEmail"]}
                    errorMessage={errors["contactEmail"] ?? ""}
                    required={true}
                    helpMessage={t("contactEmailHelp")}
                  />
                </div>

                {!formData.clientId && !formData.clientSecret ? (
                  <div className={styles.formGroup}>
                    <Button
                      type="submit"
                      isDisabled={isRegistering}
                      aria-disabled={isRegistering}
                      className="button button--primary"
                    >
                      {isRegistering ? t("btnRegistering") : t("btnRegister")}
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className={styles.formGroup}>
                      <FormInput
                        name="clientId"
                        type="text"
                        label={t("clientId")}
                        value={formData.clientId}
                        isInvalid={!!errors["clientId"]}
                        helpMessage={t("clientIdHelp")}
                        disabled={true}
                      />

                      <FormInput
                        name="clientSecret"
                        type="password"
                        label={t("clientSecret")}
                        value={formData.clientSecret}
                        isInvalid={!!errors["clientSecret"]}
                        helpMessage={t("clientSecretHelp")}
                        disabled={true}
                      />
                    </div>

                    <div className={styles.securityWarning}>{t("securityWarning")}</div>

                    <div className={styles.formGroup}>
                      <Button
                        className={`button button--secondary ${styles.regenerateButton}`}
                        onPress={() => handleCredentialGeneration()}
                        isDisabled={isUpdating || isRegenerating}
                        aria-disabled={isUpdating || isRegenerating}
                      >
                        {isRegenerating ? t("btnRegenerating") : t("btnRegenerate")}
                      </Button>
                      <Button
                        type="submit"
                        className="button button--primary"
                        isDisabled={isRegenerating || isUpdating}
                        aria-disabled={isRegenerating || isUpdating}
                      >
                        {isUpdating ? t("btnUpdating") : t("btnUpdate")}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </Form>
        </ContentContainer>

        <AccountSidebarNav currentPage={AccountSidebarNavPagesEnum.DEV_TOOLS} />

      </LayoutWithPanel>
    </>
  );
};

export default DeveloperToolsPage;
