import type { PageSizeId } from '@domain/models/export-options';
import { mmToPt } from '@shared/theme/units';
import { PAGE_MARGIN_MM, PAGE_SIZES } from '@shared/constants/page-sizes';

export interface PageSize {
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface ContentArea {
  readonly widthPt: number;
  readonly heightPt: number;
}

export const contentArea = (pageSize: PageSizeId): ContentArea => {
  const page = PAGE_SIZES[pageSize];
  return {
    widthPt: mmToPt(page.widthMm - 2 * PAGE_MARGIN_MM),
    heightPt: mmToPt(page.heightMm - 2 * PAGE_MARGIN_MM),
  };
};
