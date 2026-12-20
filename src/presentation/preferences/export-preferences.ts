import type { PreferenceStore } from '../../domain/contracts/preference-store';
import {
  type ExportOptions,
  isExportFormat,
  isFontFamilyId,
  isPageSizeId,
} from '../../domain/models/export-options';
import { DEFAULT_FONT_FAMILY } from '../../shared/theme/font-catalog';
import { DEFAULT_PAGE_SIZE } from '../../shared/theme/page-sizes';

const KEYS = {
  format: 'mirror-doc.format',
  pageSize: 'mirror-doc.page-size',
  fontFamily: 'mirror-doc.font-family',
} as const;

const DEFAULT_OPTIONS: ExportOptions = {
  format: 'pdf',
  pageSize: DEFAULT_PAGE_SIZE,
  fontFamily: DEFAULT_FONT_FAMILY,
};

const readValid = <T extends string>(
  store: PreferenceStore,
  key: string,
  isValid: (candidate: string) => candidate is T,
  fallback: T,
): T => {
  const stored = store.read(key);
  return stored !== undefined && isValid(stored) ? stored : fallback;
};

export const loadExportOptions = (store: PreferenceStore): ExportOptions => ({
  format: readValid(store, KEYS.format, isExportFormat, DEFAULT_OPTIONS.format),
  pageSize: readValid(
    store,
    KEYS.pageSize,
    isPageSizeId,
    DEFAULT_OPTIONS.pageSize,
  ),
  fontFamily: readValid(
    store,
    KEYS.fontFamily,
    isFontFamilyId,
    DEFAULT_OPTIONS.fontFamily,
  ),
});

export const saveExportOptions = (
  store: PreferenceStore,
  options: ExportOptions,
): void => {
  store.write(KEYS.format, options.format);
  store.write(KEYS.pageSize, options.pageSize);
  store.write(KEYS.fontFamily, options.fontFamily);
};
