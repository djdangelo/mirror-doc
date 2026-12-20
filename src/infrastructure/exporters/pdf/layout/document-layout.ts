import type { ResolvedImage } from '@domain/contracts/image-resolver';
import type { DocumentModel } from '@domain/models/document-ast';
import type { PageSizeId } from '@domain/models/export-options';
import { contentArea } from '@shared/theme/page-sizes';
import { PAGE_MARGIN_MM, PAGE_SIZES } from '@shared/constants/page-sizes';
import { theme } from '@shared/constants/theme';
import { mmToPt } from '@shared/theme/units';
import { BlockLayout } from '@infrastructure/exporters/pdf/layout/block-layout';
import { IdSequence } from '@infrastructure/exporters/pdf/layout/flow';
import { footnoteUnits } from '@infrastructure/exporters/pdf/layout/footnote-layout';
import type { BlockContext } from '@infrastructure/exporters/pdf/layout/layout-context';
import {
  type LaidOutPage,
  paginate,
} from '@infrastructure/exporters/pdf/layout/paginator';
import type { TextMeasurer } from '@infrastructure/exporters/pdf/layout/text-measurer';

export interface PdfLayout {
  readonly widthPt: number;
  readonly heightPt: number;
  readonly pages: readonly LaidOutPage[];
}

export interface LayoutRequest {
  readonly document: DocumentModel;
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly pageSize: PageSizeId;
  readonly measurer: TextMeasurer;
}

export const layoutDocument = (request: LayoutRequest): PdfLayout => {
  const page = PAGE_SIZES[request.pageSize];
  const area = contentArea(request.pageSize);
  const margin = mmToPt(PAGE_MARGIN_MM);
  const blocks = new BlockLayout({
    measurer: request.measurer,
    images: request.images,
    pageContentHeight: area.heightPt,
    ids: new IdSequence(),
  });
  const root: BlockContext = {
    x: margin,
    width: area.widthPt,
    depth: 0,
    listDepth: 0,
    inListItem: false,
    sizePt: theme.typography.bodySizePt,
    containers: [],
  };
  const units = [
    ...blocks.layoutBlocks(request.document.blocks, root, 0),
    ...footnoteUnits(request.document.footnotes, blocks, root),
  ];
  return {
    widthPt: mmToPt(page.widthMm),
    heightPt: mmToPt(page.heightMm),
    pages: paginate(units, { top: margin, height: area.heightPt }),
  };
};
