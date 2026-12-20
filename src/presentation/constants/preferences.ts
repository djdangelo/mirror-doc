import type { ExportOptions } from '@domain/models/export-options';
import { DEFAULT_FONT_FAMILY } from '@shared/constants/font-catalog';
import { DEFAULT_PAGE_SIZE } from '@shared/constants/page-sizes';

export const LANGUAGE_PREFERENCE_KEY = 'mirror-doc.language';

export const EXPORT_PREFERENCE_KEYS = {
  format: 'mirror-doc.format',
  pageSize: 'mirror-doc.page-size',
  fontFamily: 'mirror-doc.font-family',
} as const;

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'pdf',
  pageSize: DEFAULT_PAGE_SIZE,
  fontFamily: DEFAULT_FONT_FAMILY,
};
