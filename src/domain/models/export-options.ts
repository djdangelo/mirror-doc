export const EXPORT_FORMATS = ['docx', 'pdf'] as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const PAGE_SIZE_IDS = ['a4', 'letter', 'legal'] as const;

export type PageSizeId = (typeof PAGE_SIZE_IDS)[number];

export const FONT_FAMILY_IDS = [
  'liberation-sans',
  'liberation-serif',
  'roboto',
  'open-sans',
  'lato',
  'merriweather',
] as const;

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
