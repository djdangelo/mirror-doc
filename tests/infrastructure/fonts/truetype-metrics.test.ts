import { describe, expect, it } from 'vitest';
import { readFontMetrics } from '@infrastructure/fonts/truetype-metrics';
import { publicFile } from '@tests/infrastructure/public-fonts';

describe('readFontMetrics', () => {
  it('reads the advance of every character of a monospaced font', () => {
    const metrics = readFontMetrics(
      publicFile('fonts/liberation-mono/liberation-mono-regular.ttf'),
    );

    for (const character of 'aW .ñ€') {
      expect(metrics?.advance(character.codePointAt(0) ?? 0)).toBeCloseTo(
        0.6,
        3,
      );
    }
  });

  it('reads proportional widths, ascent and descent in ems', () => {
    const metrics = readFontMetrics(
      publicFile('fonts/liberation-sans/liberation-sans-regular.ttf'),
    );
    const advance = (character: string): number =>
      metrics?.advance(character.codePointAt(0) ?? 0) ?? 0;

    expect(advance('W')).toBeGreaterThan(advance('i'));
    expect(advance(' ')).toBeCloseTo(0.278, 3);
    expect(metrics?.ascent).toBeCloseTo(0.905, 3);
    expect(metrics?.descent).toBeCloseTo(0.212, 3);
  });

  it('uses the missing glyph for characters outside the font', () => {
    const metrics = readFontMetrics(publicFile('fonts/lato/lato-regular.ttf'));

    expect(metrics?.advance(0x4e2d)).toBe(metrics?.advance(0xffff));
  });

  it('returns undefined for bytes that are not a font', () => {
    expect(readFontMetrics(new Uint8Array(40))).toBeUndefined();
  });
});
