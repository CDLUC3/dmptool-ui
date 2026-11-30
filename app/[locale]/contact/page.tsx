'use client'

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useTranslations } from 'next-intl';
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Form,
  Link,
} from 'react-aria-components';

// GraphQL
import {
  MeDocument,
  SubmitContactFormDocument,
} from "@/generated/graphql";


// Components
// Layout
import {
  ContentContainer,
  LayoutWithPanel,
  SidebarPanel
} from '@/components/Container';
import PageHeader from '@/components/PageHeader';
import ErrorMessages from '@/components/ErrorMessages';
import { FormInput, FormTextArea } from '@/components/Form';
import Loading from '@/components/Loading';

// Utils and other
import { useAuthContext } from "@/context/AuthContext";
import {
  logECS,
  routePath,
  scrollToTop
} from "@/utils/index";
import styles from './contact.module.scss';
import * as querystring from "node:querystring";

interface ContactFormInterface {
  email: string;
  name: string;
  subject: string;
  message: string;
}

const ContactUsPage: React.FC = () => {
  //Hooks
  const errorRef = useRef<HTMLDivElement | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);
  const {
    isAuthenticated,
  } = useAuthContext();

  // Localization
  const t = useTranslations('Contact');
  const Global = useTranslations('Global');

  // State
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  // Contact form data state
  const [contactFormData, setContactFormData] = useState<ContactFormInterface>({
    email: "",
    name: "",
    subject: "",
    message: ""
  });

  // Field errors
  const [fieldErrors, setFieldErrors] = useState<ContactFormInterface>({
    email: "",
    name: "",
    subject: "",
    message: ""
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // GraphQL queries and mutations
  const { data: meData, loading: meDataLoading } = useQuery(MeDocument, {
    skip: !isAuthenticated
  });

  const [submitContactFormMutation] = useMutation(SubmitContactFormDocument);

  // Clear all error messages
  const clearAllErrorMessages = () => {
    setErrorMessages([]);
    setFieldErrors({
      email: "",
      name: "",
      subject: "",
      message: ""
    });
  };

  const clearAllFields = () => {
    clearAllErrorMessages();
    setContactFormData({
      ...contactFormData,
      subject: "",
      message: ""
    });
  }

  // Handle any changes to Contact form field values
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    clearAllErrorMessages();
    setIsSubmitting(false);
    setContactFormData({ ...contactFormData, [name]: value });
  };

  const handleTextAreaChange = (value: string) => {
    clearAllErrorMessages();
    setIsSubmitting(false);
    setContactFormData({ ...contactFormData, ['message']: value });
  }

  // Client-side validation of required form fields
  const validateField = (name: string, value: string | string[] | undefined) => {
    let error = '';
    switch (name) {
      case "subject":
        if (!value || value.length <= 2) {
          error = t("messages.errors.invalidSubject");
        }
        break;
      case "message":
        if (!value || value.length <= 2) {
          error = t("messages.errors.invalidMessage");
        }
        break;

    }

    setFieldErrors(prevErrors => ({
      ...prevErrors,
      [name]: error
    }));
    return error;
  }

  // Identifies field-level errors and returns a boolean indicating if the form is valid or not
  const isFormValid = (): boolean => {
    // Initialize a flag for form validity
    let isValid = true;

    // Iterate over formData to validate each field
    Object.keys(contactFormData).forEach((key) => {
      const name = key as keyof ContactFormInterface;
      const value = contactFormData[name];

      // Call validateField to update errors for each field
      const error = validateField(name, value);
      if (error) {
        isValid = false;
      }
    });
    return isValid;
  };

  // Submit contact form info
  const sendMessage = async () => {
    try {
      const response = await submitContactFormMutation({
        variables: {
          input: {
            name: contactFormData.name,
            email: contactFormData.email,
            subject: contactFormData.subject,
            message: contactFormData.message,
          },
        },
      });

      if (response.data) {
        const success = response.data.submitContactForm;

        if (!success) {
          setErrorMessages([t("messages.errors.formSubmittalFailed")]);
          logECS("error", "ContactUsPage.sendMessage", {
            errors: "Form submission failed",
            url: { path: routePath("app.contact") },
          });
          return;
        }
        setIsSubmitted(true);
        scrollToTop(topRef);
      }
    } catch (error) {
      logECS("error", "ContactUsPage.sendMessage", {
        errors: error,
        url: { path: routePath("app.contact") },
      });
      setErrorMessages([t("messages.errors.formSubmittalFailed")]);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handles the form submission for sending message
  const handleContactFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    // Clear form fields and previous error messages
    clearAllFields();

    if (isFormValid()) {
      await sendMessage();
    } else {
      setErrorMessages([t('messages.errors.formSubmittalFailed')])
    }
  };

  // set contact form data with user name and email if user is authenticated
  useEffect(() => {
    if (meData?.me) {
      setContactFormData((prev) => ({
        ...prev,
        name: `${meData.me?.givenName ?? ''} ${meData.me?.surName ?? ''}`.trim(),
        email: meData.me?.email || ''
      }));
    }
  }, [meData]);

  // Show Loading until we know if user is authenticated, and if they are,
  // until we've loaded their profile data
  if (isAuthenticated === null || (isAuthenticated && meDataLoading)) {
    return <Loading message={Global('buttons.loading')} />;
  }


  return (
    <div ref={topRef} className="pageContainer">
      <PageHeader
        title={t('title')}
        description={""}
        showBackButton={true}
        breadcrumbs={
          < Breadcrumbs >
            <Breadcrumb><Link href={routePath('app.home')}>{Global('breadcrumbs.home')}</Link></Breadcrumb>
            <Breadcrumb>{t('title')}</Breadcrumb>
          </Breadcrumbs >
        }
      />
      < LayoutWithPanel>
        <ContentContainer>

          <ErrorMessages errors={errorMessages} ref={errorRef} />
          <p>
            {t.rich('contactDescription', {
              link: (chunks) => (
                <Link href="https://uc3.cdlib.org/" target="_blank" rel="noopener noreferrer">
                  {chunks}
                  <span className="hidden-accessibly">({Global('opensInNewTab')})</span>
                </Link>
              )
            })}
            {isAuthenticated && (
              <span> {t('contactDescriptionLoggedIn')}</span>
            )}
          </p>

          {!isAuthenticated && (
            <p>
              {t('contactDescriptionLoggedOut')}
            </p>
          )}
          {isAuthenticated && (
            isSubmitted ? (
              <div className="sectionContainer mt-0">
                <div className="sectionContent">
                  <p role="status" className={styles.successText}>
                    {t('messages.success.ticketCreated')}
                  </p>
                </div>
              </div>
            ) : (
              <Form onSubmit={handleContactFormSubmit}>
                <div className="sectionContainer mt-0">
                  <div className="sectionContent">
                    <FormInput
                      name="name"
                      id="name"
                      type="text"
                      label={t("form.labels.name")}
                      value={contactFormData.name || ''}
                      disabled={true}
                    />

                    <FormInput
                      name="email"
                      id="email"
                      type="text"
                      label={t("form.labels.email")}
                      value={contactFormData.email || ''}
                      disabled={true}
                    />

                    <FormInput
                      name="subject"
                      id="subject"
                      type="text"
                      label={t("form.labels.subject")}
                      value={contactFormData.subject || ''}
                      isRequiredVisualOnly={true}
                      onChange={handleInputChange}
                      isInvalid={fieldErrors.subject.length > 0}
                      errorMessage={
                        fieldErrors.subject.length > 0
                          ? fieldErrors.subject
                          : t("messages.errors.invalidSubject")
                      }
                    />

                    <FormTextArea
                      name="message"
                      label={t("form.labels.message")}
                      richText={false}
                      value={contactFormData.message || ''}
                      onChange={handleTextAreaChange}
                      isRequiredVisualOnly={true}
                      isInvalid={fieldErrors.message.length > 0}
                      errorMessage={
                        fieldErrors.message.length > 0
                          ? fieldErrors.message
                          : t("messages.errors.invalidMessage")
                      }
                    />

                    <Button
                      type="submit"
                      className="button button--primary"
                      isDisabled={isSubmitting}
                    >
                      {isSubmitting ? Global("buttons.submitting") : Global("buttons.submit")}
                    </Button>
                  </div>
                </div>
              </Form>
            )
          )}
        </ContentContainer>

        <SidebarPanel>
          <div>
            <address>
              <strong>University of California Curation Center (UC3)</strong><br />
              University of California<br />
              Office of the President<br />
              1111 Franklin Street<br />
              Oakland CA 94607<br />
              USA<br />
            </address>

            <address className="mt-3">
              <strong>Email</strong>{' '}
              {isAuthenticated
                ? <a href={`mailto:${process.env.NEXT_PUBLIC_HELPDESK_EMAIL_ADDRESS}`}>{process.env.NEXT_PUBLIC_HELPDESK_EMAIL_ADDRESS}</a>
                : <span>{process.env.NEXT_PUBLIC_HELPDESK_EMAIL_ADDRESS?.replace('@', ' [at] ').replace('.', ' [dot] ')}</span>
              }
            </address>

            <div className="mt-3">
              <iframe
                title="UC3 Office Location"
                width="90%"
                height="250"
                frameBorder="0"
                scrolling="no"
                marginHeight={0}
                marginWidth={0}
                src="https://www.google.com/maps?q=1111+Franklin+St,+Oakland,+CA+94607&output=embed"
              />
            </div>
          </div>
        </SidebarPanel>
      </LayoutWithPanel >
    </div>

  );
}

export default ContactUsPage;
