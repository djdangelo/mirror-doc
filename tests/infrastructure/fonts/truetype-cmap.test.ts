import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readSupportedCodePoints } from '@infrastructure/fonts/truetype-cmap';
import {
  format12Subtable,
  format4Subtable,
  trueTypeFont,
} from '@tests/infrastructure/fonts/truetype-builder';

const codePointsOf = (text: string): number[] =>
  Array.from(text, (character) => character.codePointAt(0) ?? -1);

describe('readSupportedCodePoints', () => {
  it('reads a format 4 subtable with deltas and a glyph array', () => {
    const font = trueTypeFont([
      {
        platformId: 3,
        encodingId: 1,
        bytes: format4Subtable([
          { start: 0x41, end: 0x43, delta: -0x40 },
          { start: 0x61, end: 0x63, delta: 0, glyphIds: [7, 0, 9] },
        ]),
      },
    ]);

    const codePoints = readSupportedCodePoints(font);

    expect(codePoints).toBeDefined();
    expect([...(codePoints ?? [])].sort((a, b) => a - b)).toEqual(
      codePointsOf('ABCac'),
    );
  });

  it('prefers the format 12 subtable to reach code points beyond the BMP', () => {
    const font = trueTypeFont([
      {
        platformId: 3,
        encodingId: 1,
        bytes: format4Subtable([{ start: 0x41, end: 0x41, delta: 1 }]),
      },
      {
        platformId: 3,
        encodingId: 10,
        bytes: format12Subtable([
          { start: 0x41, end: 0x42, startGlyph: 3 },
          { start: 0x1f600, end: 0x1f601, startGlyph: 10 },
        ]),
      },
    ]);

    expect([...(readSupportedCodePoints(font) ?? [])]).toEqual([
      0x41, 0x42, 0x1f600, 0x1f601,
    ]);
  });

  it('ignores the code point mapped to the missing glyph in format 12', () => {
    const font = trueTypeFont([
      {
        platformId: 0,
        encodingId: 4,
        bytes: format12Subtable([{ start: 0x20, end: 0x22, startGlyph: 0 }]),
      },
    ]);

    expect([...(readSupportedCodePoints(font) ?? [])]).toEqual([0x21, 0x22]);
  });

  it('skips subtables that are not Unicode', () => {
    const font = trueTypeFont([
      {
        platformId: 1,
        encodingId: 0,
        bytes: format4Subtable([{ start: 0x41, end: 0x41, delta: 1 }]),
      },
    ]);

    expect(readSupportedCodePoints(font)).toBeUndefined();
  });

  it('returns undefined for bytes that are not a font', () => {
    expect(readSupportedCodePoints(new Uint8Array([1, 2, 3]))).toBeUndefined();
    expect(readSupportedCodePoints(new Uint8Array(64))).toBeUndefined();
  });

  it('reads the coverage of a bundled font', () => {
    const font = new Uint8Array(
      readFileSync(
        new URL(
          '../../../public/fonts/liberation-sans/liberation-sans-regular.ttf',
          import.meta.url,
        ),
      ),
    );

    const codePoints = readSupportedCodePoints(font);

    for (const codePoint of codePointsOf('Aaz09 áñüÁÑ€—“”…')) {
      expect(codePoints?.has(codePoint)).toBe(true);
    }
    expect(codePoints?.has(0x4e2d)).toBe(false);
  });
});
