import type { PageSizeId } from '../../domain/models/export-options';
import { mmToPt } from './units';

export interface PageSize {
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface ContentArea {
  readonly widthPt: number;
  readonly heightPt: number;
}

export const DEFAULT_PAGE_SIZE: PageSizeId = 'a4';

export const PAGE_MARGIN_MM = 25.4;

export const PAGE_SIZES: Readonly<Record<PageSizeId, PageSize>> = {
  a4: { widthMm: 210, heightMm: 297 },
  letter: { widthMm: 215.9, heightMm: 279.4 },
  legal: { widthMm: 215.9, heightMm: 355.6 },
};

export const contentArea = (pageSize: PageSizeId): ContentArea => {
  const page = PAGE_SIZES[pageSize];
  return {
    widthPt: mmToPt(page.widthMm - 2 * PAGE_MARGIN_MM),
    heightPt: mmToPt(page.heightMm - 2 * PAGE_MARGIN_MM),
  };
};
