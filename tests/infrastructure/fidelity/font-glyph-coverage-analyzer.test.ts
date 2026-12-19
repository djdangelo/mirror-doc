import { describe, expect, it } from 'vitest';
import type {
  FontFaces,
  FontSet,
} from '../../../src/domain/contracts/font-provider';
import type { DocumentModel } from '../../../src/domain/models/document-ast';
import { FontGlyphCoverageAnalyzer } from '../../../src/infrastructure/fidelity/font-glyph-coverage-analyzer';

const facesCovering = (characters: string): FontFaces => {
  const empty = new Uint8Array();
  return {
    familyName: 'Test',
    regular: empty,
    bold: empty,
    italic: empty,
    boldItalic: empty,
    supportedCodePoints: new Set(
      Array.from(characters, (character) => character.codePointAt(0) ?? 0),
    ),
  };
};

const ascii = Array.from({ length: 0x7f - 0x20 }, (_, offset) =>
  String.fromCodePoint(0x20 + offset),
).join('');

const fonts: FontSet = {
  body: facesCovering(`${ascii}áéí`),
  mono: facesCovering(ascii),
};

const analyzer = new FontGlyphCoverageAnalyzer();

describe('FontGlyphCoverageAnalyzer', () => {
  it('reports nothing when every glyph is covered', () => {
    const document: DocumentModel = {
      blocks: [
        {
          type: 'paragraph',
          children: [{ type: 'text', value: 'Hola, qué tal' }],
        },
        { type: 'codeBlock', code: 'const a = 1;\n\tb();' },
      ],
      footnotes: [],
    };
    expect(analyzer.analyze(document, fonts)).toEqual([]);
  });

  it('groups missing characters per node type without repeats', () => {
    const document: DocumentModel = {
      blocks: [
        {
          type: 'paragraph',
          children: [
            { type: 'text', value: 'Hola 😀 y 😀 中' },
            { type: 'inlineCode', value: 'é' },
          ],
        },
        { type: 'codeBlock', code: '→ ok' },
      ],
      footnotes: [],
    };
    expect(analyzer.analyze(document, fonts)).toEqual([
      {
        code: 'GLYPH_UNSUPPORTED',
        severity: 'warning',
        nodeType: 'text',
        reference: '😀 中',
      },
      {
        code: 'GLYPH_UNSUPPORTED',
        severity: 'warning',
        nodeType: 'inlineCode',
        reference: 'é',
      },
      {
        code: 'GLYPH_UNSUPPORTED',
        severity: 'warning',
        nodeType: 'codeBlock',
        reference: '→',
      },
    ]);
  });
});
