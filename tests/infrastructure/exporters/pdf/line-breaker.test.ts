import { describe, expect, it } from 'vitest';
import type { InlineNode } from '../../../../src/domain/models/document-ast';
import {
  type Piece,
  baseTextStyle,
  inlinePieces,
  textPieces,
} from '../../../../src/infrastructure/exporters/pdf/layout/inline-pieces';
import {
  type Line,
  breakLines,
} from '../../../../src/infrastructure/exporters/pdf/layout/line-breaker';
import { fixedMeasurer } from './fake-metrics';

// Con las métricas falsas, cada carácter mide 5 pt a 10 pt de tamaño.
const style = baseTextStyle(10);

const wrap = (
  pieces: readonly Piece[],
  maxWidth: number,
  preserveSpaces = false,
): readonly Line[] =>
  breakLines(pieces, fixedMeasurer, {
    maxWidth,
    strut: style,
    lineHeight: 1.4,
    preserveSpaces,
  });

const texts = (lines: readonly Line[]): string[] =>
  lines.map((line) =>
    line.items
      .map((item) => (item.type === 'text' ? item.text : '[img]'))
      .join(''),
  );

const pieces = (nodes: readonly InlineNode[]): Piece[] =>
  inlinePieces(nodes, style, {
    images: new Map(),
    maxImageWidthPt: 100,
    maxImageHeightPt: 100,
  });

describe('breakLines', () => {
  it('wraps at spaces and drops the spaces at the end of each line', () => {
    const lines = wrap(textPieces('uno dos tres', style), 40);

    expect(texts(lines)).toEqual(['uno dos', 'tres']);
    expect(lines[0]?.width).toBe(35);
  });

  it('never breaks between differently styled parts of one word', () => {
    const lines = wrap(
      pieces([
        { type: 'text', value: 'aaaa ' },
        { type: 'bold', children: [{ type: 'text', value: 'neg' }] },
        { type: 'text', value: 'rita' },
      ]),
      40,
    );

    expect(texts(lines)).toEqual(['aaaa', 'negrita']);
  });

  it('splits words longer than the line by characters', () => {
    expect(texts(wrap(textPieces('abcdefghij', style), 20))).toEqual([
      'abcd',
      'efgh',
      'ij',
    ]);
  });

  it('keeps leading spaces when preserving whitespace', () => {
    expect(texts(wrap(textPieces('    x = 1', style), 100, true))).toEqual([
      '    x = 1',
    ]);
  });

  it('starts a new line at line breaks', () => {
    const lines = wrap(
      pieces([
        { type: 'text', value: 'a' },
        { type: 'lineBreak' },
        { type: 'text', value: 'b' },
      ]),
      100,
    );

    expect(texts(lines)).toEqual(['a', 'b']);
  });

  it('returns one strut-sized line for empty content', () => {
    const lines = wrap([], 100);

    expect(lines).toHaveLength(1);
    expect(lines[0]?.ascent).toBeCloseTo(10);
    expect(lines[0]?.descent).toBeCloseTo(4);
  });

  it('raises superscripts and grows the line to fit them', () => {
    const lines = wrap(
      pieces([
        { type: 'text', value: 'a' },
        { type: 'footnoteReference', index: 1 },
      ]),
      100,
    );
    const superscript = lines[0]?.items[1];

    expect(
      superscript?.type === 'text' && superscript.style.risePt,
    ).toBeCloseTo(3.5);
    expect(lines[0]?.ascent).toBeGreaterThan(10);
  });

  it('makes a line as tall as its images', () => {
    const lines = wrap(
      [
        {
          type: 'image',
          image: {
            mimeType: 'image/png',
            data: new Uint8Array(),
            widthPx: 10,
            heightPx: 10,
          },
          widthPt: 30,
          heightPt: 50,
        },
      ],
      100,
    );

    expect(lines[0]?.ascent).toBe(50);
  });
});
