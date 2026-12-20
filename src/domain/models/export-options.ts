import {
  EXPORT_FORMATS,
  PAGE_SIZE_IDS,
  FONT_FAMILY_IDS,
} from '@domain/constants/export-options';

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export type PageSizeId = (typeof PAGE_SIZE_IDS)[number];

export type FontFamilyId = (typeof FONT_FAMILY_IDS)[number];

export interface ExportOptions {
  readonly format: ExportFormat;
  readonly pageSize: PageSizeId;
  readonly fontFamily: FontFamilyId;
}

const includes = <T extends string>(
  values: readonly T[],
  candidate: string,
): candidate is T => values.some((value) => value === candidate);

export const isExportFormat = (candidate: string): candidate is ExportFormat =>
  includes(EXPORT_FORMATS, candidate);

export const isPageSizeId = (candidate: string): candidate is PageSizeId =>
  includes(PAGE_SIZE_IDS, candidate);

export const isFontFamilyId = (candidate: string): candidate is FontFamilyId =>
  includes(FONT_FAMILY_IDS, candidate);
