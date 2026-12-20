import type { TableCell, TableColumn } from '@domain/models/document-ast';
import { theme } from '@shared/constants/theme';
import type { DrawCommand } from '@infrastructure/exporters/pdf/layout/draw-commands';
import type { FlowUnit } from '@infrastructure/exporters/pdf/layout/flow';
import {
  baseTextStyle,
  inlinePieces,
} from '@infrastructure/exporters/pdf/layout/inline-pieces';
import {
  type BlockContext,
  type LayoutEnvironment,
  pieceFrame,
  wrapPieces,
} from '@infrastructure/exporters/pdf/layout/layout-context';
import type { Line } from '@infrastructure/exporters/pdf/layout/line-breaker';
import {
  lineHeightOf,
  renderLine,
} from '@infrastructure/exporters/pdf/layout/line-renderer';
import { EMPTY_TABLE_CELL } from '@domain/constants/document';

export interface TableNode {
  readonly columns: readonly TableColumn[];
  readonly header: readonly TableCell[];
  readonly rows: readonly (readonly TableCell[])[];
}

interface Grid {
  readonly columns: readonly TableColumn[];
  readonly count: number;
  readonly columnWidth: number;
  readonly cellWidth: number;
}

const sumHeights = (lines: readonly Line[]): number =>
  lines.reduce((total, line) => total + lineHeightOf(line), 0);

const chunkLines = (
  lines: readonly Line[],
  limit: number,
): readonly (readonly Line[])[] => {
  const chunks: Line[][] = [];
  let current: Line[] = [];
  let height = 0;
  for (const line of lines) {
    const lineHeight = lineHeightOf(line);
    if (current.length > 0 && height + lineHeight > limit) {
      chunks.push(current);
      current = [];
      height = 0;
    }
    current.push(line);
    height += lineHeight;
  }
  chunks.push(current);
  return chunks;
};

const alignOffset = (
  column: TableColumn | undefined,
  available: number,
  lineWidth: number,
): number => {
  switch (column?.align) {
    case 'right':
      return available - lineWidth;
    case 'center':
      return (available - lineWidth) / 2;
    default:
      return 0;
  }
};

export class TableLayout {
  constructor(private readonly environment: LayoutEnvironment) {}

  layout(table: TableNode, context: BlockContext): readonly FlowUnit[] {
    const count = Math.max(
      table.columns.length,
      table.header.length,
      ...table.rows.map((row) => row.length),
      1,
    );
    const columnWidth = context.width / count;
    const grid: Grid = {
      columns: table.columns,
      count,
      columnWidth,
      cellWidth: columnWidth - 2 * theme.table.cellPaddingXPt,
    };
    const header = this.rowUnits(table.header, grid, context, true);
    const repeated = header[0];
    const rows = table.rows.flatMap((row) =>
      this.rowUnits(row, grid, context, false).map((unit) =>
        repeated === undefined ? unit : { ...unit, repeatHeader: repeated },
      ),
    );
    return [...header, ...rows];
  }

  private rowUnits(
    cells: readonly TableCell[],
    grid: Grid,
    context: BlockContext,
    isHeader: boolean,
  ): readonly FlowUnit[] {
    const paddingY = theme.table.cellPaddingYPt;
    const limit = this.environment.pageContentHeight - 2 * paddingY;
    const chunks = Array.from({ length: grid.count }, (_, column) =>
      chunkLines(
        this.cellLines(
          cells[column] ?? EMPTY_TABLE_CELL,
          grid,
          context,
          isHeader,
        ),
        limit,
      ),
    );
    const sliceCount = Math.max(...chunks.map((chunk) => chunk.length));
    return Array.from({ length: sliceCount }, (_, slice) =>
      this.sliceUnit(
        chunks.map((chunk) => chunk[slice] ?? []),
        grid,
        context,
        isHeader,
      ),
    );
  }

  private cellLines(
    cell: TableCell,
    grid: Grid,
    context: BlockContext,
    isHeader: boolean,
  ): readonly Line[] {
    const style = baseTextStyle(context.sizePt, { bold: isHeader });
    return wrapPieces(
      this.environment,
      inlinePieces(
        cell.children,
        style,
        pieceFrame(this.environment, grid.cellWidth, context.sizePt),
      ),
      grid.cellWidth,
      style,
    );
  }

  private sliceUnit(
    columns: readonly (readonly Line[])[],
    grid: Grid,
    context: BlockContext,
    isHeader: boolean,
  ): FlowUnit {
    const { cellPaddingXPt, cellPaddingYPt, borderWidthPt } = theme.table;
    const height = Math.max(...columns.map(sumHeights)) + 2 * cellPaddingYPt;
    const commands = columns.flatMap((lines, index): DrawCommand[] => {
      const cellX = context.x + index * grid.columnWidth;
      let top = cellPaddingYPt;
      const text = lines.flatMap((line) => {
        const x =
          cellX +
          cellPaddingXPt +
          alignOffset(grid.columns[index], grid.cellWidth, line.width);
        const drawn = renderLine(line, x, top, this.environment.measurer);
        top += lineHeightOf(line);
        return drawn;
      });
      return [
        {
          type: 'rect',
          x: cellX,
          y: 0,
          width: grid.columnWidth,
          height,
          ...(isHeader ? { fill: theme.colors.tableHeaderBackground } : {}),
          stroke: { color: theme.colors.border, widthPt: borderWidthPt },
        },
        ...text,
      ];
    });
    return {
      kind: 'content',
      height,
      commands,
      containers: context.containers,
      keepWithNext: isHeader,
    };
  }
}
