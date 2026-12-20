import type { PreferenceStore } from '@domain/contracts/preference-store';
import {
  type ExportOptions,
  isExportFormat,
  isFontFamilyId,
  isPageSizeId,
} from '@domain/models/export-options';
import {
  EXPORT_PREFERENCE_KEYS,
  DEFAULT_EXPORT_OPTIONS,
} from '@presentation/constants/preferences';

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
  format: readValid(
    store,
    EXPORT_PREFERENCE_KEYS.format,
    isExportFormat,
    DEFAULT_EXPORT_OPTIONS.format,
  ),
  pageSize: readValid(
    store,
    EXPORT_PREFERENCE_KEYS.pageSize,
    isPageSizeId,
    DEFAULT_EXPORT_OPTIONS.pageSize,
  ),
  fontFamily: readValid(
    store,
    EXPORT_PREFERENCE_KEYS.fontFamily,
    isFontFamilyId,
    DEFAULT_EXPORT_OPTIONS.fontFamily,
  ),
});

export const saveExportOptions = (
  store: PreferenceStore,
  options: ExportOptions,
): void => {
  store.write(EXPORT_PREFERENCE_KEYS.format, options.format);
  store.write(EXPORT_PREFERENCE_KEYS.pageSize, options.pageSize);
  store.write(EXPORT_PREFERENCE_KEYS.fontFamily, options.fontFamily);
};
