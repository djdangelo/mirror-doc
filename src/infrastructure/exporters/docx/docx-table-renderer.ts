import {
  AlignmentType,
  BorderStyle,
  type IBorderOptions,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  WidthType,
} from 'docx';
import type {
  TableCell as TableCellNode,
  TableColumn,
  TextAlignment,
} from '../../../domain/models/document-ast';
import { theme } from '../../../shared/theme/tokens';
import type { DocxInlineRenderer } from './docx-inline-renderer';
import { borderEighths, docxColor, twips } from './docx-units';

export interface TableNode {
  readonly columns: readonly TableColumn[];
  readonly header: readonly TableCellNode[];
  readonly rows: readonly (readonly TableCellNode[])[];
}

const ALIGNMENTS = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
} as const satisfies Record<TextAlignment, string>;

const EMPTY_CELL: TableCellNode = { children: [] };

const gridLine = (): IBorderOptions => ({
  style: BorderStyle.SINGLE,
  size: borderEighths(theme.table.borderWidthPt),
  color: docxColor(theme.colors.border),
});

interface RowFrame {
  readonly columnWidthPt: number;
  readonly sizePt: number;
  readonly isHeader: boolean;
}

export class DocxTableRenderer {
  constructor(private readonly inlines: DocxInlineRenderer) {}

  render(
    table: TableNode,
    indentPt: number,
    widthPt: number,
    sizePt: number,
  ): Table {
    const columnCount = Math.max(
      table.columns.length,
      table.header.length,
      ...table.rows.map((row) => row.length),
      1,
    );
    const columnWidthPt = widthPt / columnCount;
    const row = (cells: readonly TableCellNode[], isHeader: boolean) =>
      this.row(table.columns, cells, columnCount, {
        columnWidthPt,
        sizePt,
        isHeader,
      });
    return new Table({
      width: { size: twips(widthPt), type: WidthType.DXA },
      columnWidths: Array.from({ length: columnCount }, () =>
        twips(columnWidthPt),
      ),
      indent: { size: twips(indentPt), type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      borders: {
        top: gridLine(),
        right: gridLine(),
        bottom: gridLine(),
        left: gridLine(),
        insideHorizontal: gridLine(),
        insideVertical: gridLine(),
      },
      rows: [
        row(table.header, true),
        ...table.rows.map((cells) => row(cells, false)),
      ],
    });
  }

  private row(
    columns: readonly TableColumn[],
    cells: readonly TableCellNode[],
    columnCount: number,
    frame: RowFrame,
  ): TableRow {
    return new TableRow({
      ...(frame.isHeader ? { tableHeader: true, cantSplit: true } : {}),
      children: Array.from({ length: columnCount }, (_, index) =>
        this.cell(cells[index] ?? EMPTY_CELL, columns[index], frame),
      ),
    });
  }

  private cell(
    cell: TableCellNode,
    column: TableColumn | undefined,
    frame: RowFrame,
  ): TableCell {
    const { cellPaddingXPt, cellPaddingYPt } = theme.table;
    const align = column?.align;
    return new TableCell({
      width: { size: twips(frame.columnWidthPt), type: WidthType.DXA },
      margins: {
        top: twips(cellPaddingYPt),
        bottom: twips(cellPaddingYPt),
        left: twips(cellPaddingXPt),
        right: twips(cellPaddingXPt),
      },
      ...(frame.isHeader
        ? {
            shading: {
              type: ShadingType.CLEAR,
              fill: docxColor(theme.colors.tableHeaderBackground),
            },
          }
        : {}),
      children: [
        new Paragraph({
          ...(align === undefined ? {} : { alignment: ALIGNMENTS[align] }),
          children: [
            ...this.inlines.render(cell.children, {
              sizePt: frame.sizePt,
              maxImageWidthPt: frame.columnWidthPt - 2 * cellPaddingXPt,
              bold: frame.isHeader,
            }),
          ],
        }),
      ],
    });
  }
}
