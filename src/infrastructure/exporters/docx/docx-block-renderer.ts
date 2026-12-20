import {
  BorderStyle,
  CheckBox,
  HeadingLevel as DocxHeadingLevel,
  LineRuleType,
  type NumberingDefinition,
  Paragraph,
  type ParagraphChild,
  Tab,
  type Table,
  TextRun,
} from 'docx';
import type { FontSet } from '../../../domain/contracts/font-provider';
import type {
  BlockNode,
  HeadingLevel,
  InlineNode,
  ListItemNode,
} from '../../../domain/models/document-ast';
import { codeLines } from '../../../shared/theme/code-text';
import {
  bulletShapeForDepth,
  inlineCodeSizePt,
  theme,
} from '../../../shared/theme/tokens';
import { type BlockElement, boxTable, spacerParagraph } from './docx-box';
import type { DocxInlineRenderer } from './docx-inline-renderer';
import type { DocxListNumbering } from './docx-list-numbering';
import type { DocxTableRenderer } from './docx-table-renderer';
import { borderEighths, docxColor, halfPoints, twips } from './docx-units';

export interface BlockLayout {
  readonly depth: number;
  readonly listDepth: number;
  readonly indentPt: number;
  readonly boxWidthPt: number;
  readonly sizePt: number;
}

export interface ParagraphLead {
  readonly prefix: readonly ParagraphChild[];
  readonly numbering?: NumberingDefinition;
  readonly hangingPt?: number;
}

type BlockOf<T extends BlockNode['type']> = Extract<BlockNode, { type: T }>;

const HEADING_STYLES = {
  1: DocxHeadingLevel.HEADING_1,
  2: DocxHeadingLevel.HEADING_2,
  3: DocxHeadingLevel.HEADING_3,
  4: DocxHeadingLevel.HEADING_4,
  5: DocxHeadingLevel.HEADING_5,
  6: DocxHeadingLevel.HEADING_6,
} as const satisfies Record<HeadingLevel, string>;

const gapAfter = (block: BlockNode): number => {
  switch (block.type) {
    case 'heading':
      return theme.headings[block.level].spaceAfterPt;
    case 'paragraph':
      return theme.spacing.paragraphAfterPt;
    default:
      return theme.spacing.blockGapPt;
  }
};

const availableWidth = (layout: BlockLayout): number =>
  layout.boxWidthPt - layout.indentPt;

const isNestable = (layout: BlockLayout): boolean =>
  layout.depth < theme.nesting.maxDepth;

const withGap = (table: Table, gapPt: number): readonly BlockElement[] =>
  gapPt > 0 ? [table, spacerParagraph(gapPt)] : [table];

export class DocxBlockRenderer {
  constructor(
    private readonly inlines: DocxInlineRenderer,
    private readonly tables: DocxTableRenderer,
    private readonly numbering: DocxListNumbering,
    private readonly fonts: FontSet,
  ) {}

  renderBlocks(
    blocks: readonly BlockNode[],
    layout: BlockLayout,
    trailingGapPt: number,
    lead?: ParagraphLead,
  ): readonly BlockElement[] {
    const [first] = blocks;
    const leadParagraph =
      lead !== undefined && first?.type !== 'paragraph'
        ? [
            this.paragraph(
              [],
              layout,
              blocks.length === 0 ? trailingGapPt : 0,
              lead,
            ),
          ]
        : [];
    const lastIndex = blocks.length - 1;
    return [
      ...leadParagraph,
      ...blocks.flatMap((block, index) => {
        const gapPt = index === lastIndex ? trailingGapPt : gapAfter(block);
        return index === 0 && lead !== undefined && block.type === 'paragraph'
          ? [this.paragraph(block.children, layout, gapPt, lead)]
          : this.renderBlock(block, layout, gapPt);
      }),
    ];
  }

  private renderBlock(
    block: BlockNode,
    layout: BlockLayout,
    gapPt: number,
  ): readonly BlockElement[] {
    switch (block.type) {
      case 'heading':
        return [this.heading(block, layout, gapPt)];
      case 'paragraph':
        return [this.paragraph(block.children, layout, gapPt)];
      case 'blockquote':
        return this.blockquote(block, layout, gapPt);
      case 'codeBlock':
        return this.codeBlock(block, layout, gapPt);
      case 'list':
        return this.list(block, layout, gapPt);
      case 'table':
        return withGap(
          this.tables.render(
            block,
            layout.indentPt,
            availableWidth(layout),
            layout.sizePt,
          ),
          gapPt,
        );
      case 'thematicBreak':
        return [this.thematicBreak(layout)];
    }
  }

  private heading(
    block: BlockOf<'heading'>,
    layout: BlockLayout,
    gapPt: number,
  ): Paragraph {
    const style = theme.headings[block.level];
    return new Paragraph({
      heading: HEADING_STYLES[block.level],
      indent: { left: twips(layout.indentPt) },
      spacing: { before: twips(style.spaceBeforePt), after: twips(gapPt) },
      children: [
        ...this.inlines.render(block.children, {
          sizePt: style.sizePt,
          maxImageWidthPt: availableWidth(layout),
          bold: true,
        }),
      ],
    });
  }

