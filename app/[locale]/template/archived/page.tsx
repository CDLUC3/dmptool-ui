'use client';

import React from 'react';
import { Breadcrumb, Breadcrumbs } from 'react-aria-components';
import { useTranslations } from 'next-intl';

// Components
import PageHeader from '@/components/PageHeader';
import TemplateSelectListItem from '@/components/TemplateSelectListItem';
import { ContentContainer, LayoutContainer } from '@/components/Container';

// Hooks
import { useFormatDate } from '@/hooks/useFormatDate';

// Utils and other
import { Link } from '@/i18n/routing';
import { routePath } from '@/utils/routes';
// TEMP-84-STUB: load the list with `myTemplates(archived: true)` once the API supports it
import { useArchivedTemplatesStub } from '../archivedTemplatesTempStub';
import styles from './archivedTemplates.module.scss';

const ArchivedTemplatesPage: React.FC = () => {
  const t = useTranslations('ArchivedTemplates');
  const Global = useTranslations('Global');
  const formatDate = useFormatDate();
  const archivedTemplates = useArchivedTemplatesStub();

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath('app.home')}>{Global('breadcrumbs.home')}</Link></Breadcrumb>
            <Breadcrumb><Link href={routePath('template.index')}>{Global('breadcrumbs.templates')}</Link></Breadcrumb>
            <Breadcrumb>{t('title')}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-template-archived"
      />

      <LayoutContainer>
        <ContentContainer>
          {archivedTemplates.length > 0 ? (
            <div className="template-list" role="list" aria-label={t('templateList')}>
              {archivedTemplates.map((template) => (
                <TemplateSelectListItem
                  key={template.id}
                  item={{
                    id: template.id,
                    title: template.name,
                    funder: template.ownerDisplayName,
                    link: routePath('template.show', { templateId: template.id }),
                    lastRevisedBy: template.archivedByName,
                    lastUpdated: formatDate(template.archivedAt),
                    publishStatus: t('status'),
                  }}
                  actionLabel={t('view')}
                />
              ))}
            </div>
          ) : (
            <p className={styles.empty}>{t('noArchivedTemplates')}</p>
          )}
        </ContentContainer>
      </LayoutContainer>
    </>
  );
};

export default ArchivedTemplatesPage;
