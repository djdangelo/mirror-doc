import { describe, expect, it } from 'vitest';
import { nestedIndentPt } from '@shared/theme/nesting';
import { theme } from '@shared/constants/theme';

describe('nestedIndentPt', () => {
  it('adds the indent of each container kind', () => {
    const quoteIndent = theme.blockquote.barWidthPt + theme.blockquote.gapPt;
    expect(nestedIndentPt(['list', 'blockquote'])).toBe(
      theme.list.indentPt + quoteIndent,
    );
  });

  it('stops growing past the maximum depth', () => {
    const atMax = Array.from(
      { length: theme.nesting.maxDepth },
      () => 'list' as const,
    );
    expect(nestedIndentPt([...atMax, 'list', 'list'])).toBe(
      nestedIndentPt(atMax),
    );
  });
});
