import type {
  BlockNode,
  FootnoteDefinition,
  InlineNode,
} from '../../../../domain/models/document-ast';
import { theme } from '../../../../shared/theme/tokens';
import type { BlockLayout } from './block-layout';
import { type FlowUnit, gapUnit } from './flow';
import type { BlockContext } from './layout-context';

const numberLead = (index: number): readonly InlineNode[] => [
  { type: 'footnoteReference', index },
  { type: 'text', value: ' ' },
];

const withNumber = (footnote: FootnoteDefinition): readonly BlockNode[] => {
  const [first, ...rest] = footnote.children;
  const lead = numberLead(footnote.index);
  return first?.type === 'paragraph'
    ? [{ ...first, children: [...lead, ...first.children] }, ...rest]
    : [{ type: 'paragraph', children: lead }, ...footnote.children];
};

const separatorUnit = (context: BlockContext): FlowUnit => {
  const tokens = theme.footnotes;
  return {
    kind: 'content',
    height: tokens.separatorThicknessPt + theme.spacing.paragraphAfterPt,
    commands: [
      {
        type: 'rect',
        x: context.x,
        y: 0,
        width: context.width * tokens.separatorWidthRatio,
        height: tokens.separatorThicknessPt,
        fill: theme.colors.border,
      },
    ],
    containers: [],
    keepWithNext: true,
  };
};

export const footnoteUnits = (
  footnotes: readonly FootnoteDefinition[],
  blocks: BlockLayout,
  context: BlockContext,
): readonly FlowUnit[] => {
  if (footnotes.length === 0) {
    return [];
  }
  const noteContext = { ...context, sizePt: theme.typography.footnoteSizePt };
  return [
    ...gapUnit(theme.footnotes.spaceBeforePt, []),
    separatorUnit(context),
    ...footnotes.flatMap((footnote) =>
      blocks.layoutBlocks(
        withNumber(footnote),
        noteContext,
        theme.spacing.paragraphAfterPt,
      ),
    ),
  ];
};
