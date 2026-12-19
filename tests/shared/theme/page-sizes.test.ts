import { describe, expect, it } from 'vitest';
import { contentArea } from '../../../src/shared/theme/page-sizes';

describe('contentArea', () => {
  it('subtracts 2.54 cm margins on every side', () => {
    // A4: (210 - 50.8) mm = 159.2 mm ≈ 451.28 pt; (297 - 50.8) mm ≈ 697.89 pt.
    const area = contentArea('a4');
    expect(area.widthPt).toBeCloseTo(451.28, 1);
    expect(area.heightPt).toBeCloseTo(697.89, 1);
  });

  it('gives letter an 6.5 x 9 inch content area', () => {
    const area = contentArea('letter');
    expect(area.widthPt).toBeCloseTo(468, 5);
    expect(area.heightPt).toBeCloseTo(648, 5);
  });

  it('gives legal a 6.5 x 12 inch content area', () => {
    const area = contentArea('legal');
    expect(area.widthPt).toBeCloseTo(468, 5);
    expect(area.heightPt).toBeCloseTo(864, 5);
  });
});
