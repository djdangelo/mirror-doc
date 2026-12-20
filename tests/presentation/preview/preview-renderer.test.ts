// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type {
  BlockNode,
  DocumentModel,
} from '../../../src/domain/models/document-ast';
import { PreviewRenderer } from '../../../src/presentation/preview/preview-renderer';
import {
  applyPreviewTheme,
  previewThemeVariables,
} from '../../../src/presentation/preview/preview-theme';
import { theme } from '../../../src/shared/theme/tokens';

const render = (
  blocks: readonly BlockNode[],
  extra: Partial<DocumentModel> = {},
  imageUrls: ReadonlyMap<string, string> = new Map(),
): HTMLElement =>
  new PreviewRenderer(document).render(
    { blocks, footnotes: [], ...extra },
    imageUrls,
  );

const paragraph = (value: string): BlockNode => ({
  type: 'paragraph',
  children: [{ type: 'text', value }],
});

describe('PreviewRenderer', () => {
  it('shows HTML-looking text literally instead of interpreting it', () => {
    const page = render([paragraph('<img src=x onerror=alert(1)>')]);

    expect(page.querySelector('img')).toBeNull();
    expect(page.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('renders headings, inline formatting and line breaks', () => {
    const page = render([
      { type: 'heading', level: 2, children: [{ type: 'text', value: 'T' }] },
      {
        type: 'paragraph',
        children: [
          { type: 'bold', children: [{ type: 'text', value: 'b' }] },
          { type: 'italic', children: [{ type: 'text', value: 'i' }] },
          { type: 'strike', children: [{ type: 'text', value: 's' }] },
          { type: 'inlineCode', value: 'c' },
          { type: 'lineBreak' },
          { type: 'footnoteReference', index: 3 },
        ],
      },
    ]);

    expect(page.querySelector('h2')?.className).toBe('md-h2 md-rule');
    const p = page.querySelector('p');
    expect(
      [...(p?.children ?? [])].map((child) => child.tagName.toLowerCase()),
    ).toEqual(['strong', 'em', 'del', 'code', 'br', 'sup']);
    expect(page.querySelector('sup')?.textContent).toBe('3');
  });

  it('links only navigable URLs and opens them in a new tab', () => {
    const page = render([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://example.com',
            children: [{ type: 'text', value: 'web' }],
          },
          {
            type: 'link',
            href: 'javascript:alert(1)',
            children: [{ type: 'text', value: 'mal' }],
          },
        ],
      },
    ]);
    const anchors = page.querySelectorAll('a');

    expect(anchors).toHaveLength(1);
    expect(anchors[0]?.getAttribute('href')).toBe('https://example.com');
    expect(anchors[0]?.rel).toBe('noopener noreferrer');
    expect(page.querySelector('span.md-link')?.textContent).toBe('mal');
  });

  it('shows resolved images and italic alt text for the rest', () => {
    const page = render(
      [
        {
          type: 'paragraph',
          children: [
            { type: 'image', src: 'a.png', alt: 'a' },
            { type: 'image', src: 'b.png', alt: 'perdida' },
          ],
        },
      ],
      {},
      new Map([['a.png', 'blob:1']]),
    );

    expect(page.querySelector('img')?.getAttribute('src')).toBe('blob:1');
    expect(page.querySelector('em')?.textContent).toBe('perdida');
  });

  it('renders lists with start index, bullet shape per level and vector checkboxes', () => {
    const page = render([
      {
        type: 'list',
        ordered: true,
        startIndex: 4,
        items: [
          {
            children: [
              paragraph('cuatro'),
              {
                type: 'list',
                ordered: false,
                items: [{ checked: true, children: [paragraph('hecho')] }],
              },
            ],
          },
        ],
      },
    ]);
    const ordered = page.querySelector('ol');
    const nested = page.querySelector('ul');

    expect(ordered?.start).toBe(4);
    expect(nested?.style.listStyleType).toBe(theme.list.bullets[1]);
    expect(page.querySelector('svg.md-checkbox polyline')).not.toBeNull();
    const firstParagraph = page.querySelector('li > p');
    expect(
      firstParagraph instanceof HTMLElement &&
        firstParagraph.style.marginBottom,
    ).toBe(`${String(theme.list.itemGapPt)}pt`);
  });

  it('aligns table columns and fills short rows', () => {
    const page = render([
      {
        type: 'table',
        columns: [{ align: 'right' }, {}],
        header: [
          { children: [{ type: 'text', value: 'A' }] },
          { children: [{ type: 'text', value: 'B' }] },
        ],
        rows: [[{ children: [{ type: 'text', value: '1' }] }]],
      },
    ]);

    expect(page.querySelector('th')?.style.textAlign).toBe('right');
    expect(page.querySelectorAll('tbody td')).toHaveLength(2);
  });

  it('flattens containers beyond the maximum depth', () => {
    const nested = (depth: number): BlockNode =>
      depth === 0
        ? paragraph('fondo')
        : { type: 'blockquote', children: [nested(depth - 1)] };

    const page = render([nested(theme.nesting.maxDepth + 2)]);

    expect(
      page.querySelectorAll('blockquote.md-quote:not(.md-flat)'),
    ).toHaveLength(theme.nesting.maxDepth);
  });

  it('writes footnotes after a separator, numbered', () => {
    const page = render([paragraph('texto')], {
      footnotes: [{ index: 1, children: [paragraph('nota')] }],
    });
    const section = page.querySelector('section.md-footnotes');

    expect(section?.querySelector('.md-footnote-separator')).not.toBeNull();
    expect(section?.querySelector('p')?.textContent).toBe('1 nota');
  });
});

describe('preview theme', () => {
  it('exposes the theme tokens as CSS variables', () => {
    const variables = previewThemeVariables({
      fontFamily: 'merriweather',
      pageSize: 'letter',
    });

    expect(variables['--md-page-width']).toBe('215.9mm');
    expect(variables['--md-h1-size']).toBe(
      `${String(theme.headings[1].sizePt)}pt`,
    );
    expect(variables['--md-font-body']).toContain('Merriweather');
    expect(variables['--md-font-mono']).toContain('Liberation Mono');

    const element = document.createElement('div');
    applyPreviewTheme(element, { fontFamily: 'lato', pageSize: 'a4' });
    expect(element.style.getPropertyValue('--md-link')).toBe(theme.colors.link);
  });
});
