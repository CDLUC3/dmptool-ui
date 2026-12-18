import {
  AddTemplateCustomizationDocument,
  CustomizableTemplatesDocument,
  TemplateCustomizationMigrationStatus,
  TemplateCustomizationStatus,
} from '@/generated/graphql';

type TemplateItem = {
  __typename: 'CustomizableTemplateSearchResult';
  customizationId: number | null;
  customizationIsDirty: boolean | null;
  customizationLastCustomized: string | null;
  customizationLastCustomizedById: number | null;
  customizationLastCustomizedByName: string | null;
  customizationMigrationStatus: TemplateCustomizationMigrationStatus | null;
  customizationStatus: TemplateCustomizationStatus | null;
  versionedTemplateDescription: string;
  versionedTemplateAffiliationId: string;
  versionedTemplateAffiliationName: string;
  versionedTemplateId: number;
  versionedTemplateName: string;
  versionedTemplateVersion: string;
  versionedTemplateBestPractice: boolean;
  versionedTemplateLastModified: string;
};

// A template the organization hasn't customized
export const templateItem = (overrides: Partial<TemplateItem>): TemplateItem => ({
  __typename: 'CustomizableTemplateSearchResult',
  customizationId: null,
  customizationIsDirty: null,
  customizationLastCustomized: null,
  customizationLastCustomizedById: null,
  customizationLastCustomizedByName: null,
  customizationMigrationStatus: null,
  customizationStatus: null,
  versionedTemplateDescription: 'A funder template',
  versionedTemplateAffiliationId: 'https://ror.org/021nxhr62',
  versionedTemplateAffiliationName: 'National Science Foundation',
  versionedTemplateId: 1,
  versionedTemplateName: 'Template',
  versionedTemplateVersion: 'v1',
  versionedTemplateBestPractice: false,
  versionedTemplateLastModified: '2025-12-01T00:00:00Z',
  ...overrides,
});

const customized = (
  overrides: Partial<TemplateItem> & Pick<TemplateItem, 'customizationId' | 'customizationStatus'>
): TemplateItem => templateItem({
  customizationIsDirty: false,
  customizationLastCustomizedById: 7,
  customizationLastCustomizedByName: 'Test User',
  customizationMigrationStatus: TemplateCustomizationMigrationStatus.Ok,
  ...overrides,
});

export const publishedItem = customized({
  customizationId: 14,
  customizationStatus: TemplateCustomizationStatus.Published,
  customizationLastCustomized: '2025-11-02T00:00:00Z',
  versionedTemplateId: 104,
  versionedTemplateName: 'NIH Data Management and Sharing Plan',
  versionedTemplateAffiliationName: 'National Institutes of Health',
});

export const unpublishedChangesItem = customized({
  customizationId: 13,
  customizationStatus: TemplateCustomizationStatus.Published,
  customizationIsDirty: true,
  customizationLastCustomized: '2026-03-10T00:00:00Z',
  versionedTemplateId: 103,
  versionedTemplateName: 'Department of Energy (DOE): Generic',
  versionedTemplateAffiliationName: 'United States Department of Energy',
});

export const draftItem = customized({
  customizationId: 12,
  customizationStatus: TemplateCustomizationStatus.Draft,
  customizationIsDirty: true,
  // As a timestamp, which the API also sends
  customizationLastCustomized: String(Date.parse('2026-05-25T00:00:00Z')),
  versionedTemplateId: 102,
  versionedTemplateName: 'NSF Generic DMSP Webform',
});

export const notCustomizedItems = [
  templateItem({ versionedTemplateId: 105, versionedTemplateName: 'Arctic Research Template' }),
  templateItem({ versionedTemplateId: 106, versionedTemplateName: 'Biological Sciences' }),
];

// Listed in the order the API sends them (by template id, newest first)
export const allItems = [
  ...notCustomizedItems.slice().reverse(),
  publishedItem,
  unpublishedChangesItem,
  draftItem,
];

export const templatesQueryMock = (
  items: TemplateItem[],
  { cursor, nextCursor = null }: { cursor?: string; nextCursor?: string | null } = {}
) => ({
  request: {
    query: CustomizableTemplatesDocument,
    variables: {
      paginationOptions: { type: 'CURSOR', limit: 100, ...(cursor ? { cursor } : {}) },
    },
  },
  result: {
    data: {
      customizableTemplates: {
        __typename: 'CustomizableTemplateSearchResults',
        items,
        nextCursor,
        totalCount: items.length,
        limit: 100,
      },
    },
  },
});

export const templatesErrorMock = {
  request: {
    query: CustomizableTemplatesDocument,
    variables: { paginationOptions: { type: 'CURSOR', limit: 100 } },
  },
  error: new Error('Network error'),
};

export const mocks = [templatesQueryMock(allItems)];

export const addCustomizationMock = (
  versionedTemplateId: number,
  addTemplateCustomization: Record<string, unknown>,
  extra: { delay?: number } = {}
) => ({
  request: {
    query: AddTemplateCustomizationDocument,
    variables: {
      input: { versionedTemplateId, status: TemplateCustomizationStatus.Draft },
    },
  },
  ...extra,
  result: { data: { addTemplateCustomization } },
});

export const addCustomizationErrorMock = (versionedTemplateId: number, extra: { delay?: number } = {}) => ({
  request: {
    query: AddTemplateCustomizationDocument,
    variables: {
      input: { versionedTemplateId, status: TemplateCustomizationStatus.Draft },
    },
  },
  ...extra,
  error: new Error('Network error during mutation'),
});

export const addedCustomization = (customizationId: number | null, versionedTemplateId: number) => ({
  __typename: 'TemplateCustomizationOverview',
  customizationId,
  customizationIsDirty: false,
  customizationMigrationStatus: 'OK',
  customizationStatus: 'DRAFT',
  versionedTemplateAffiliationId: 'https://ror.org/021nxhr62',
  versionedTemplateId,
  errors: { __typename: 'TemplateCustomizationErrors', general: null },
});
