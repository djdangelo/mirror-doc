import {
  BorderStyle,
  type IBorderOptions,
  LineRuleType,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  WidthType,
} from 'docx';
import type { HexColor } from '@shared/theme/tokens';
import {
  borderEighths,
  docxColor,
  twips,
} from '@infrastructure/exporters/docx/docx-units';
import { CELL_END_SPACER_PT, NO_BORDER } from '@infrastructure/constants/docx';

export type BlockElement = Paragraph | Table;

export interface BoxEdges {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface BoxBorder {
  readonly widthPt: number;
  readonly color: HexColor;
  readonly sides: readonly (keyof BoxEdges)[];
}

export interface BoxOptions {
  readonly indentPt: number;
  readonly widthPt: number;
  readonly paddingPt: BoxEdges;
  readonly border: BoxBorder;
  readonly background?: HexColor;
  readonly children: readonly BlockElement[];
}

export const spacerParagraph = (heightPt: number): Paragraph =>
  new Paragraph({
    spacing: {
      before: 0,
      after: 0,
      line: Math.max(1, twips(heightPt)),
      lineRule: LineRuleType.EXACT,
    },
  });

export const endingWithParagraph = (
  elements: readonly BlockElement[],
): readonly BlockElement[] =>
  elements.at(-1) instanceof Paragraph
    ? elements
    : [...elements, spacerParagraph(CELL_END_SPACER_PT)];

const cellBorders = (border: BoxBorder) => {
  const line: IBorderOptions = {
    style: BorderStyle.SINGLE,
    size: borderEighths(border.widthPt),
    color: docxColor(border.color),
  };
  const side = (name: keyof BoxEdges): IBorderOptions =>
    border.sides.includes(name) ? line : NO_BORDER;
  return {
    top: side('top'),
    right: side('right'),
    bottom: side('bottom'),
    left: side('left'),
  };
};

export const boxTable = (options: BoxOptions): Table => {
  const width = twips(options.widthPt);
  return new Table({
    width: { size: width, type: WidthType.DXA },
    columnWidths: [width],
    indent: { size: twips(options.indentPt), type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: NO_BORDER,
      right: NO_BORDER,
      bottom: NO_BORDER,
      left: NO_BORDER,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: width, type: WidthType.DXA },
            margins: {
              top: twips(options.paddingPt.top),
              right: twips(options.paddingPt.right),
              bottom: twips(options.paddingPt.bottom),
              left: twips(options.paddingPt.left),
            },
            borders: cellBorders(options.border),
            ...(options.background === undefined
              ? {}
              : {
                  shading: {
                    type: ShadingType.CLEAR,
                    fill: docxColor(options.background),
                  },
                }),
            children: [...endingWithParagraph(options.children)],
          }),
        ],
      }),
    ],
  });
};
