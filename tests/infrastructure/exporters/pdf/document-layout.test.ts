import { beforeAll, describe, expect, it } from 'vitest';
import type { ResolvedImage } from '../../../../src/domain/contracts/image-resolver';
import type {
  BlockNode,
  DocumentModel,
} from '../../../../src/domain/models/document-ast';
import {
  type PdfLayout,
  layoutDocument,
} from '../../../../src/infrastructure/exporters/pdf/layout/document-layout';
import type { DrawCommand } from '../../../../src/infrastructure/exporters/pdf/layout/draw-commands';
import type { TextMeasurer } from '../../../../src/infrastructure/exporters/pdf/layout/text-measurer';
import { contentArea } from '../../../../src/shared/theme/page-sizes';
import { theme } from '../../../../src/shared/theme/tokens';
import { realMeasurer } from './real-measurer';

let measurer: TextMeasurer;

beforeAll(async () => {
  measurer = await realMeasurer('liberation-sans');
});

const layout = (
  blocks: readonly BlockNode[],
  extra: Partial<DocumentModel> = {},
  images: ReadonlyMap<string, ResolvedImage> = new Map(),
): PdfLayout =>
  layoutDocument({
    document: { blocks, footnotes: [], ...extra },
    images,
    pageSize: 'a4',
    measurer,
  });

const paragraph = (value: string): BlockNode => ({
  type: 'paragraph',
  children: [{ type: 'text', value }],
});

const commandsOf = <T extends DrawCommand['type']>(
  page: { readonly commands: readonly DrawCommand[] } | undefined,
  type: T,
): Extract<DrawCommand, { type: T }>[] =>
  (page?.commands ?? []).filter(
    (command): command is Extract<DrawCommand, { type: T }> =>
      command.type === type,
  );

const textsOf = (
  page: { readonly commands: readonly DrawCommand[] } | undefined,
) => commandsOf(page, 'text').map((command) => command.text);

const A4_CONTENT_WIDTH = contentArea('a4').widthPt;

