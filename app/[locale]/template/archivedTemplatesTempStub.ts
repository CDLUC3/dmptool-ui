/**
 * TEMPORARY FAKE DATA (#84). Delete this file once the #84 backend gaps ticket is fixed.
 *
 * The API has no archived state for templates: `archiveTemplate` unpublishes a template that plans use and
 * deletes one that no plan uses, there's no `unarchiveTemplate`, and `myTemplates` can't filter by archived.
 * So archiving and unarchiving are faked here and kept in this browser's localStorage. Nothing is saved to the API,
 * and other browsers and users don't see the change.
 * Everything that uses this file is marked TEMP-84-STUB. To remove it:
 *   1. Select `isArchived` on `template` and `myTemplates.items`, add an `archived` argument to the Templates query,
 *      add an UnarchiveTemplate mutation, and run `npm run generate`.
 *   2. In [templateId]/page.tsx, read `template.isArchived`, and replace `archiveTemplateStub` and
 *      `unarchiveTemplateStub` with `useMutation(ArchiveTemplateDocument)` and `useMutation(UnarchiveTemplateDocument)`.
 *   3. In page.tsx, drop the archived filtering and read the archived count from the API.
 *   4. In archived/page.tsx, load the list with `myTemplates(archived: true)`.
 *   5. Delete this file, its spec, and the mocks of it in the page specs.
 */
import { useSyncExternalStore } from "react";

export interface ArchivedTemplateStub {
  id: number;
  name: string;
  ownerDisplayName: string | null;
  archivedByName: string | null;
  archivedAt: string;
}

const STORAGE_KEY = "dmptool.archivedTemplatesStub";
const CHANGE_EVENT = "archived-templates-stub-change";
const NO_TEMPLATES: ArchivedTemplateStub[] = [];

let cachedRaw: string | null = null;
let cachedTemplates: ArchivedTemplateStub[] = NO_TEMPLATES;

const parse = (raw: string | null): ArchivedTemplateStub[] => {
  if (!raw) return NO_TEMPLATES;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : NO_TEMPLATES;
  } catch {
    return NO_TEMPLATES;
  }
};

// useSyncExternalStore needs the same array back until the stored value changes
const getSnapshot = (): ArchivedTemplateStub[] => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedTemplates = parse(raw);
  }
  return cachedTemplates;
};

const getServerSnapshot = (): ArchivedTemplateStub[] => NO_TEMPLATES;

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const save = (templates: ArchivedTemplateStub[]) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

// Newest first
export const useArchivedTemplatesStub = (): ArchivedTemplateStub[] =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

// Same result shape as the ArchiveTemplate mutation, but nothing is sent to the API
export const archiveTemplateStub = async (template: Omit<ArchivedTemplateStub, "archivedAt">) => {
  save([
    { ...template, archivedAt: new Date().toISOString() },
    ...getSnapshot().filter((archived) => archived.id !== template.id),
  ]);
  return {
    data: {
      archiveTemplate: { id: template.id, name: template.name, errors: { general: null as string | null } },
    },
  };
};

export const unarchiveTemplateStub = async (templateId: number) => {
  save(getSnapshot().filter((archived) => archived.id !== templateId));
  return {
    data: {
      unarchiveTemplate: { id: templateId, errors: { general: null as string | null } },
    },
  };
};

export const renameArchivedTemplateStub = (templateId: number, name: string) => {
  const templates = getSnapshot();
  if (templates.some((archived) => archived.id === templateId)) {
    save(templates.map((archived) => (archived.id === templateId ? { ...archived, name } : archived)));
  }
};
