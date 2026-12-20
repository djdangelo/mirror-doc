import { describe, expect, it } from 'vitest';
import { bulletShapeForDepth, inlineCodeSizePt } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';

describe('bulletShapeForDepth', () => {
  it('cycles disc, circle and square by depth', () => {
    expect([0, 1, 2, 3, 4].map(bulletShapeForDepth)).toEqual([
      'disc',
      'circle',
      'square',
      'disc',
      'circle',
    ]);
  });
});

describe('inlineCodeSizePt', () => {
  it('keeps the code to body ratio of the theme at any text size', () => {
    expect(inlineCodeSizePt(theme.typography.bodySizePt)).toBe(
      theme.typography.codeSizePt,
    );
    expect(inlineCodeSizePt(theme.typography.bodySizePt * 2)).toBeCloseTo(
      theme.typography.codeSizePt * 2,
    );
  });
});
