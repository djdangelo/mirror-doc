import { describe, expect, it } from 'vitest';
import type { BlockNode } from '../../../src/domain/models/document-ast';
import { gapBetweenBlocks } from '../../../src/shared/theme/block-spacing';
import { theme } from '../../../src/shared/theme/tokens';

const paragraph: BlockNode = { type: 'paragraph', children: [] };
const list: BlockNode = { type: 'list', ordered: false, items: [] };
const heading: BlockNode = { type: 'heading', level: 3, children: [] };
const code: BlockNode = { type: 'codeBlock', code: '' };

describe('gapBetweenBlocks', () => {
  it('uses the spacing of the block that ends', () => {
    expect(gapBetweenBlocks(paragraph, code, false)).toBe(
      theme.spacing.paragraphAfterPt,
    );
    expect(gapBetweenBlocks(heading, paragraph, false)).toBe(
      theme.headings[3].spaceAfterPt,
    );
    expect(gapBetweenBlocks(code, paragraph, false)).toBe(
      theme.spacing.blockGapPt,
    );
  });

  it('keeps nested lists tight inside list items', () => {
    expect(gapBetweenBlocks(paragraph, list, true)).toBe(theme.list.itemGapPt);
    expect(gapBetweenBlocks(paragraph, list, false)).toBe(
      theme.spacing.paragraphAfterPt,
    );
  });
});
