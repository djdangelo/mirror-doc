import { describe, expect, it } from 'vitest';
import type { BlockNode } from '../../../src/domain/models/document-ast';
import { RemarkMarkdownParser } from '../../../src/infrastructure/parsers/remark-markdown-parser';

const parser = new RemarkMarkdownParser();
const parse = (markdown: string) => parser.parse(markdown);
const blocksOf = (markdown: string): readonly BlockNode[] =>
  parse(markdown).document.blocks;

describe('RemarkMarkdownParser — blocks', () => {
  it('maps headings with their level', () => {
    expect(blocksOf('### Hola')).toEqual([
      {
        type: 'heading',
        level: 3,
        children: [{ type: 'text', value: 'Hola' }],
      },
    ]);
  });

  it('turns soft line breaks into spaces and hard breaks into lineBreak', () => {
    expect(blocksOf('uno\ndos  \ntres')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'uno dos' },
          { type: 'lineBreak' },
          { type: 'text', value: 'tres' },
        ],
      },
    ]);
  });

  it('normalizes CRLF line endings', () => {
    expect(blocksOf('```\na\r\nb\r\n```')).toEqual([
      { type: 'codeBlock', code: 'a\nb' },
    ]);
  });

  it('keeps the code block language only when present', () => {
    expect(blocksOf('```ts\nconst a = 1;\n```')).toEqual([
      { type: 'codeBlock', language: 'ts', code: 'const a = 1;' },
    ]);
  });

  it('maps nested blockquotes', () => {
    expect(blocksOf('> a\n>\n> > b')).toEqual([
      {
        type: 'blockquote',
        children: [
          { type: 'paragraph', children: [{ type: 'text', value: 'a' }] },
          {
            type: 'blockquote',
            children: [
              { type: 'paragraph', children: [{ type: 'text', value: 'b' }] },
            ],
          },
        ],
      },
    ]);
  });

  it('maps ordered lists with their start index', () => {
    const [list] = blocksOf('3. tres\n4. cuatro');
    expect(list).toMatchObject({ type: 'list', ordered: true, startIndex: 3 });
  });

  it('omits startIndex on bullet lists', () => {
    const [list] = blocksOf('- a\n- b');
    expect(list).toEqual({
      type: 'list',
      ordered: false,
      items: [
        {
          children: [
            { type: 'paragraph', children: [{ type: 'text', value: 'a' }] },
          ],
        },
        {
          children: [
            { type: 'paragraph', children: [{ type: 'text', value: 'b' }] },
          ],
        },
      ],
    });
  });

  it('maps task list items to checked flags', () => {
    const [list] = blocksOf('- [x] hecho\n- [ ] pendiente\n- normal');
    expect(
      list?.type === 'list' && list.items.map((item) => item.checked),
    ).toEqual([true, false, undefined]);
    expect(
      list?.type === 'list' && list.items.map((item) => 'checked' in item),
    ).toEqual([true, true, false]);
  });

  it('maps tables with alignment and pads short rows', () => {
    const [table] = blocksOf('| a | b | c |\n|:--|:-:|--:|\n| 1 |');
    expect(table).toEqual({
      type: 'table',
      columns: [{ align: 'left' }, { align: 'center' }, { align: 'right' }],
      header: [
        { children: [{ type: 'text', value: 'a' }] },
        { children: [{ type: 'text', value: 'b' }] },
        { children: [{ type: 'text', value: 'c' }] },
      ],
      rows: [
        [
          { children: [{ type: 'text', value: '1' }] },
          { children: [] },
          { children: [] },
        ],
      ],
    });
  });

  it('leaves unaligned columns without align', () => {
    const [table] = blocksOf('| a |\n|---|\n| 1 |');
    expect(table?.type === 'table' && table.columns).toEqual([{}]);
  });

  it('maps thematic breaks', () => {
    expect(blocksOf('a\n\n---\n\nb')[1]).toEqual({ type: 'thematicBreak' });
  });
});

describe('RemarkMarkdownParser — inlines', () => {
  it('maps emphasis, strong, strike and inline code', () => {
    expect(blocksOf('*i* **b** ~~s~~ `c`')).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'italic', children: [{ type: 'text', value: 'i' }] },
          { type: 'text', value: ' ' },
          { type: 'bold', children: [{ type: 'text', value: 'b' }] },
          { type: 'text', value: ' ' },
          { type: 'strike', children: [{ type: 'text', value: 's' }] },
          { type: 'text', value: ' ' },
          { type: 'inlineCode', value: 'c' },
        ],
      },
    ]);
  });

  it('maps links and images', () => {
    expect(blocksOf('[sitio](https://a.com) ![logo](img/logo.png)')).toEqual([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://a.com',
            children: [{ type: 'text', value: 'sitio' }],
          },
          { type: 'text', value: ' ' },
          { type: 'image', src: 'img/logo.png', alt: 'logo' },
        ],
      },
    ]);
  });

  it('resolves reference-style links and images', () => {
    const markdown =
      '[texto][ref] ![alt][img]\n\n[ref]: https://a.com\n[img]: a.png';
    expect(blocksOf(markdown)).toEqual([
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://a.com',
            children: [{ type: 'text', value: 'texto' }],
          },
          { type: 'text', value: ' ' },
          { type: 'image', src: 'a.png', alt: 'alt' },
        ],
      },
    ]);
  });

  it('autolinks bare URLs (GFM)', () => {
    const [paragraph] = blocksOf('ver https://a.com');
    expect(paragraph).toMatchObject({
      type: 'paragraph',
      children: [
        { type: 'text', value: 'ver ' },
        { type: 'link', href: 'https://a.com' },
      ],
    });
  });
});

