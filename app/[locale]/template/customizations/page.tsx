'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from "@/i18n/routing";
import { useTranslations } from 'next-intl';
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Key,
  Link,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from 'react-aria-components';


//GraphQL
import { useApolloClient, useMutation } from '@apollo/client/react';
import {
  CustomizableTemplatesDocument,
  AddTemplateCustomizationDocument,
  PaginationType,
  TemplateCustomizationMigrationStatus,
  TemplateCustomizationStatus
} from '@/generated/graphql';

import {
  CustomizationState,
  CustomizedTemplatesProps,
  CustomizedTemplatesSearchResultInterface
} from '@/app/types';

// Components
import PageHeader from '@/components/PageHeader';
import CustomizedTemplateListItem from '@/components/CustomizedTemplate/CustomizedTemplateListItem';
import { ContentContainer, LayoutContainer, } from '@/components/Container';
import ErrorMessages from '@/components/ErrorMessages';
import { FormInput, FormSelect, TransitionLink } from '@/components/Form';
import Loading from "@/components/Loading";

// Hooks
import { useFormatDateWithMonth } from '@/hooks/useFormatDate';

// Utils and other
import { handleApolloError, logECS, routePath } from '@/utils/index';
import { useToast } from "@/context/ToastContext";
import { extractErrors } from "@/utils/errorHandler";
import styles from './customizations.module.scss';

// The API's largest page. Every page is loaded, because the tabs, the status filter and the sorting need the whole list
const LOAD_LIMIT = 100;
const MAX_PAGES = 20;
// # of templates displayed per "Load more"
const PAGE_SIZE = 10;

// Also used as URL hashes (#all), so links to a tab break if these change
const TAB_KEYS = ["yours", "all"] as const;
type TabKey = (typeof TAB_KEYS)[number];
const isTabKey = (value: string): value is TabKey => (TAB_KEYS as readonly string[]).includes(value);

type StatusFilter = 'all' | CustomizationState;
const STATUS_OPTIONS: Record<TabKey, StatusFilter[]> = {
  yours: ['all', 'draft', 'published', 'unpublishedChanges'],
  all: ['all', 'notCustomized', 'draft', 'published', 'unpublishedChanges'],
};

const STATE_LABEL_KEY: Record<CustomizationState, string> = {
  notCustomized: 'templateStatus.notCustomized',
  draft: 'templateStatus.draft',
  published: 'templateStatus.published',
  unpublishedChanges: 'templateStatus.unPublished',
  hasChanged: 'templateStatus.hasChanged',
};

interface Filters {
  term: string;
  status: StatusFilter;
  visible: number;
}

const DEFAULT_FILTERS: Filters = { term: '', status: 'all', visible: PAGE_SIZE };

type TemplateRow = CustomizedTemplatesProps & {
  customizationState: CustomizationState;
  lastCustomizedTime: number;
};

type AddTemplateCustomizationErrors = {
  general?: string | null;
};

/*
  - No customizationId: the template hasn't been customized
  - migrationStatus "STALE": the funder has published a new version, so the customization is out of date
  - status "PUBLISHED" and isDirty: the customization has changes that aren't published yet
  - status "PUBLISHED": the customization is published
  - Otherwise the customization is a draft that has never been published
*/
const getCustomizationState = (template: CustomizedTemplatesSearchResultInterface): CustomizationState => {
  if (!template.customizationId) return 'notCustomized';
  if (template.customizationMigrationStatus === TemplateCustomizationMigrationStatus.Stale) return 'hasChanged';
  if (template.customizationStatus === TemplateCustomizationStatus.Published) {
    return template.customizationIsDirty ? 'unpublishedChanges' : 'published';
  }
  return 'draft';
};

// The API sends dates as either a timestamp or an ISO string
const toTime = (date: string | null | undefined): number => {
  if (!date) return 0;
  const time = Number.isNaN(Number(date)) ? new Date(date).getTime() : Number(date);
  return Number.isNaN(time) ? 0 : time;
};

const matchesStatus = (state: CustomizationState, status: StatusFilter): boolean =>
  status === 'all'
  || state === status
  // A customization with unpublished changes still has a live published version
  || (status === 'published' && state === 'unpublishedChanges');

