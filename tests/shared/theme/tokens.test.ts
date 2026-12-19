import { describe, expect, it } from 'vitest';
import { bulletShapeForDepth } from '../../../src/shared/theme/tokens';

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
