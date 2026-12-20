import { describe, expect, it } from 'vitest';
import {
  loadExportOptions,
  saveExportOptions,
} from '@presentation/preferences/export-preferences';
import { MemoryPreferences } from '@tests/presentation/memory-preferences';

describe('export preferences', () => {
  it('defaults to PDF, A4 and Liberation Sans', () => {
    expect(loadExportOptions(new MemoryPreferences())).toEqual({
      format: 'pdf',
      pageSize: 'a4',
      fontFamily: 'liberation-sans',
    });
  });

  it('restores saved options and replaces invalid values with defaults', () => {
    const preferences = new MemoryPreferences();
    saveExportOptions(preferences, {
      format: 'docx',
      pageSize: 'legal',
      fontFamily: 'merriweather',
    });
    expect(loadExportOptions(preferences)).toEqual({
      format: 'docx',
      pageSize: 'legal',
      fontFamily: 'merriweather',
    });

    preferences.write('mirror-doc.page-size', 'a3');
    expect(loadExportOptions(preferences).pageSize).toBe('a4');
  });
});