describe('layoutDocument', () => {
  it('uses the chosen page size', () => {
    const letter = layoutDocument({
      document: { blocks: [paragraph('x')], footnotes: [] },
      images: new Map(),
      pageSize: 'letter',
      measurer,
    });

    expect(letter.widthPt).toBeCloseTo(612);
    expect(letter.heightPt).toBeCloseTo(792);
  });

  it('keeps every line within the content width', () => {
    const result = layout([paragraph('palabra '.repeat(200))]);
    const texts = commandsOf(result.pages[0], 'text');

    for (const text of texts) {
      const width = measurer.width(text.text, text.font, text.sizePt);
      expect(text.x + width).toBeLessThanOrEqual(72 + A4_CONTENT_WIDTH + 0.01);
    }
    expect(texts.length).toBeGreaterThan(10);
  });

  it('draws bullets, numbers from the start index and vector checkboxes', () => {
    const result = layout([
      {
        type: 'list',
        ordered: false,
        items: [{ children: [paragraph('viñeta')] }],
      },
      {
        type: 'list',
        ordered: true,
        startIndex: 7,
        items: [
          { children: [paragraph('siete')] },
          { children: [paragraph('ocho')] },
        ],
      },
      {
        type: 'list',
        ordered: false,
        items: [
          { checked: true, children: [paragraph('hecho')] },
          { checked: false, children: [paragraph('pendiente')] },
        ],
      },
    ]);
    const page = result.pages[0];

    expect(commandsOf(page, 'circle')).toHaveLength(1);
    expect(textsOf(page)).toEqual(
      expect.arrayContaining(['7.', '8.', 'siete', 'ocho']),
    );
    expect(commandsOf(page, 'polyline')).toHaveLength(1);
    const boxes = commandsOf(page, 'rect').filter(
      (rect) => rect.width === theme.list.checkboxSizePt,
    );
    expect(boxes).toHaveLength(2);
  });

  it('repeats the header row on every page of a long table', () => {
    const rows = Array.from({ length: 80 }, (_, index) => [
      { children: [{ type: 'text' as const, value: `fila ${String(index)}` }] },
    ]);
    const result = layout([
      {
        type: 'table',
        columns: [{}],
        header: [{ children: [{ type: 'text', value: 'Encabezado' }] }],
        rows,
      },
    ]);

    expect(result.pages.length).toBeGreaterThan(1);
    for (const page of result.pages) {
      expect(textsOf(page)).toContain('Encabezado');
    }
  });

  it('splits a long code block across pages, boxing each part', () => {
    const code = Array.from(
      { length: 90 },
      (_, index) => `linea ${String(index)}`,
    ).join('\n');
    const result = layout([{ type: 'codeBlock', code }]);

    expect(result.pages).toHaveLength(2);
    for (const page of result.pages) {
      const box = commandsOf(page, 'rect')[0];
      expect(box?.fill).toBe(theme.colors.codeBackground);
      expect(box?.width).toBeCloseTo(A4_CONTENT_WIDTH);
    }
  });

  it('stops adding blockquote bars beyond the maximum depth', () => {
    const nested = (depth: number): BlockNode =>
      depth === 0
        ? paragraph('fondo')
        : { type: 'blockquote', children: [nested(depth - 1)] };

    const result = layout([nested(8)]);
    const bars = commandsOf(result.pages[0], 'rect');

    expect(bars).toHaveLength(theme.nesting.maxDepth);
    const text = commandsOf(result.pages[0], 'text')[0];
    expect(text?.x).toBeCloseTo(
      72 +
        theme.nesting.maxDepth *
          (theme.blockquote.barWidthPt + theme.blockquote.gapPt),
    );
  });

  it('links navigable URLs only', () => {
    const result = layout([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://example.com',
            children: [{ type: 'text', value: 'web' }],
          },
          { type: 'text', value: ' ' },
          {
            type: 'link',
            href: 'otra.md',
            children: [{ type: 'text', value: 'local' }],
          },
        ],
      },
    ]);

    expect(commandsOf(result.pages[0], 'link').map((link) => link.url)).toEqual(
      ['https://example.com'],
    );
    const local = commandsOf(result.pages[0], 'text').find(
      (t) => t.text === 'local',
    );
    expect(local?.color).toBe(theme.colors.link);
  });

  it('scales images to the content width and falls back to italic alt text', () => {
    const image: ResolvedImage = {
      mimeType: 'image/png',
      data: new Uint8Array(),
      widthPx: 4000,
      heightPx: 1000,
    };
    const result = layout(
      [
        {
          type: 'paragraph',
          children: [
            { type: 'image', src: 'big.png', alt: 'grande' },
            { type: 'image', src: 'missing.png', alt: 'perdida' },
          ],
        },
      ],
      {},
      new Map([['big.png', image]]),
    );
    const drawn = commandsOf(result.pages[0], 'image')[0];
    const alt = commandsOf(result.pages[0], 'text').find(
      (t) => t.text === 'perdida',
    );

    expect(drawn?.width).toBeCloseTo(A4_CONTENT_WIDTH);
    expect(drawn?.height).toBeCloseTo(A4_CONTENT_WIDTH / 4);
    expect(alt?.font.face).toBe('italic');
  });

  it('writes footnotes after a short separator with superscript numbers', () => {
    const result = layout([paragraph('texto')], {
      footnotes: [{ index: 1, children: [paragraph('nota')] }],
    });
    const page = result.pages[0];
    const separator = commandsOf(page, 'rect').at(-1);
    const number = commandsOf(page, 'text').find((t) => t.text === '1');
    const note = commandsOf(page, 'text').find((t) => t.text.trim() === 'nota');

    expect(separator?.width).toBeCloseTo(
      A4_CONTENT_WIDTH * theme.footnotes.separatorWidthRatio,
    );
    expect(number?.sizePt).toBeCloseTo(
      theme.typography.footnoteSizePt * theme.typography.superscriptScale,
    );
    expect(note?.sizePt).toBe(theme.typography.footnoteSizePt);
    expect(number?.y).toBeLessThan(note?.y ?? 0);
  });
});
