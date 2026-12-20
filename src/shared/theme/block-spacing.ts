import type { BlockNode } from '@domain/models/document-ast';
import { theme } from '@shared/constants/theme';

const gapAfterBlock = (block: BlockNode): number => {
  switch (block.type) {
    case 'heading':
      return theme.headings[block.level].spaceAfterPt;
    case 'paragraph':
      return theme.spacing.paragraphAfterPt;
    default:
      return theme.spacing.blockGapPt;
  }
};

export const gapBetweenBlocks = (
  block: BlockNode,
  next: BlockNode | undefined,
  inListItem: boolean,
): number =>
  inListItem && next?.type === 'list'
    ? theme.list.itemGapPt
    : gapAfterBlock(block);
