import type { PageSizeId } from '@domain/models/export-options';
import type { PageSize } from '@shared/theme/page-sizes';

export const DEFAULT_PAGE_SIZE: PageSizeId = 'a4';

export const PAGE_MARGIN_MM = 25.4;

export const PAGE_SIZES: Readonly<Record<PageSizeId, PageSize>> = {
  a4: { widthMm: 210, heightMm: 297 },
  letter: { widthMm: 215.9, heightMm: 279.4 },
  legal: { widthMm: 215.9, heightMm: 355.6 },
};
