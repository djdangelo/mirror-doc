import { describe, expect, it } from 'vitest';
import {
  mmToPt,
  ptToMm,
  ptToPx,
  pxToPt,
} from '../../../src/shared/theme/units';

describe('unit conversions', () => {
  it('converts one inch between units', () => {
    expect(mmToPt(25.4)).toBeCloseTo(72, 10);
    expect(ptToMm(72)).toBeCloseTo(25.4, 10);
    expect(pxToPt(96)).toBeCloseTo(72, 10);
    expect(ptToPx(72)).toBeCloseTo(96, 10);
  });
});
