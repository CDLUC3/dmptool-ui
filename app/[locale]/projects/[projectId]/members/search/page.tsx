'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';

import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Form,
  Input,
  Label,
  Link,
  SearchField,
  Text
} from "react-aria-components";

//GraphQL
import {
  CollaboratorSearchResult,
} from '@/generated/graphql';

// Components
import PageHeader from "@/components/PageHeader";
import {
  ContentContainer,
  LayoutContainer,
} from "@/components/Container";
import { OrcidIcon } from '@/components/Icons/orcid/';
import { FormInput } from "@/components/Form";
import { TypeAheadWithOther, useAffiliationSearch } from '@/components/Form/TypeAheadWithOther';
import Loading from '@/components/Loading';
import TransitionButton from '@/components/TransitionButton';
import ProjectRoles from '../ProjectRoles';
import ErrorMessages from '@/components/ErrorMessages';

// Hooks
import { useCollaboratorSearch } from './hooks/useCollaboratorSearch';
import { useProjectMemberForm } from './hooks/useProjectMemberForm';

// Utils
import { routePath } from '@/utils/index';
import { extractOrcid } from '@/lib/identifierUtils';
import styles from './ProjectsProjectMembersSearch.module.scss';

const ProjectsProjectMembersSearch = () => {
  const params = useParams();
  const projectId = String(params.projectId);

  // Scroll to top when search is reset
  const topRef = useRef<HTMLDivElement>(null);

  //For scrolling to error in modal window
  const errorRef = useRef<HTMLDivElement | null>(null);

  // Translation keys
  const Global = useTranslations('Global');
  const t = useTranslations('ProjectsProjectMembersSearch');

  // For TypeAhead component
  const { suggestions, handleSearch: handleAffiliationSearch, isSearching: isAffiliationSearching, searchError: affiliationSearchError } = useAffiliationSearch();

  const [otherField, setOtherField] = useState(false);
  const [selectedResult, setSelectedResult] = useState<CollaboratorSearchResult | null>(null);
  const [searchOrcid, setSearchOrcid] = useState<string | null>(null);

  // Use the custom hook for form management
  const {
    projectMember,
    setProjectMember,
    roles,
    memberRoles,
    memberRolesLoading,
    memberRolesError,
    refetchMemberRoles,
    isSubmitting,
    errors,
    fieldErrors,
    handleCheckboxChange,
    handleFormSubmit,
    resetErrors,
    updateAffiliationFormData,
    clearAllFormFields,
  } = useProjectMemberForm(projectId);

  const {
    term,
    results,
    isSearching,
    loading: searchLoading,
    errors: searchErrors,
    setSearchTerm,
    handleMemberSearch: handleCollaboratorSearch,
    clearSearch
  } = useCollaboratorSearch();

  const reset = () => {
    resetErrors();
    clearAllFormFields();
  }

  // Handle any changes to form field values
  function handleOtherAffiliationInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Clear previous error messages
    resetErrors();
    const { name, value } = e.target;
    setProjectMember({ ...projectMember, [name]: value });
  }


  //Update searchTerm state whenever entry in the search field changes
  const handleSearchInput = (value: string) => {
    reset(); // clear form and errors when search input changes
    setSelectedResult(null);
    setSearchOrcid(null);
    setSearchTerm(value);
  }


  // Handler for search button - now uses the hook's functionality
  const handleMemberSearch = async () => {
    clearAllFormFields();
    resetErrors();
    setSelectedResult(null);
    setSearchOrcid(null);
    await handleCollaboratorSearch();
  };


  // Handle selecting a search result to populate form fields
  const handleSelectSearchResult = (result: CollaboratorSearchResult) => {
    const resolvedOrcid = result?.orcid?.trim() || extractOrcid(term) || '';
    setSelectedResult(result);
    setSearchOrcid(resolvedOrcid || null);
    setProjectMember({
      givenName: result?.givenName || '',
      surName: result?.surName || '',
      email: result?.email || '',
      orcid: resolvedOrcid,
      affiliationName: result?.affiliationName || '',
      affiliationId: result?.affiliationId || result?.affiliationRORId || '',
      otherAffiliationName: '',
    });

    // Clear any previous errors
    resetErrors();
  }

  // Handle clearing the form to start fresh
  const handleClearForm = () => {
    setSelectedResult(null);
    setSearchOrcid(null);
    clearSearch();
  }

  const showOrcidFromSearch = Boolean(
    searchOrcid && projectMember.orcid.trim() === searchOrcid.trim()
  );


  // Reset form when search term is cleared
  useEffect(() => {
    if (term === '') {
      // Clear form when search is cleared
      clearAllFormFields();
      setSearchOrcid(null);
      resetErrors();
    }
  }, [term, clearAllFormFields, resetErrors])

  // Memoized so ErrorMessages only scrolls when the errors actually change, not on every render
  const allErrors = useMemo(() => [...errors, ...searchErrors], [errors, searchErrors]);

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        showBackButton={true}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath('app.home')}>{Global('breadcrumbs.home')}</Link></Breadcrumb>
            <Breadcrumb><Link href={routePath('projects.index')}>{Global('breadcrumbs.projects')}</Link></Breadcrumb>
          </Breadcrumbs>
        }
        className="page-project-members-search"
      />

      <ErrorMessages errors={allErrors} ref={errorRef} />

      <LayoutContainer>
        <ContentContainer>
          {selectedResult ? (
            <section
              className={styles.selectedMatch}
              aria-labelledby="selected-match-heading"
            >
              <div>
                <h2 id="selected-match-heading" className="sr-only">{t('headings.selectedMatch')}</h2>
                <p className={styles.selectedSummary}>
                  <span className={styles.selectedLabel}>{t('labels.selected')}:</span>
                  <strong>
                    {`${selectedResult.givenName ?? ''} ${selectedResult.surName ?? ''}`.trim()}
                  </strong>
                  {selectedResult.orcid && (
                    <span className={styles.selectedOrcid}>ORCID {selectedResult.orcid}</span>
                  )}
                </p>
                <p className={styles.selectedMessage} role="status">{t('messaging.detailsPrefilled')}</p>
              </div>
              <Button
                type="button"
                className="link"
                onPress={() => {
                  setSelectedResult(null);
                  setSearchOrcid(null);
                }}
              >
                {t('buttons.changeSelection')}
              </Button>
            </section>
          ) : (
            <>
              {/** Search */}
              <section id="search-section" className={styles.searchSection} role="search" ref={topRef}>
                <SearchField>
                  <Label>{t('searchLabel')} <span className="is-required">(recommended)</span></Label>
                  <Input
                    aria-describedby="search-help"
                    value={term}
                    onChange={e => handleSearchInput(e.target.value)} />
                  <Button
                    type="button"
                    isDisabled={searchLoading}
                    onPress={() => {
                      handleMemberSearch();
                    }}
                  >
                    {Global('buttons.lookup')}
                  </Button>
                  <Text slot="description" className="help-text" id="search-help">
                    {t('searchDescription')}
                  </Text>
                </SearchField>
              </section>

              {/** Search Result section */}
              {isSearching && (
                <section
                  className={styles.resultsSection}
                  aria-label={t('headings.searchResultsHeader')}
                  aria-busy={searchLoading}
                >
                  {results.length > 0 && !searchLoading && (
                    <>
                      <div className={styles.resultsHeader}>
                        <div>
                          <h2>{t('headings.searchResultsHeader')}</h2>
                          <p>{t('messaging.selectSearchResult')}</p>
                        </div>
                        <Button
                          type="button"
                          className="link"
                          onPress={handleClearForm}
                        >
                          {t('buttons.searchAgain')}
                        </Button>
                      </div>
                    </>
                  )}

                  <div>
                    {searchLoading && (
                      <Loading
                        variant="inline"
                        message={Global('messaging.loading')}
                        isActive={true}
                      />
                    )}

                    {results.length === 0 && !searchLoading && (
                      <div className={styles.noResults}>
                        <p>{Global('messaging.noItemsFound')}</p>
                      </div>
                    )}

                    {!searchLoading && (
                      <ul className={styles.memberResultsList} role="list">
                        {results.map((result: CollaboratorSearchResult, index: number) => {
                          const name = `${result?.givenName ?? ''} ${result?.surName ?? ''}`.trim();
                          return (
                            <li
                              key={result.id}
                              data-testid={`result-${index}`}
                              data-result-index={index}
                              className={styles.memberResultsListItem}
                            >
                              <div className={styles.memberInfo}>
                                <p className={styles.name}>{name}</p>
                                <p className={styles.organization}>
                                  {result?.affiliationName}
                                </p>
                                {result?.orcid && (
                                  <p className={styles.orcid}>
                                    <OrcidIcon icon="orcid" classes={styles.orcidLogo} />
                                    {result.orcid}
                                  </p>
                                )}
                              </div>
                              <Button
                                type="button"
                                className="secondary"
                                onPress={() => handleSelectSearchResult(result)}
                                aria-label={t('ariaSelectSearchResult', { name })}
                              >
                                {t('buttons.selectPerson')}
                              </Button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </section>
              )}
            </>
          )}

          {/** Member Details section */}
          <section id="member-details">
            <h2>{t('headings.enterMemberDetails')}</h2>
            {/* "aria" so fields marked invalid don't block the next submit with the browser's
                built-in validation; our own validation runs and the error summary is scrolled to */}
            <Form onSubmit={handleFormSubmit} validationBehavior="aria">
              <FormInput
                name="firstName"
                id="firstName"
                type="text"
                isRequiredVisualOnly={true}
                label={t('labels.givenName')}
                value={projectMember.givenName}
                onChange={(e) => {
                  resetErrors();
                  setProjectMember({ ...projectMember, givenName: e.target.value })
                }}
                isInvalid={(!!fieldErrors.givenName)}
                errorMessage={fieldErrors.givenName}
              />

              <FormInput
                name="lastName"
                id="lastName"
                type="text"
                isRequiredVisualOnly={true}
                label={t('labels.surName')}
                value={projectMember.surName}
                onChange={(e) => {
                  resetErrors();
                  setProjectMember({ ...projectMember, surName: e.target.value })
                }}
                isInvalid={(!!fieldErrors.surName)}
                errorMessage={fieldErrors.surName}
              />

              <TypeAheadWithOther
                label={t('labels.affiliation')}
                fieldName="affiliation"
                setOtherField={setOtherField}
                isRequiredVisualOnly={true}
                error={fieldErrors.affiliationName ?? affiliationSearchError ?? ''}
                updateFormData={updateAffiliationFormData}
                value={projectMember.affiliationName}
                suggestions={suggestions}
                onSearch={handleAffiliationSearch}
                isLoading={isAffiliationSearching}
              />
              {otherField && (
                <div className={`${styles.formRow} ${styles.oneItemRow}`}>
                  <FormInput
                    name="otherAffiliationName"
                    id="otherAffiliationName"
                    type="text"
                    isRequiredVisualOnly={true}
                    label={t('labels.otherAffiliationName')}
                    placeholder={projectMember.otherAffiliationName}
                    value={projectMember.otherAffiliationName}
                    onChange={handleOtherAffiliationInputChange}
                    isInvalid={!!fieldErrors.otherAffiliationName}
                    errorMessage={fieldErrors.otherAffiliationName}
                  />
                </div>
              )}

              <FormInput
                name="email"
                id="email"
                type="email"
                isRequired={false}
                isRecommended={true}
                label={t('labels.email')}
                value={projectMember.email}
                onChange={(e) => {
                  resetErrors();
                  setProjectMember({ ...projectMember, email: e.target.value })
                }}
                isInvalid={(!!fieldErrors.email)}
                errorMessage={fieldErrors.email}
              />

              <FormInput
                name="orcid"
                id="orcid"
                type="text"
                isRequired={false}
                isRecommended={!showOrcidFromSearch}
                label={t('labels.orcid')}
                value={projectMember.orcid}
                helpMessage={showOrcidFromSearch ? t('labels.orcidFromSearch') : undefined}
                onChange={(e) => {
                  resetErrors();
                  setProjectMember({ ...projectMember, orcid: e.target.value })
                }}
              />

              <div className={styles.memberRoles}>
                <ProjectRoles
                  roles={roles}
                  handleCheckboxChange={handleCheckboxChange}
                  isInvalid={(!!fieldErrors.projectRoles)}
                  errorMessage={fieldErrors.projectRoles}
                  memberRoles={memberRoles}
                  isLoading={memberRolesLoading}
                  hasLoadError={Boolean(memberRolesError)}
                  onRetry={() => void refetchMemberRoles()}
                />
              </div>
              <TransitionButton
                type="submit"
                className="submit-button"
                isDisabled={isSubmitting}
                loadingLabel={Global('buttons.submitting')}
                loadingVariant="inline"
                showLoading={false}
              >
                {t('buttons.addToProject')}
              </TransitionButton>
            </Form>
          </section>
        </ContentContainer>
      </LayoutContainer >
    </>
  );
};

export default ProjectsProjectMembersSearch;