describe('RemarkMarkdownParser — raw HTML', () => {
  it('turns <br> variants into lineBreak without warnings', () => {
    const result = parse('a<br>b<br/>c<BR />d');
    expect(result.document.blocks).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'a' },
          { type: 'lineBreak' },
          { type: 'text', value: 'b' },
          { type: 'lineBreak' },
          { type: 'text', value: 'c' },
          { type: 'lineBreak' },
          { type: 'text', value: 'd' },
        ],
      },
    ]);
    expect(result.warnings).toEqual([]);
  });

  it('keeps other inline HTML literally as inline code and warns', () => {
    const result = parse('a <b>x</b>');
    expect(result.document.blocks).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'a ' },
          { type: 'inlineCode', value: '<b>' },
          { type: 'text', value: 'x' },
          { type: 'inlineCode', value: '</b>' },
        ],
      },
    ]);
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings[0]).toEqual({
      code: 'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      severity: 'warning',
      nodeType: 'inlineCode',
      reference: '<b>',
    });
  });

  it('keeps block HTML literally as an html code block and warns', () => {
    const html = '<div align="center">\n  <p>hola</p>\n</div>';
    const result = parse(html);
    expect(result.document.blocks).toEqual([
      { type: 'codeBlock', language: 'html', code: html },
    ]);
    expect(result.warnings).toEqual([
      {
        code: 'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        severity: 'warning',
        nodeType: 'codeBlock',
        reference: '<div align="center">',
      },
    ]);
  });
});

describe('RemarkMarkdownParser — footnotes', () => {
  it('numbers footnotes by order of first reference', () => {
    const markdown = [
      'Primero[^b] luego[^a] otra vez[^b].',
      '',
      '[^a]: Nota A.',
      '[^b]: Nota B.',
    ].join('\n');
    const { document } = parse(markdown);
    expect(document.blocks).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'Primero' },
          { type: 'footnoteReference', index: 1 },
          { type: 'text', value: ' luego' },
          { type: 'footnoteReference', index: 2 },
          { type: 'text', value: ' otra vez' },
          { type: 'footnoteReference', index: 1 },
          { type: 'text', value: '.' },
        ],
      },
    ]);
    expect(document.footnotes).toEqual([
      {
        index: 1,
        children: [
          { type: 'paragraph', children: [{ type: 'text', value: 'Nota B.' }] },
        ],
      },
      {
        index: 2,
        children: [
          { type: 'paragraph', children: [{ type: 'text', value: 'Nota A.' }] },
        ],
      },
    ]);
  });

  it('numbers references inside definitions after the body ones', () => {
    const markdown = ['a[^x]', '', '[^y]: Y.', '[^x]: X cita[^y].'].join('\n');
    const { document } = parse(markdown);
    expect(document.footnotes.map((footnote) => footnote.index)).toEqual([
      1, 2,
    ]);
    expect(document.footnotes[1]?.children).toEqual([
      { type: 'paragraph', children: [{ type: 'text', value: 'Y.' }] },
    ]);
  });

  it('appends unreferenced definitions instead of dropping them', () => {
    const markdown = ['a[^x]', '', '[^x]: X.', '[^suelta]: Suelta.'].join('\n');
    const { document } = parse(markdown);
    expect(document.footnotes).toHaveLength(2);
    expect(document.footnotes[1]).toEqual({
      index: 2,
      children: [
        { type: 'paragraph', children: [{ type: 'text', value: 'Suelta.' }] },
      ],
    });
  });

  it('does not render definitions in the body', () => {
    expect(blocksOf('a[^x]\n\n[^x]: X.')).toHaveLength(1);
  });
});

describe('RemarkMarkdownParser — title and front-matter', () => {
  it('takes the title from the front-matter and does not render it', () => {
    const result = parse('---\ntitle: Mi documento\n---\n\n# Otro');
    expect(result.document.title).toBe('Mi documento');
    expect(result.document.blocks).toHaveLength(1);
    expect(result.warnings).toEqual([]);
  });

  it('falls back to the first level-1 heading', () => {
    const { document } = parse('## Sub\n\n# Principal **fuerte**\n\n# Segundo');
    expect(document.title).toBe('Principal fuerte');
  });

  it('omits the title when there is none', () => {
    const { document } = parse('---\nauthor: yo\n---\n\n## Sub');
    expect('title' in document).toBe(false);
  });

  it('keeps invalid YAML as a code block and warns', () => {
    const result = parse('---\ntitle: [roto\n---\n\n# Titulo');
    expect(result.document.blocks[0]).toEqual({
      type: 'codeBlock',
      language: 'yaml',
      code: 'title: [roto',
    });
    expect(result.document.title).toBe('Titulo');
    expect(result.warnings).toEqual([
      {
        code: 'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        severity: 'warning',
        nodeType: 'codeBlock',
      },
    ]);
  });
});
