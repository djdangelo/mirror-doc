import { Document } from 'docx';
import type { ExportInput } from '../../../domain/contracts/document-exporter';
import {
  PAGE_MARGIN_MM,
  PAGE_SIZES,
  contentArea,
} from '../../../shared/theme/page-sizes';
import { theme } from '../../../shared/theme/tokens';
import { mmToPt } from '../../../shared/theme/units';
import { DocxBlockRenderer } from './docx-block-renderer';
import { endingWithParagraph } from './docx-box';
import { embeddedFonts, fontCovering } from './docx-fonts';
import { footnoteSection } from './docx-footnotes';
import { DocxInlineRenderer } from './docx-inline-renderer';
import { DocxListNumbering } from './docx-list-numbering';
import { documentStyles } from './docx-styles';
import { DocxTableRenderer } from './docx-table-renderer';
import { twips } from './docx-units';

const pageProperties = (input: ExportInput) => {
  const page = PAGE_SIZES[input.options.pageSize];
  const margin = twips(mmToPt(PAGE_MARGIN_MM));
  return {
    size: {
      width: twips(mmToPt(page.widthMm)),
      height: twips(mmToPt(page.heightMm)),
    },
    margin: { top: margin, right: margin, bottom: margin, left: margin },
  };
};

export const buildDocxDocument = (input: ExportInput): Document => {
  const { document, fonts, images } = input;
  const area = contentArea(input.options.pageSize);
  const inlines = new DocxInlineRenderer({
    fonts,
    images,
    maxImageHeightPt: area.heightPt,
  });
  const blocks = new DocxBlockRenderer(
    inlines,
    new DocxTableRenderer(inlines),
    new DocxListNumbering((glyph) => fontCovering(fonts, glyph)),
    fonts,
  );
  const body = blocks.renderBlocks(
    document.blocks,
    {
      depth: 0,
      listDepth: 0,
      inListItem: false,
      indentPt: 0,
      boxWidthPt: area.widthPt,
      sizePt: theme.typography.bodySizePt,
    },
    0,
  );
  return new Document({
    creator: '',
    lastModifiedBy: '',
    ...(document.title === undefined ? {} : { title: document.title }),
    fonts: embeddedFonts(fonts),
    styles: documentStyles(fonts),
    sections: [
      {
        properties: { page: pageProperties(input) },
        children: [
          ...endingWithParagraph([
            ...body,
            ...footnoteSection(document.footnotes, blocks, area.widthPt),
          ]),
        ],
      },
    ],
  });
};
