import { act, renderHook } from '@testing-library/react';
import {
  archiveTemplateStub,
  renameArchivedTemplateStub,
  unarchiveTemplateStub,
  useArchivedTemplatesStub,
} from '../archivedTemplatesTempStub';

const template = (id: number) => ({
  id,
  name: `Template ${id}`,
  ownerDisplayName: 'California Digital Library',
  archivedByName: 'Jane Admin',
});

describe('archivedTemplatesTempStub', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('archives a template, newest first, and returns the mutation result shape', async () => {
    const { result } = renderHook(() => useArchivedTemplatesStub());
    expect(result.current).toEqual([]);

    let response;
    await act(async () => {
      await archiveTemplateStub(template(1));
      response = await archiveTemplateStub(template(2));
    });

    expect(response).toEqual({
      data: { archiveTemplate: { id: 2, name: 'Template 2', errors: { general: null } } },
    });
    expect(result.current.map((archived) => archived.id)).toEqual([2, 1]);
    expect(result.current[0]).toEqual(expect.objectContaining({
      ...template(2),
      archivedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    }));
  });

  it('only keeps one entry when the same template is archived again', async () => {
    const { result } = renderHook(() => useArchivedTemplatesStub());
    await act(async () => {
      await archiveTemplateStub(template(1));
      await archiveTemplateStub(template(1));
    });
    expect(result.current).toHaveLength(1);
  });

  it('unarchives a template', async () => {
    const { result } = renderHook(() => useArchivedTemplatesStub());
    let response;
    await act(async () => {
      await archiveTemplateStub(template(1));
      await archiveTemplateStub(template(2));
      response = await unarchiveTemplateStub(1);
    });

    expect(response).toEqual({ data: { unarchiveTemplate: { id: 1, errors: { general: null } } } });
    expect(result.current.map((archived) => archived.id)).toEqual([2]);
  });

  it('renames an archived template and ignores templates that are not archived', async () => {
    const { result } = renderHook(() => useArchivedTemplatesStub());
    await act(async () => {
      await archiveTemplateStub(template(1));
    });
    const before = result.current;

    act(() => renameArchivedTemplateStub(5, 'Not archived'));
    expect(result.current).toBe(before);

    act(() => renameArchivedTemplateStub(1, 'Renamed'));
    expect(result.current[0].name).toBe('Renamed');
  });

  it('picks up changes made in another tab', () => {
    const { result } = renderHook(() => useArchivedTemplatesStub());
    act(() => {
      window.localStorage.setItem(
        'dmptool.archivedTemplatesStub',
        JSON.stringify([{ ...template(3), archivedAt: '2026-12-17T10:00:00.000Z' }])
      );
      window.dispatchEvent(new StorageEvent('storage'));
    });
    expect(result.current.map((archived) => archived.id)).toEqual([3]);
  });

  it('treats unreadable stored data as no archived templates', () => {
    window.localStorage.setItem('dmptool.archivedTemplatesStub', '{not json');
    const { result } = renderHook(() => useArchivedTemplatesStub());
    expect(result.current).toEqual([]);

    act(() => {
      window.localStorage.setItem('dmptool.archivedTemplatesStub', '{"id": 1}');
      window.dispatchEvent(new StorageEvent('storage'));
    });
    expect(result.current).toEqual([]);
  });
});
