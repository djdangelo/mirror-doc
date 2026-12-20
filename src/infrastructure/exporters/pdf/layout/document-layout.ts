import type { ResolvedImage } from '../../../../domain/contracts/image-resolver';
import type { DocumentModel } from '../../../../domain/models/document-ast';
import type { PageSizeId } from '../../../../domain/models/export-options';
import {
  PAGE_MARGIN_MM,
  PAGE_SIZES,
  contentArea,
} from '../../../../shared/theme/page-sizes';
import { theme } from '../../../../shared/theme/tokens';
import { mmToPt } from '../../../../shared/theme/units';
import { BlockLayout } from './block-layout';
import { IdSequence } from './flow';
import { footnoteUnits } from './footnote-layout';
import type { BlockContext } from './layout-context';
import { type LaidOutPage, paginate } from './paginator';
import type { TextMeasurer } from './text-measurer';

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
