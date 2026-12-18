"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useApolloClient } from "@apollo/client/react";
import {
  Breadcrumb,
  Breadcrumbs,
  Key,
  Link,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "react-aria-components";

// GraphQL
import { AllProjectsDocument, PaginationType } from "@/generated/graphql";

// Components
import PageHeader from "@/components/PageHeader";
import { ContentContainer, LayoutContainer } from "@/components/Container";
import ErrorMessages from "@/components/ErrorMessages";
import Loading from "@/components/Loading";

// Utils and other
import { useToast } from "@/context/ToastContext";
import { handleApolloError } from "@/utils/index";
import OrganizationPlansTable from "./OrganizationPlansTable";
import OrganizationProjectsList from "./OrganizationProjectsList";
import { OrgPlanRow, OrgProject, toOrgPlanRows } from "./orgPlans";
// TEMP-657-STUB
import { updatePlanFeaturedStub, withStubbedPlanFields } from "./orgPlansTempStub";
import styles from "./OrganizationProjectsListPage.module.scss";

// The plans table sorts and filters every plan, so every page of projects is loaded, up to a limit
const LOAD_LIMIT = 100;
const MAX_PAGES = 20;

// Also used as URL hashes (#projects), so links to a tab break if these change
const TAB_KEYS = ["plans", "projects"] as const;
type TabKey = (typeof TAB_KEYS)[number];
const isTabKey = (value: string): value is TabKey => (TAB_KEYS as readonly string[]).includes(value);

const OrganizationProjectsPage: React.FC = () => {
  const client = useApolloClient();
  const toastState = useToast();
  const errorRef = useRef<HTMLDivElement | null>(null);
  const updatePlanFeatured = updatePlanFeaturedStub; // TEMP-657-STUB

  const [errors, setErrors] = useState<string[]>([]);
  // null until every page of projects has loaded
  const [plans, setPlans] = useState<OrgPlanRow[] | null>(null);
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectedTab, setSelectedTab] = useState<TabKey>("plans");

  const Global = useTranslations("Global");
  const Project = useTranslations("OrganizationProjects");
  const ProjectOverview = useTranslations("ProjectOverview");

  const loadAllProjects = async () => {
    const projects = new Map<number, OrgProject>();
    let cursor: string | undefined;
    let hasMore = false;
    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        const { data } = await client.query({
          query: AllProjectsDocument,
          variables: {
            paginationOptions: { type: PaginationType.Cursor, limit: LOAD_LIMIT, ...(cursor ? { cursor } : {}) },
          },
          fetchPolicy: "no-cache",
        });
        const results = data?.allProjects;
        for (const item of results?.items ?? []) {
          if (item?.id != null) projects.set(item.id, item);
        }
        hasMore = Boolean(results?.nextCursor) && results?.nextCursor !== cursor;
        if (!hasMore) break;
        cursor = results?.nextCursor ?? undefined;
      }
    } catch (err) {
      const { wasRealError } = handleApolloError(err, "OrganizationProjectsPage.loadAllProjects");
      if (wasRealError) {
        setErrors([Project("messages.errors.errorRetrievingPlans")]);
        setLoadFailed(true);
      }
      return;
    }
    const loaded = Array.from(projects.values());
    setProjectCount(loaded.length);
    setIsTruncated(hasMore);
    setPlans(withStubbedPlanFields(toOrgPlanRows(loaded))); // TEMP-657-STUB
  };

  const setPlanFeatured = (planId: number, featured: boolean) => {
    setPlans((prev) => prev?.map((row) => (row.id === planId ? { ...row, featured } : row)) ?? prev);
  };

  // Optimistic: put back if the save fails
  const handleFeaturedChange = async (plan: OrgPlanRow, featured: boolean) => {
    const title = plan.title || ProjectOverview("plan");
    setPlanFeatured(plan.id, featured);
    try {
      const { data } = await updatePlanFeatured({ variables: { planId: plan.id, featured } });
      const planErrors = data?.updatePlan?.errors;
      const error = planErrors?.general || planErrors?.featured;
      if (error) {
        setPlanFeatured(plan.id, !featured);
        toastState.add(error, { type: "error" });
        return;
      }
      toastState.add(
        Project(featured ? "plans.messages.featured" : "plans.messages.unfeatured", { title }),
        { type: "success" }
      );
    } catch (err) {
      setPlanFeatured(plan.id, !featured);
      const { wasRealError } = handleApolloError(err, "OrganizationProjectsPage.handleFeaturedChange");
      if (wasRealError) {
        toastState.add(Project("plans.messages.featureFailed", { title }), { type: "error" });
      }
    }
  };

  const handleSelectionChange = (key: Key) => {
    const tab = String(key);
    if (!isTabKey(tab)) return;
    setSelectedTab(tab);
    window.history.replaceState(window.history.state, "", `#${tab}`);
  };

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (isTabKey(hash)) {
        setSelectedTab(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    loadAllProjects();
  }, []);

  return (
    <>
      <PageHeader
        title={Project("title")}
        description={
          <>
            {Project("intro")}
            <br />
            {Project("featureIntro")}
          </>
        }
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb>
              <Link href="/">{Global("breadcrumbs.home")}</Link>
            </Breadcrumb>
            <Breadcrumb>
              <Link href="/admin">{Global("breadcrumbs.admin")}</Link>
            </Breadcrumb>
            <Breadcrumb>{Project("title")}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-project-list"
      />

      <ErrorMessages errors={errors} ref={errorRef} />

      <LayoutContainer>
        <ContentContainer>
          <Tabs
            className={`react-aria-Tabs ${styles.tabs}`}
            selectedKey={selectedTab}
            onSelectionChange={handleSelectionChange}
          >
            <TabList aria-label={Project("tabs.ariaLabel")}>
              <Tab id="plans">
                {plans ? Project("tabs.plansWithCount", { count: plans.length }) : Project("tabs.plans")}
              </Tab>
              <Tab id="projects">
                {projectCount != null
                  ? Project("tabs.projectsWithCount", { count: projectCount })
                  : Project("tabs.projects")}
              </Tab>
            </TabList>

            {/* Kept mounted so each tab's search, filters and page survive switching tabs */}
            <TabPanel id="plans" shouldForceMount>
              <h2 className="hidden-accessibly">{Project("tabs.plansHeading")}</h2>
              {plans === null && !loadFailed && <Loading message={Global("messaging.loading")} />}
              {isTruncated && projectCount != null && (
                <p className={styles.truncatedNotice}>{Project("plans.truncated", { count: projectCount })}</p>
              )}
              {plans !== null && (
                <OrganizationPlansTable plans={plans} onFeaturedChange={handleFeaturedChange} />
              )}
            </TabPanel>
            <TabPanel id="projects" shouldForceMount>
              <h2 className="hidden-accessibly">{Project("tabs.projectsHeading")}</h2>
              <OrganizationProjectsList />
            </TabPanel>
          </Tabs>
        </ContentContainer>
      </LayoutContainer>
    </>
  );
};

export default OrganizationProjectsPage;
