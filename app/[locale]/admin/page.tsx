"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@apollo/client/react";
import { Breadcrumb, Breadcrumbs, Link } from "react-aria-components";

// GraphQL
import {
  AdminFeedbackRequestNotificationsDocument,
  MeDocument,
  PaginationType,
  TemplateCustomizationsNeedingReviewDocument,
} from "@/generated/graphql";

// Components
import PageHeader from "@/components/PageHeader";
import PageLinkCard, { PageLinkSection } from "@/components/PageLinkCard";
import NeedsAttention from "@/components/Admin/NeedsAttention";
import {
  feedbackRequestItems,
  latestAttentionItems,
  templateUpdateItems,
} from "@/components/Admin/NeedsAttention/attentionItems";
import { ContentContainer, LayoutContainer } from "@/components/Container";
import ErrorMessages from '@/components/ErrorMessages';

// Utils and other
import { routePath } from "@/utils/routes";
import { handleApolloError } from "@/utils/index";

// TODO(api): open feedback requests are picked out of the most recent notifications, read or unread, until
// there's an organization-level open feedback requests query (#657 Gap 9)
const NOTIFICATIONS_TO_CHECK = 100;

const AdminOverviewPage: React.FC = () => {
  const errorRef = useRef<HTMLDivElement | null>(null);
  const t = useTranslations("Admin");
  const Global = useTranslations("Global");
  const [errors, setErrors] = useState<string[]>([]);

  const { data: meData } = useQuery(MeDocument);
  const feedbackQuery = useQuery(AdminFeedbackRequestNotificationsDocument, {
    variables: { paginationOptions: { type: PaginationType.Cursor, limit: NOTIFICATIONS_TO_CHECK } },
    fetchPolicy: "cache-and-network",
  });
  const customizationsQuery = useQuery(TemplateCustomizationsNeedingReviewDocument, {
    fetchPolicy: "cache-and-network",
  });

  const affiliation = meData?.me?.affiliation;
  const organizationName = affiliation?.displayName || affiliation?.name || "";

  const openItems = [
    ...feedbackRequestItems(feedbackQuery.data?.adminNotifications?.items ?? []),
    ...templateUpdateItems(
      (customizationsQuery.data?.customizableTemplates?.items ?? []).filter((item) => item != null)
    ),
  ];
  const attentionItems = latestAttentionItems(openItems);
  const attentionLoading =
    (feedbackQuery.loading && !feedbackQuery.data) || (customizationsQuery.loading && !customizationsQuery.data);
  const attentionError = feedbackQuery.error ?? customizationsQuery.error;

  const adminSections: PageLinkSection[] = [
    {
      title: t("sections.organisationTemplatesAndPlans.title"),
      items: [
        {
          title: t("sections.organisationTemplatesAndPlans.items.projectAndPlans.title"),
          description: t("sections.organisationTemplatesAndPlans.items.projectAndPlans.description"),
          href: routePath("admin.projects"),
        },
        {
          title: t("sections.organisationTemplatesAndPlans.items.notifications.title"),
          description: t("sections.organisationTemplatesAndPlans.items.notifications.description"),
          href: routePath("admin.notifications"),
        },
        {
          title: t("sections.organisationTemplatesAndPlans.items.organizationTemplates.title"),
          description: t("sections.organisationTemplatesAndPlans.items.organizationTemplates.description"),
          href: routePath("admin.templates"),
        },
        {
          title: t("sections.organisationTemplatesAndPlans.items.templateCustomizations.title"),
          description: t("sections.organisationTemplatesAndPlans.items.templateCustomizations.description"),
          href: routePath("template.customizations"),
        },
        {
          title: t("sections.organisationTemplatesAndPlans.items.guidance.title"),
          description: t("sections.organisationTemplatesAndPlans.items.guidance.description"),
          href: routePath("admin.guidance.index"),
        },
      ],
    },
    {
      title: t("sections.organizationSettings.title"),
      items: [
        {
          title: t("sections.organizationSettings.items.editOrganizationDetails.title"),
          description: t("sections.organizationSettings.items.editOrganizationDetails.description"),
          href: routePath("admin.organizationDetails"),
        },
        {
          title: t("sections.organizationSettings.items.schoolsDepartments.title"),
          description: t("sections.organizationSettings.items.schoolsDepartments.description"),
          href: routePath("admin.departments"),
        },
        {
          title: t("sections.organizationSettings.items.manageUserAccounts.title"),
          description: t("sections.organizationSettings.items.manageUserAccounts.description"),
          href: routePath("admin.users"),
        },
        {
          title: t("sections.organizationSettings.items.customizeEmailText.title"),
          description: t("sections.organizationSettings.items.customizeEmailText.description"),
          href: routePath("admin.emailPreferences"),
        },
        {
          title: t("sections.organizationSettings.items.requestFeedbackOptions.title"),
          description: t("sections.organizationSettings.items.requestFeedbackOptions.description"),
          href: routePath("admin.feedbackOptions"),
        },
      ],
    },
    {
      title: t("sections.reporting.title"),
      items: [
        {
          title: t("sections.reporting.items.usageStatistics.title"),
          description: t("sections.reporting.items.usageStatistics.description"),
          href: routePath("admin.statistics"),
        },
      ],
    },
  ];

  useEffect(() => {
    if (attentionError) {
      const { wasRealError } = handleApolloError(attentionError, 'AdminOverviewPage.needsAttention');
      if (wasRealError) setErrors([t("needsAttention.loadFailed")]);
    }
  }, [attentionError]);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={organizationName || undefined}
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath("app.home")}>{Global("breadcrumbs.home")}</Link></Breadcrumb>
            <Breadcrumb>{t("title")}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-template-list"
      />
      <ErrorMessages errors={errors} ref={errorRef} />
      <LayoutContainer>
        <ContentContainer>
          {!attentionError && <NeedsAttention items={attentionItems} totalCount={openItems.length} isLoading={attentionLoading} />}
          <PageLinkCard sections={adminSections} layout="grid" />
        </ContentContainer>
      </LayoutContainer>
    </>
  );
};

export default AdminOverviewPage;
