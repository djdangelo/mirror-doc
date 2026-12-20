import { describe, expect, it } from 'vitest';
import { fitImage } from '../../../src/shared/theme/image-fit';

describe('fitImage', () => {
  it('keeps the natural size of images that fit', () => {
    expect(fitImage(96, 48, 500, 500)).toEqual({ widthPt: 72, heightPt: 36 });
  });

  it('scales wide images down to the available width', () => {
    const box = fitImage(960, 480, 360, 1000);

    expect(box.widthPt).toBeCloseTo(360);
    expect(box.heightPt).toBeCloseTo(180);
  });

  it('scales tall images down to the available height', () => {
    const box = fitImage(480, 960, 1000, 360);

    expect(box.widthPt).toBeCloseTo(180);
    expect(box.heightPt).toBeCloseTo(360);
  });
});
