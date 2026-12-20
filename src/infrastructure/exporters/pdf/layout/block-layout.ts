import type {
  BlockNode,
  InlineNode,
  ListItemNode,
} from '@domain/models/document-ast';
import { gapBetweenBlocks } from '@shared/theme/block-spacing';
import { codeLines } from '@shared/theme/code-text';
import { bulletShapeForDepth, inlineCodeSizePt } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import {
  type FlowUnit,
  gapUnit,
  padUnits,
  withCommands,
} from '@infrastructure/exporters/pdf/layout/flow';
import {
  baseTextStyle,
  inlinePieces,
  textPieces,
} from '@infrastructure/exporters/pdf/layout/inline-pieces';
import {
  type BlockContext,
  type LayoutEnvironment,
  isNestable,
  lineUnits,
  pieceFrame,
  wrapPieces,
} from '@infrastructure/exporters/pdf/layout/layout-context';
import {
  type ListMarker,
  markerCommands,
} from '@infrastructure/exporters/pdf/layout/list-markers';
import { TableLayout } from '@infrastructure/exporters/pdf/layout/table-layout';

type BlockOf<T extends BlockNode['type']> = Extract<BlockNode, { type: T }>;

export class BlockLayout {
  private readonly tables: TableLayout;

  constructor(private readonly environment: LayoutEnvironment) {
    this.tables = new TableLayout(environment);
  }

  layoutBlocks(
    blocks: readonly BlockNode[],
    context: BlockContext,
    trailingGapPt: number,
  ): readonly FlowUnit[] {
    const lastIndex = blocks.length - 1;
    return blocks.flatMap((block, index) => [
      ...this.layoutBlock(block, context),
      ...(block.type === 'thematicBreak'
        ? []
        : gapUnit(
            index === lastIndex
              ? trailingGapPt
              : gapBetweenBlocks(block, blocks[index + 1], context.inListItem),
            context.containers,
          )),
    ]);
  }

  paragraph(
    children: readonly InlineNode[],
    context: BlockContext,
  ): readonly FlowUnit[] {
    const style = baseTextStyle(context.sizePt);
    const pieces = inlinePieces(
      children,
      style,
      pieceFrame(this.environment, context.width, context.sizePt),
    );
    return lineUnits(
      this.environment,
      wrapPieces(this.environment, pieces, context.width, style),
      context,
    );
  }

  private layoutBlock(
    block: BlockNode,
    context: BlockContext,
  ): readonly FlowUnit[] {
    switch (block.type) {
      case 'heading':
        return this.heading(block, context);
      case 'paragraph':
        return this.paragraph(block.children, context);
      case 'blockquote':
        return this.blockquote(block, context);
      case 'codeBlock':
        return this.codeBlock(block, context);
      case 'list':
        return this.list(block, context);
      case 'table':
        return this.tables.layout(block, context);
      case 'thematicBreak':
        return [this.thematicBreak(context)];
    }
  }

  private heading(
    block: BlockOf<'heading'>,
    context: BlockContext,
  ): readonly FlowUnit[] {
    const heading = theme.headings[block.level];
    const style = baseTextStyle(heading.sizePt, {
      bold: true,
      color: heading.color,
    });
    const lines = wrapPieces(
      this.environment,
      inlinePieces(
        block.children,
        style,
        pieceFrame(this.environment, context.width, heading.sizePt),
      ),
      context.width,
      style,
    );
    const rule = theme.headingRule;
    const ruleUnit: FlowUnit = {
      kind: 'content',
      height: rule.gapPt + rule.thicknessPt,
      commands: [
        {
          type: 'rect',
          x: context.x,
          y: rule.gapPt,
          width: context.width,
          height: rule.thicknessPt,
          fill: theme.colors.border,
        },
      ],
      containers: context.containers,
      keepWithNext: true,
    };
    return [
      ...gapUnit(heading.spaceBeforePt, context.containers),
      ...lineUnits(this.environment, lines, context, true),
      ...(heading.ruleBelow ? [ruleUnit] : []),
    ];
  }