  private paragraph(
    children: readonly InlineNode[],
    layout: BlockLayout,
    gapPt: number,
    lead?: ParagraphLead,
  ): Paragraph {
    return new Paragraph({
      indent: {
        left: twips(layout.indentPt),
        ...(lead?.hangingPt === undefined
          ? {}
          : { hanging: twips(lead.hangingPt) }),
      },
      spacing: { after: twips(gapPt) },
      ...(lead?.numbering === undefined
        ? {}
        : { numbering: { reference: lead.numbering, level: 0 } }),
      children: [
        ...(lead?.prefix ?? []),
        ...this.inlines.render(children, {
          sizePt: layout.sizePt,
          maxImageWidthPt: availableWidth(layout),
        }),
      ],
    });
  }

  private blockquote(
    block: BlockOf<'blockquote'>,
    layout: BlockLayout,
    gapPt: number,
  ): readonly BlockElement[] {
    const inner = { ...layout, depth: layout.depth + 1 };
    if (!isNestable(layout)) {
      return this.renderBlocks(block.children, inner, gapPt);
    }
    const { barWidthPt, gapPt: barGapPt } = theme.blockquote;
    const widthPt = availableWidth(layout);
    const children = this.renderBlocks(
      block.children,
      { ...inner, indentPt: 0, boxWidthPt: widthPt - barWidthPt - barGapPt },
      0,
    );
    return withGap(
      boxTable({
        indentPt: layout.indentPt,
        widthPt,
        paddingPt: { top: 0, right: 0, bottom: 0, left: barGapPt },
        border: {
          widthPt: barWidthPt,
          color: theme.colors.border,
          sides: ['left'],
        },
        children,
      }),
      gapPt,
    );
  }

  private codeBlock(
    block: BlockOf<'codeBlock'>,
    layout: BlockLayout,
    gapPt: number,
  ): readonly BlockElement[] {
    const { paddingPt, borderWidthPt } = theme.codeBlock;
    const size = halfPoints(inlineCodeSizePt(layout.sizePt));
    const font = this.fonts.mono.familyName;
    const runs = codeLines(block.code).map(
      (line, index) =>
        new TextRun({
          text: line,
          font,
          size,
          ...(index > 0 ? { break: 1 } : {}),
        }),
    );
    return withGap(
      boxTable({
        indentPt: layout.indentPt,
        widthPt: availableWidth(layout),
        paddingPt: {
          top: paddingPt,
          right: paddingPt,
          bottom: paddingPt,
          left: paddingPt,
        },
        border: {
          widthPt: borderWidthPt,
          color: theme.colors.border,
          sides: ['top', 'right', 'bottom', 'left'],
        },
        background: theme.colors.codeBackground,
        children: [new Paragraph({ children: runs })],
      }),
      gapPt,
    );
  }

  private list(
    block: BlockOf<'list'>,
    layout: BlockLayout,
    gapPt: number,
  ): readonly BlockElement[] {
    const itemLayout: BlockLayout = {
      ...layout,
      depth: layout.depth + 1,
      listDepth: layout.listDepth + 1,
      indentPt: isNestable(layout)
        ? layout.indentPt + theme.list.indentPt
        : layout.indentPt,
    };
    const numbering = block.ordered
      ? this.numbering.ordered(block.startIndex ?? 1)
      : this.numbering.bullet(bulletShapeForDepth(layout.listDepth));
    const lastIndex = block.items.length - 1;
    return block.items.flatMap((item, index) =>
      this.renderBlocks(
        item.children,
        itemLayout,
        index === lastIndex ? gapPt : theme.list.itemGapPt,
        this.itemLead(item, numbering),
      ),
    );
  }

  private itemLead(
    item: ListItemNode,
    numbering: NumberingDefinition,
  ): ParagraphLead {
    const hangingPt = theme.list.indentPt;
    return item.checked === undefined
      ? { prefix: [], numbering, hangingPt }
      : {
          prefix: [
            new CheckBox({ checked: item.checked }),
            new TextRun({ children: [new Tab()] }),
          ],
          hangingPt,
        };
  }

  private thematicBreak(layout: BlockLayout): Paragraph {
    const { thicknessPt, spaceAroundPt } = theme.thematicBreak;
    return new Paragraph({
      indent: { left: twips(layout.indentPt) },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: borderEighths(thicknessPt),
          color: docxColor(theme.colors.border),
          space: 0,
        },
      },
      spacing: {
        before: twips(spaceAroundPt),
        after: twips(spaceAroundPt),
        line: twips(thicknessPt),
        lineRule: LineRuleType.EXACT,
      },
    });
  }
}
