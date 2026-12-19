import { describe, expect, it } from 'vitest';
import {
  FONT_FAMILY_IDS,
  PAGE_SIZE_IDS,
  isExportFormat,
  isFontFamilyId,
  isPageSizeId,
} from '../../../src/domain/models/export-options';

describe('export option guards', () => {
  it('accepts every catalog id', () => {
    expect(PAGE_SIZE_IDS.every(isPageSizeId)).toBe(true);
    expect(FONT_FAMILY_IDS.every(isFontFamilyId)).toBe(true);
    expect(isExportFormat('docx')).toBe(true);
    expect(isExportFormat('pdf')).toBe(true);
  });

  it('rejects unknown values', () => {
    expect(isPageSizeId('a3')).toBe(false);
    expect(isFontFamilyId('comic-sans')).toBe(false);
    expect(isExportFormat('odt')).toBe(false);
    expect(isExportFormat('')).toBe(false);
  });
});