  private blockquote(
    block: BlockOf<'blockquote'>,
    context: BlockContext,
  ): readonly FlowUnit[] {
    const inner = { ...context, depth: context.depth + 1, inListItem: false };
    if (!isNestable(context)) {
      return this.layoutBlocks(block.children, inner, 0);
    }
    const { barWidthPt, gapPt } = theme.blockquote;
    const offset = barWidthPt + gapPt;
    return this.layoutBlocks(
      block.children,
      {
        ...inner,
        x: context.x + offset,
        width: context.width - offset,
        containers: [
          ...context.containers,
          {
            type: 'bar',
            id: this.environment.ids.next(),
            x: context.x,
            width: barWidthPt,
            color: theme.colors.border,
          },
        ],
      },
      0,
    );
  }

  private codeBlock(
    block: BlockOf<'codeBlock'>,
    context: BlockContext,
  ): readonly FlowUnit[] {
    const { paddingPt, borderWidthPt } = theme.codeBlock;
    const inner: BlockContext = {
      ...context,
      x: context.x + paddingPt,
      width: context.width - 2 * paddingPt,
      containers: [
        ...context.containers,
        {
          type: 'box',
          id: this.environment.ids.next(),
          x: context.x,
          width: context.width,
          fill: theme.colors.codeBackground,
          stroke: { color: theme.colors.border, widthPt: borderWidthPt },
        },
      ],
    };
    const style = baseTextStyle(inlineCodeSizePt(context.sizePt), {
      role: 'mono',
    });
    const units = codeLines(block.code).flatMap((line) =>
      lineUnits(
        this.environment,
        wrapPieces(
          this.environment,
          textPieces(line, style),
          inner.width,
          style,
          true,
        ),
        inner,
      ),
    );
    return padUnits(units, paddingPt, paddingPt);
  }

  private list(
    block: BlockOf<'list'>,
    context: BlockContext,
  ): readonly FlowUnit[] {
    const indent = isNestable(context) ? theme.list.indentPt : 0;
    const itemContext: BlockContext = {
      ...context,
      x: context.x + indent,
      width: context.width - indent,
      depth: context.depth + 1,
      listDepth: context.listDepth + 1,
      inListItem: true,
    };
    const start = block.startIndex ?? 1;
    const shape = bulletShapeForDepth(context.listDepth);
    const lastIndex = block.items.length - 1;
    return block.items.flatMap((item, index) =>
      this.listItem(
        item,
        itemContext,
        this.markerFor(item, block.ordered, start + index, shape),
        index === lastIndex ? 0 : theme.list.itemGapPt,
      ),
    );
  }

  private markerFor(
    item: ListItemNode,
    ordered: boolean,
    value: number,
    shape: ReturnType<typeof bulletShapeForDepth>,
  ): ListMarker {
    if (item.checked !== undefined) {
      return { type: 'checkbox', checked: item.checked };
    }
    return ordered ? { type: 'number', value } : { type: 'bullet', shape };
  }

  private listItem(
    item: ListItemNode,
    context: BlockContext,
    marker: ListMarker,
    trailingGapPt: number,
  ): readonly FlowUnit[] {
    const laidOut = this.layoutBlocks(item.children, context, trailingGapPt);
    const units = laidOut.some((unit) => unit.kind === 'content')
      ? laidOut
      : [...this.paragraph([], context), ...laidOut];
    const target = units.findIndex(
      (unit) => unit.kind === 'content' && unit.baseline !== undefined,
    );
    const anchor = units[target];
    if (anchor?.baseline === undefined) {
      return units;
    }
    const commands = markerCommands(
      marker,
      {
        contentX: context.x,
        baseline: anchor.baseline,
        sizePt: context.sizePt,
      },
      this.environment.measurer,
    );
    return units.map((unit, index) =>
      index === target ? withCommands(unit, commands) : unit,
    );
  }

  private thematicBreak(context: BlockContext): FlowUnit {
    const { thicknessPt, spaceAroundPt } = theme.thematicBreak;
    return {
      kind: 'content',
      height: 2 * spaceAroundPt + thicknessPt,
      commands: [
        {
          type: 'rect',
          x: context.x,
          y: spaceAroundPt,
          width: context.width,
          height: thicknessPt,
          fill: theme.colors.border,
        },
      ],
      containers: context.containers,
      keepWithNext: false,
    };
  }
}