const matchesFilters = (row: TemplateRow, { term, status }: Filters): boolean => {
  if (!matchesStatus(row.customizationState, status)) return false;
  const needle = term.trim().toLowerCase();
  if (!needle) return true;
  return [row.title, row.funder].some(value => value?.toLowerCase().includes(needle));
};

const TemplateListCustomizationsPage: React.FC = () => {
  const formatDate = useFormatDateWithMonth();
  const router = useRouter();
  const toastState = useToast();
  const client = useApolloClient();

  const errorRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Errors returned from request
  const [errors, setErrors] = useState<string[]>([]);
  // null until the templates have loaded
  const [templates, setTemplates] = useState<TemplateRow[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // null until the user picks a tab, so the default can depend on whether there are any customizations
  const [selectedTab, setSelectedTab] = useState<TabKey | null>(null);
  const [filters, setFilters] = useState<Record<TabKey, Filters>>({ yours: DEFAULT_FILTERS, all: DEFAULT_FILTERS });
  const [firstNewIndex, setFirstNewIndex] = useState<number | null>(null);

  // For translations
  const Customizable = useTranslations('CustomizableTemplates');
  const Global = useTranslations('Global');

  // Mutation for adding template customization
  const [addTemplateCustomizationMutation] = useMutation(AddTemplateCustomizationDocument);

  const toRow = (template: CustomizedTemplatesSearchResultInterface): TemplateRow => {
    const customizationState = getCustomizationState(template);
    return {
      id: template.customizationId ?? undefined,
      title: template.versionedTemplateName,
      // Only a template that has been customized has a page to link to. Without one, pressing the title or the action
      // creates the customization first (handleAddCustomization)
      link: template.customizationId
        ? routePath('template.customize', { templateCustomizationId: template.customizationId })
        : undefined,
      funder: template.versionedTemplateAffiliationName,
      lastCustomized: template.customizationLastCustomized ? formatDate(template.customizationLastCustomized) : null,
      lastCustomizedByName: template.customizationLastCustomizedByName ?? undefined,
      customizationStatus: Customizable(STATE_LABEL_KEY[customizationState]),
      customizationState,
      lastCustomizedTime: toTime(template.customizationLastCustomized),
      status: template.customizationStatus ?? undefined,
      defaultExpanded: false,
      templateModified: template.versionedTemplateLastModified ? formatDate(template.versionedTemplateLastModified) : null,
      versionedTemplateId: template.versionedTemplateId ?? undefined,
    };
  };

  // Always ask the API: a template customized or published since the last visit must not still offer to start a new
  // customization
  const loadTemplates = async () => {
    const rows = new Map<string, CustomizedTemplatesSearchResultInterface>();
    let cursor: string | undefined;
    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        const { data } = await client.query({
          query: CustomizableTemplatesDocument,
          variables: {
            paginationOptions: { type: PaginationType.Cursor, limit: LOAD_LIMIT, ...(cursor ? { cursor } : {}) },
          },
          fetchPolicy: 'network-only',
        });
        const results = data?.customizableTemplates;
        for (const item of (results?.items ?? []) as (CustomizedTemplatesSearchResultInterface | null)[]) {
          if (item) rows.set(`${item.versionedTemplateId}-${item.customizationId ?? ''}`, item);
        }
        if (!results?.nextCursor || results.nextCursor === cursor) break;
        cursor = results.nextCursor;
      }
    } catch (err) {
      const { wasRealError } = handleApolloError(err, 'TemplateListCustomizationsPage.loadTemplates');
      if (wasRealError) {
        setErrors([Customizable('messages.error.loadTemplatesError')]);
        setLoadFailed(true);
      }
      return;
    }
    setTemplates(Array.from(rows.values()).map(toRow));
  };

  // Handler for when user clicks the action on a template - either redirects to existing customization or creates new one
  const handleAddCustomization = async (item: CustomizedTemplatesProps) => {
    // If the templateCustomizedId already exists, meaning it is already in the templateCustomizations table
    // then just redirect to the page for the given templateCustomizationId
    if (item.id) {
      router.push(routePath("template.customize", { templateCustomizationId: item.id }));
      return;
    }

    // Set isLoading to true to show loading state on page
    setIsLoading(true);

    // Otherwise, we need to create a new template customization entry in the database, get
    //  the newly created templateCustomizationId, and then redirect to the page
    try {
      const response = await addTemplateCustomizationMutation({
        variables: {
          input: {
            versionedTemplateId: item.versionedTemplateId!,
            status: item.status || TemplateCustomizationStatus.Draft
          }
        }
      });

      const errs = extractErrors<AddTemplateCustomizationErrors>(response?.data?.addTemplateCustomization?.errors ?? {}, ["general"]);

      if (errs.length > 0) {
        setErrors(errs);
        setIsLoading(false); // Stop loading if there are errors and display error messages
        logECS("error", "Adding Template Customization", {
          errors: errs,
          url: { path: routePath("template.customizations") },
        });
      } else {
        // If successful, redirect to the customize page for the newly created template
        const newTemplateCustomizationId = response?.data?.addTemplateCustomization?.customizationId;

        if (newTemplateCustomizationId) {
          const successMessage = Customizable("messages.success.templateAddedSuccessfully", { title: item.title || "" });
          toastState.add(successMessage, { type: "success" });
          router.push(routePath("template.customize", { templateCustomizationId: newTemplateCustomizationId }));
        } else {
          setIsLoading(false); // Stop loading if no ID is returned
          const errorMessage = Global("messaging.somethingWentWrong");
          setErrors([errorMessage]);
          logECS("error", "Adding Template Customization - No ID returned", {
            url: { path: routePath("template.customizations") },
          });
        }
      }

    } catch (error) {
      setErrors([Global("messaging.somethingWentWrong")]);
      setIsLoading(false); // Stop loading on error
      logECS("error", "Adding Template Customization", {
        errors: error,
        url: { path: routePath("template.customizations") },
      });
    }
  };

  // Most recently edited first, so the customization someone is working on is at the top
  const customizations = useMemo(
    () => (templates ?? [])
      .filter(row => row.customizationState !== 'notCustomized')
      .sort((a, b) => b.lastCustomizedTime - a.lastCustomizedTime),
    [templates]
  );
  const allTemplates = useMemo(
    () => [...(templates ?? [])].sort((a, b) => (a.title ?? '').localeCompare(b.title ?? '')),
    [templates]
  );
  const rowsByTab: Record<TabKey, TemplateRow[]> = { yours: customizations, all: allTemplates };

  const activeTab: TabKey = selectedTab ?? (customizations.length > 0 ? 'yours' : 'all');

  const handleSelectionChange = (key: Key) => {
    const tab = String(key);
    if (!isTabKey(tab)) return;
    setSelectedTab(tab);
    window.history.replaceState(window.history.state, "", `#${tab}`);
  };

  // The button that called this is in the panel being replaced, so focus the new tab
  const browseAllTemplates = () => {
    handleSelectionChange('all');
    requestAnimationFrame(() => {
      tabsRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    });
  };

  const updateFilters = (tab: TabKey, changes: Partial<Omit<Filters, 'visible'>>) => {
    setFilters(prev => ({ ...prev, [tab]: { ...prev[tab], ...changes, visible: PAGE_SIZE } }));
  };

  const handleLoadMore = (tab: TabKey) => {
    setFirstNewIndex(filters[tab].visible);
    setFilters(prev => ({ ...prev, [tab]: { ...prev[tab], visible: prev[tab].visible + PAGE_SIZE } }));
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

  // Move keyboard focus to the first of the items "Load more" added
  useEffect(() => {
    if (firstNewIndex === null) return;
    const element = tabsRef.current?.querySelector<HTMLElement>(`[role="tabpanel"] [data-index="${firstNewIndex}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      element.querySelector<HTMLElement>('h3 a, h3 [role="link"]')?.focus({ preventScroll: true });
    }
    setFirstNewIndex(null);
  }, [filters, firstNewIndex]);

  // Load templates when page loads
  useEffect(() => {
    loadTemplates();
  }, []);

  const renderPanel = (tab: TabKey) => {
    const rows = rowsByTab[tab];
    const tabFilters = filters[tab];
    const filtered = rows.filter(row => matchesFilters(row, tabFilters));
    const shown = filtered.slice(0, tabFilters.visible);

    if (tab === 'yours' && rows.length === 0) {
      return (
        <div className={styles.emptyState}>
          <p>{Customizable('results.noCustomizations')}</p>
          <Button className="secondary" onPress={browseAllTemplates}>
            {Customizable('results.browseAllTemplates')}
          </Button>
        </div>
      );
    }

    return (
      <>
        <div className={styles.filters} role="search">
          <FormInput
            name={`search-${tab}`}
            type="search"
            label={Customizable('filters.searchLabel')}
            placeholder={Customizable('filters.searchPlaceholder')}
            value={tabFilters.term}
            onChange={e => updateFilters(tab, { term: e.target.value })}
            className={styles.searchInput}
          />
          <FormSelect
            label={Customizable('filters.statusLabel')}
            name={`status-${tab}`}
            items={STATUS_OPTIONS[tab].map(status => ({
              id: status,
              name: status === 'all' ? Customizable('filters.allStatuses') : Customizable(STATE_LABEL_KEY[status]),
            }))}
            selectedKey={tabFilters.status}
            onChange={value => updateFilters(tab, { status: value as StatusFilter })}
            selectClasses={styles.statusSelect}
          />
        </div>

        <p className={styles.resultsCount} aria-live="polite">
          {Customizable(tab === 'yours' ? 'results.customizationsCount' : 'results.templatesCount', {
            shown: shown.length,
            total: filtered.length,
          })}
        </p>

        {filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <p>{Customizable('results.noMatches')}</p>
            <Button className="secondary" onPress={() => updateFilters(tab, { term: '', status: 'all' })}>
              {Customizable('filters.clearFilters')}
            </Button>
          </div>
        ) : (
          <div
            className="template-list"
            role="list"
            aria-label={Customizable(tab === 'yours' ? 'results.listLabelYours' : 'results.listLabelAll')}
          >
            {shown.map((row, index) => (
              <div
                key={`${row.versionedTemplateId}-${row.id ?? ''}`}
                data-index={index}
              >
                <CustomizedTemplateListItem
                  item={row}
                  handleAddCustomization={handleAddCustomization}
                />
              </div>
            ))}
          </div>
        )}

        {filtered.length > shown.length && (
          <div className={styles.loadMore}>
            <Button
              type="button"
              data-testid={`load-more-${tab}`}
              onPress={() => handleLoadMore(tab)}
            >
              {Global('buttons.loadMore')}
            </Button>
          </div>
        )}
      </>
    );
  };


  // Show loading state while adding customization
  if (isLoading) {
    return (
      <div>
        <Loading message={Global('messaging.loading')} />
      </div>
    );
  }


  return (
    <>
      <PageHeader
        title={Customizable('title')}
        description={Customizable('description')}
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath('app.home')}>{Global('breadcrumbs.home')}</Link></Breadcrumb>
            <Breadcrumb><Link href={routePath('template.index')}>{Global('breadcrumbs.templates')}</Link></Breadcrumb>
            <Breadcrumb>{Customizable('title')}</Breadcrumb>
          </Breadcrumbs>
        }
      />
      <ErrorMessages errors={errors} ref={errorRef} />

      <LayoutContainer>
        <ContentContainer>
          {templates === null && !loadFailed && (
            <Loading message={Global('messaging.loading')} />
          )}

          {templates !== null && (
            <Tabs
              ref={tabsRef}
              className={`react-aria-Tabs ${styles.tabs}`}
              selectedKey={activeTab}
              onSelectionChange={handleSelectionChange}
            >
              <TabList aria-label={Customizable('tabs.ariaLabel')}>
                <Tab id="yours">{Customizable('tabs.yours', { count: customizations.length })}</Tab>
                <Tab id="all">{Customizable('tabs.all', { count: allTemplates.length })}</Tab>
              </TabList>

              <TabPanel id="yours">
                <h2 className="hidden-accessibly">{Customizable('tabs.yoursHeading')}</h2>
                <p className={styles.intro}>{Customizable('tabs.yoursIntro')}</p>
                {renderPanel('yours')}
              </TabPanel>
              <TabPanel id="all">
                <h2 className="hidden-accessibly">{Customizable('tabs.allHeading')}</h2>
                <p className={styles.intro}>{Customizable('tabs.allIntro')}</p>
                {renderPanel('all')}
              </TabPanel>
            </Tabs>
          )}

          <p className={styles.organizationTemplates}>
            {Customizable.rich('organizationTemplatesPrompt', {
              link: (chunks) => <TransitionLink href={routePath('template.index')}>{chunks}</TransitionLink>,
            })}
          </p>
        </ContentContainer>
      </LayoutContainer >
    </>
  );
}

export default TemplateListCustomizationsPage;
