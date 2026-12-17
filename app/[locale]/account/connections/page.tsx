'use client'

import React, { useEffect, useRef, useState } from "react";
import ConnectionSection from '@/components/ConnectionSection';
import PageHeader from '@/components/PageHeader';
import { ContentContainer, LayoutWithPanel } from '@/components/Container';
import { Breadcrumb, Breadcrumbs } from "react-aria-components";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useToast } from '@/context/ToastContext';
import { routePath } from "@/utils/routes";
import logECS from "@/utils/clientLogger";
import { useMutation, useQuery } from "@apollo/client/react";
import { DisconnectFromOrcidDocument, DisconnectFromSsoDocument, MeDocument } from "@/generated/graphql";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import ErrorMessages from "@/components/ErrorMessages";
import { useFormatDateWithMonth } from "@/hooks/useFormatDate";
import AccountSidebarNav, { AccountSidebarNavPagesEnum } from "@/components/AccountSidebarNav";
import { authRequest } from "@/utils/authRequest";
import { useCsrf } from "@/context/CsrfContext";

interface Grant {
  id: string;
  clientName: string;
  scope: string;
  claims: string[];
  resources: Record<string, string>;
  expiresAt: string;
  created: string;
  modified: string;
}

const ConnectionsPage: React.FC = () => {
  const t = useTranslations("UserConnections");
  const globalT = useTranslations("Global");
  const formatDate = useFormatDateWithMonth();
  const toast = useToast();
  const { getCsrfToken } = useCsrf();
  const searchParams = useSearchParams();
  const errorRef = useRef<HTMLDivElement | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [connecting, setConnecting] = useState(false);
  const { data, loading: queryLoading, refetch } = useQuery(MeDocument);
  const [disconnectFromOrcidMutation, { loading: disconnectOrcidLoading }] = useMutation(DisconnectFromOrcidDocument);
  const [disconnectFromSsoMutation, { loading: disconnectLoading }] = useMutation(DisconnectFromSsoDocument);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const processOrcidCallback = useRef(false);
  const processedSsoCallback = useRef(false);

  const [grants, setGrants] = useState<Grant[]>([]);
  const [isOrcidConnected, setIsOrcidConnected] = useState(data?.me?.orcid || false);

  const orcidContent = t.markup("orcidConnection.content", {
    link: (chunks) => `<a href="https://orcid.org/" target="_blank" rel="noopener noreferrer">${chunks}</a>`,
  });

  // Connect the user to their ORCID iD. This will redirect the user to the ORCID login page, and after
  // successful authentication, ORCID will redirect back to the app.
  const handleOrcidConnect = () => {
    setConnecting(true);
    setErrors([]); // Clear previous errors

    if (process.env.NEXT_PUBLIC_AUTH_ENDPOINT) {
      window.location.href = `${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/orcid-passthru`;
    } else {
      logECS("error", "No NEXT_PUBLIC_AUTH_ENDPOINT defined!", { url: { path: routePath("account.connections") } });
      setErrors([t("orcidConnection.connectError")]);
      setConnecting(false);
    }
  };

  // Disconnect the user from their ORCID iD. This will remove the ORCID iD from the user's account and prevent
  // automated updates to their ORCID record in the future.
  const handleOrcidDisconnect = async () => {
    setIsDisconnecting(true);
    setErrors([]); // Clear previous errors

    try {
      const response = await disconnectFromOrcidMutation();
      if (!response || !response.data || !response.data.disconnectOrcid) {
        setErrors([t("orcidConnectionConnected.disconnectError")]);
      } else {
        const errorMessage = response.data.disconnectOrcid.errors?.general;
        if (errorMessage) {
          setErrors([errorMessage]);
        } else if (response.data.disconnectOrcid.orcid) {
          setErrors([t("orcidConnectionConnected.disconnectError")]);
        } else {
          setIsOrcidConnected(false);
          toast.add(t("orcidConnectionConnected.disconnectSuccess"), { type: "success" });
        }
      }
    } catch (error) {
      logECS("error", "ORCID disconnection error", { error });
      setErrors([t("orcidConnectionConnected.disconnectError")]);
    } finally {
      setIsDisconnecting(false);
    }
  };

  // Connect the user to their affiliation's SSO. This will redirect the user to the SSO provider's login page,
  // and after successful authentication, the SSO provider will redirect back to the app.
  const handleSsoConnect = async () => {
    setConnecting(true);
    setErrors([]); // Clear previous errors

    /* eslint-disable @typescript-eslint/no-explicit-any */
    try {
      if (!data || !data.me || !data.me.email || !data.me.ssoEntityId) {
        setErrors([t("ssoConnectionConnected.ssoNotEnabled")]);
        return;
      }

      // Set the user to the SSO provider's login page. The SSO provider will redirect back to the app after
      // successful authentication.
      const queryString = new URLSearchParams({
        email: data.me.email,
        entityId: data.me.ssoEntityId || "",
      }).toString();
      window.location.href = `${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/sso/passthru?${queryString}`;
    } catch (err: any) {
      // The SSO check failed for some reason, Log the error and return to the non-SSO step so the user can try to
      // log in via that route.
      logECS("error", "SSO link error", {
        error: err,
        url: { path: "/account/connections" },
      });
      setErrors([t("ssoConnectionConnected.ssoConnectError")]);
    } finally {
      setConnecting(false);
    }
  };

  // Disconnect the user from their affiliation's SSO. This will remove the SSO ID from the user's account and prevent
  // them from logging in via SSO in the future.
  const handleSsoDisconnect = async () => {
    setIsDisconnecting(true);
    setErrors([]); // Clear previous errors

    try {
      const response = await disconnectFromSsoMutation();
      if (!response || !response.data || !response.data.disconnectSSO) {
        const errorMessage =
          response?.data?.disconnectSSO?.errors?.general || t("ssoConnectionConnected.ssoDisconnectError");
        setErrors([errorMessage]);
      } else if (response.data.disconnectSSO.errors) {
        const errorMessage =
          response.data.disconnectSSO.errors.general || t("ssoConnectionConnected.ssoDisconnectError");
        setErrors([errorMessage]);
      } else {
        // Successfully disconnected from SSO, refetch the user data to update the UI
        await refetch();
        const successMessage = t("ssoConnectionConnected.disconnectSuccess");
        toast.add(successMessage, { type: "success", timeout: 3000 });
      }
    } catch (err: any) {
      logECS("error", "SSO disconnect error", {
        error: err,
        url: { path: "/account/connections" },
      });
      setErrors([t("ssoConnectionConnected.ssoDisconnectError")]);
    } finally {
      setIsDisconnecting(false);
    }
  };

  // Fetch the OAuth grants for the logged-in user
  async function fetchGrants() {
    if (data && data.me) {
      const userId = data.me.id;
      try {
        const response = await authRequest(() => fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-grants/${userId}`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }));

        if (response.ok) {
          const body = await response.json();
          if (body?.success && body.grants) {
            setGrants(Array.isArray(body.grants) ? body.grants : []);
          }
        } else if (response.status === 404) {
          setGrants([]);
        } else {
          // Otherwise show a generic error message
          toast.add(t("oauthGrants.errorFetchingGrants"), { type: "error" });
        }
      } catch (error) {
        logECS("error", "fetchGrants", {
          error,
          url: { path: routePath("account.connections") },
        });
        toast.add(t("oauthGrants.errorFetchingGrants"), { type: "error" });
      }
    }
  }

  // Disconnect the user from a specific OAuth grant. This will remove the grant from the user's account
  // and prevent that system from accessing the user's data in the future.
  async function handleGrantDisconnect(grantId: string, clientName: string) {
    setIsDisconnecting(true);
    setErrors([]);

    try {
      const deleteGrant = async () => {
        const csrfToken = await getCsrfToken();
        return fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-grants/${grantId}`, {
          method: "DELETE",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrfToken || "",
          },
        });
      };
      const response = await authRequest(async () => {
        let result = await deleteGrant();
        if (result.status === 403) {
          result = await deleteGrant();
        }
        return result;
      });

      if (response.ok) {
        // Successfully disconnected the grant, refetch the grants to update the UI
        await fetchGrants();
        toast.add(t("oauthGrants.grantDisconnectSuccess", { clientName }), { type: "success", timeout: 3000 });
      } else {
        // Otherwise show a generic error message
        toast.add(t("oauthGrants.grantDisconnectError", { clientName }), { type: "error" });
      }
    } catch (error) {
      logECS("error", "handleGrantDisconnect", {
        error,
        url: { path: routePath("account.connections") },
      });
      toast.add(t("oauthGrants.grantDisconnectError", { clientName }), { type: "error" });
    } finally {
      setIsDisconnecting(false);
    }
  }

  useEffect(() => {
    if (data && data?.me?.id) {
      setIsOrcidConnected(Boolean(data?.me?.orcid));

      void fetchGrants();
    }
  }, [data]);

  useEffect(() => {
    if (processedSsoCallback.current || processOrcidCallback.current) return;

    // If the query string contains the parameter "linked=true", then the user has just linked their account to an SSO
    // provider. Show a success toast and remove the query parameter from the URL.
    const wasJustLinkedToSso: string | null = searchParams.get("linked");
    const ssoError: string | null = searchParams.get("error");
    if (wasJustLinkedToSso === "true") {
      processedSsoCallback.current = true;
      const successMessage = t("ssoConnection.connectSuccess");
      toast.add(successMessage, { type: "success", timeout: 3000 });

    } else if (wasJustLinkedToSso !== null && ssoError !== null) {
      const errorMessage = ssoError === "sso-affiliation-mismatch"
        ? t("ssoConnection.affiliationMismatchError")
        : t("ssoConnection.connectError");

      toast.add(errorMessage, { type: "error", timeout: 3000 });
    } else {
      // If the query string contains the parameter "linked" but it is not "true", then the SSO connection failed.
      processedSsoCallback.current = true;
      const errorMessage = t("ssoConnection.connectError");
      toast.add(errorMessage, { type: "error", timeout: 3000 });
    }

    const wasJustLinkedToOrcid: string | null = searchParams.get("linked-orcid");
    if (wasJustLinkedToOrcid === "true") {
      processOrcidCallback.current = true;
      setIsOrcidConnected(true);
      const successMessage = t("orcidConnection.connectSuccess");
      toast.add(successMessage, { type: "success", timeout: 3000 });

    } else if (wasJustLinkedToOrcid !== null) {
      processOrcidCallback.current = true;
      const errorMessage = t("orcidConnection.connectError");
      toast.add(errorMessage, { type: "error", timeout: 3000 });
    }

    if (wasJustLinkedToSso || wasJustLinkedToOrcid) {
      // Remove the query parameter from the URL after showing the toast
      const params = new URLSearchParams(searchParams.toString());
      params.delete("linked");
      params.delete("linked-orcid");

      const queryString: string = params.toString();
      const pathname: string = routePath("account.connections");
      const cleanUrl: string = queryString ? `${pathname}?${queryString}` : pathname;

      // Update the address bar without adding a browser history step
      // window.history.replaceState cleans the URL instantly without triggering a Next.js re-render
      window.history.replaceState(null, "", cleanUrl);
    }
  }, []);

  // Show loading message on first page load when getting user
  const loading = queryLoading || disconnectOrcidLoading || disconnectLoading || connecting;
  if (loading) {
    return (
      <Loading
        variant="page"
        message={t("loading")}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={t("title")}
        showBackButton={true}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb>
              <Link href={routePath("app.home")}>{t("breadcrumbHome")}</Link>
            </Breadcrumb>
            <Breadcrumb>
              <Link href={routePath("account.profile")}>{t("breadcrumbProfile")}</Link>
            </Breadcrumb>
            <Breadcrumb>{t("breadcrumbConnections")}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-connections-list"
      />

      <LayoutWithPanel>
        <ContentContainer>
          <ErrorMessages
            errors={errors}
            ref={errorRef}
          />

          <div className="sectionContainer">
            <div className="sectionContent">
              <ConnectionSection
                type="orcid"
                isConnected={isOrcidConnected}
                connectedIdentifier={data?.me?.orcid}
                title={t("orcidConnection.title")}
                content={orcidContent}
                btnImageUrl="/images/orcid.svg"
                btnText={t("orcidConnection.btnText")}
                onConnect={handleOrcidConnect}
                onDisconnect={handleOrcidDisconnect}
              />

              {data?.me?.ssoEntityId && (
                <ConnectionSection
                  type="sso"
                  isConnected={data?.me?.hasSSO || false}
                  connectedIdentifier={data?.me?.hasSSO ? data?.me?.affiliation?.displayName : globalT("noLabel")}
                  title={t("ssoConnection.title")}
                  content={t("ssoConnection.content")}
                  btnText={t("ssoConnection.btnText")}
                  onConnect={handleSsoConnect}
                  onDisconnect={handleSsoDisconnect}
                  disconnectDisabled={isDisconnecting}
                />
              )}

              {grants.map((grant) => {
                const connectedOn = formatDate(grant.created, false);
                return (
                  <ConnectionSection
                    key={grant.id}
                    type="oauth"
                    isConnected={true}
                    connectedIdentifier={grant.id}
                    title={grant.clientName}
                    content={t("oauthGrants.content", { claims: (grant.claims ?? ["read"]).join(", ") })}
                    btnText={t("oauthGrants.btnText")}
                    disconnectDisabled={isDisconnecting}
                    connectionText={t("oauthGrants.connectionText", { connectedOn })}
                    onDisconnect={() => handleGrantDisconnect(grant.id, grant.clientName)}
                  />
                );
              })}
            </div>
          </div>
        </ContentContainer>

        <AccountSidebarNav currentPage={AccountSidebarNavPagesEnum.CONNECTIONS} />

      </LayoutWithPanel>
    </>
  );
};;

export default ConnectionsPage;
