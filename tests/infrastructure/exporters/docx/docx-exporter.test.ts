import { strFromU8, unzipSync } from 'fflate';
import { Packer } from 'docx';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ResolvedImage } from '../../../../src/domain/contracts/image-resolver';
import type { FontSet } from '../../../../src/domain/contracts/font-provider';
import type { DocumentModel } from '../../../../src/domain/models/document-ast';
import type { ExportOptions } from '../../../../src/domain/models/export-options';
import { DocxExporter } from '../../../../src/infrastructure/exporters/docx/docx-exporter';
import { pngBytes } from '../../images/image-bytes';
import { loadPublicFontSet } from '../../public-fonts';

const options: ExportOptions = {
  format: 'docx',
  pageSize: 'a4',
  fontFamily: 'liberation-serif',
};

let fonts: FontSet;

beforeAll(async () => {
  fonts = await loadPublicFontSet('liberation-serif');
});

afterEach(() => {
  vi.restoreAllMocks();
});

type DocxFiles = Readonly<Record<string, Uint8Array>>;

const exportDocx = async (
  document: DocumentModel,
  images: ReadonlyMap<string, ResolvedImage> = new Map(),
  exportOptions: ExportOptions = options,
): Promise<DocxFiles> => {
  const result = await new DocxExporter().export({
    document,
    images,
    fonts,
    options: exportOptions,
  });
  if (!result.ok) {
    throw new Error(result.error.code);
  }
  expect(result.value.type).toBe(
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
  return unzipSync(new Uint8Array(await result.value.arrayBuffer()));
};

const xml = (files: DocxFiles, path: string): string => {
  const file = files[path];
  if (file === undefined) {
    throw new Error(`Falta ${path}`);
  }
  return strFromU8(file);
};

const body = async (
  document: DocumentModel,
  images?: ReadonlyMap<string, ResolvedImage>,
): Promise<string> =>
  xml(await exportDocx(document, images), 'word/document.xml');

const paragraphs = (...texts: readonly string[]): DocumentModel['blocks'] =>
  texts.map((value) => ({
    type: 'paragraph',
    children: [{ type: 'text', value }],
  }));

describe('DocxExporter', () => {
  it('embeds the four faces of the body and mono fonts', async () => {
    const files = await exportDocx({
      blocks: paragraphs('Hola'),
      footnotes: [],
    });

    const embedded = Object.keys(files).filter((path) =>
      path.startsWith('word/fonts/'),
    );
    expect(embedded).toHaveLength(8);
    const fontTable = xml(files, 'word/fontTable.xml');
    expect(fontTable).toContain('Liberation Serif');
    expect(fontTable).toContain('Liberation Mono');
    expect(xml(files, 'word/styles.xml')).toContain(
      'w:ascii="Liberation Serif"',
    );
  });

  it('uses the chosen page size with 2.54 cm margins', async () => {
    const letter = await exportDocx(
      { blocks: paragraphs('x'), footnotes: [] },
      new Map(),
      { ...options, pageSize: 'letter' },
    );

    const section = xml(letter, 'word/document.xml');
    expect(section).toMatch(/<w:pgSz w:w="12240" w:h="15840"/);
    expect(section).toMatch(
      /<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/,
    );
  });

  it('writes the title and no generated author', async () => {
    const files = await exportDocx({
      title: 'Informe',
      blocks: paragraphs('x'),
      footnotes: [],
    });

    const core = xml(files, 'docProps/core.xml');
    expect(core).toContain('<dc:title>Informe</dc:title>');
    expect(core).not.toContain('Un-named');
  });

  it('maps headings to Word heading styles that keep with the next paragraph', async () => {
    const files = await exportDocx({
      blocks: [
        { type: 'heading', level: 2, children: [{ type: 'text', value: 'T' }] },
        ...paragraphs('cuerpo'),
      ],
      footnotes: [],
    });

    expect(xml(files, 'word/document.xml')).toContain(
      '<w:pStyle w:val="Heading2"/>',
    );
    const styles = xml(files, 'word/styles.xml');
    const heading2 =
      /<w:style [^>]*w:styleId="Heading2"[\s\S]*?<\/w:style>/.exec(styles)?.[0];
    expect(heading2).toContain('<w:keepNext/>');
    expect(heading2).toContain('<w:sz w:val="38"/>');
    expect(heading2).toContain('<w:pBdr>');
  });

  it('formats inline text, code, links and footnote references', async () => {
    const document = await body({
      blocks: [
        {
          type: 'paragraph',
          children: [
            { type: 'bold', children: [{ type: 'text', value: 'negrita' }] },
            {
              type: 'italic',
              children: [
                {
                  type: 'strike',
                  children: [{ type: 'text', value: 'tachado' }],
                },
              ],
            },
            { type: 'inlineCode', value: 'x = 1' },
            {
              type: 'link',
              href: 'https://example.com',
              children: [{ type: 'text', value: 'web' }],
            },
            {
              type: 'link',
              href: 'notas.md',
              children: [{ type: 'text', value: 'local' }],
            },
            { type: 'lineBreak' },
            { type: 'footnoteReference', index: 1 },
          ],
        },
      ],
      footnotes: [],
    });

    expect(document).toMatch(/<w:b\/>[\s\S]*?negrita/);
    expect(document).toMatch(/<w:i\/>[\s\S]*?<w:strike\/>[\s\S]*?tachado/);
    expect(document).toMatch(
      /w:ascii="Liberation Mono"[\s\S]*?w:fill="EFF1F3"[\s\S]*?x = 1/,
    );
    const hyperlinks = document.match(/<w:hyperlink [\s\S]*?<\/w:hyperlink>/g);
    expect(hyperlinks).toHaveLength(1);
    expect(hyperlinks?.[0]).toContain('web');
    expect(document).toContain('local');
    expect(document).toContain('<w:br/>');
    expect(document).toMatch(
      /<w:vertAlign w:val="superscript"\/>[\s\S]*?<w:t[^>]*>1<\/w:t>/,
    );
  });

  it('numbers each ordered list from its start index', async () => {
    const files = await exportDocx({
      blocks: [
        {
          type: 'list',
          ordered: true,
          startIndex: 3,
          items: [{ children: paragraphs('tres') }],
        },
        {
          type: 'list',
          ordered: false,
          items: [{ children: paragraphs('viñeta') }],
        },
      ],
      footnotes: [],
    });

    const numbering = xml(files, 'word/numbering.xml');
    expect(numbering).toContain('<w:start w:val="3"/>');
    expect(numbering).toContain('<w:numFmt w:val="decimal"/>');
    expect(numbering).toContain('<w:lvlText w:val="•"/>');
    expect(xml(files, 'word/document.xml').match(/<w:numPr>/g)).toHaveLength(2);
  });

  it('renders task items with native checkboxes instead of a marker', async () => {
    const document = await body({
      blocks: [
        {
          type: 'list',
          ordered: false,
          items: [
            { checked: true, children: paragraphs('hecho') },
            { checked: false, children: paragraphs('pendiente') },
          ],
        },
      ],
      footnotes: [],
    });

    expect(document.match(/<w14:checkbox>/g)).toHaveLength(2);
    expect(document).toContain('<w14:checked w14:val="1"/>');
    expect(document).not.toContain('<w:numPr>');
  });

  it('repeats the header row of tables and aligns columns', async () => {
    const document = await body({
      blocks: [
        {
          type: 'table',
          columns: [{ align: 'right' }, {}],
          header: [
            { children: [{ type: 'text', value: 'A' }] },
            { children: [{ type: 'text', value: 'B' }] },
          ],
          rows: [[{ children: [{ type: 'text', value: '1' }] }]],
        },
      ],
      footnotes: [],
    });

    expect(document).toContain('<w:tblHeader/>');
    expect(document).toContain('<w:jc w:val="right"/>');
    expect(document).toContain('w:fill="F6F8FA"');
    expect(document.match(/<w:tc>/g)).toHaveLength(4);
  });

  it('boxes code blocks in mono font with tabs expanded', async () => {
    const document = await body({
      blocks: [{ type: 'codeBlock', language: 'ts', code: 'a\n\tb' }],
      footnotes: [],
    });

    expect(document).toMatch(/w:ascii="Liberation Mono"/);
    expect(document).toContain('<w:t xml:space="preserve">    b</w:t>');
    expect(document).toContain('w:fill="F6F8FA"');
  });

  it('never leaves two tables adjacent or a cell ending in a table', async () => {
    const document = await body({
      blocks: [
        { type: 'codeBlock', code: 'uno' },
        { type: 'codeBlock', code: 'dos' },
        {
          type: 'blockquote',
          children: [
            {
              type: 'blockquote',
              children: [{ type: 'codeBlock', code: 'tres' }],
            },
          ],
        },
      ],
      footnotes: [],
    });

    expect(document).not.toMatch(/<\/w:tbl>\s*<w:tbl>/);
    expect(document).not.toMatch(/<\/w:tbl>\s*<\/w:tc>/);
    expect(document.match(/<w:tbl>/g)).toHaveLength(5);
  });

  it('indents nested lists by the theme indent and hangs the marker', async () => {
    const document = await body({
      blocks: [
        {
          type: 'list',
          ordered: false,
          items: [
            {
              children: [
                ...paragraphs('uno'),
                {
                  type: 'list',
                  ordered: false,
                  items: [{ children: paragraphs('dos') }],
                },
              ],
            },
          ],
        },
      ],
      footnotes: [],
    });

    expect(document).toMatch(
      /<w:ind w:left="360" w:hanging="360"\/>[\s\S]*?uno/,
    );
    expect(document).toMatch(
      /<w:ind w:left="720" w:hanging="360"\/>[\s\S]*?dos/,
    );
  });

  it('stops nesting blockquotes beyond the maximum depth', async () => {
    const nested = (depth: number): DocumentModel['blocks'] =>
      depth === 0
        ? paragraphs('fondo')
        : [{ type: 'blockquote', children: nested(depth - 1) }];

    const document = await body({ blocks: nested(8), footnotes: [] });

    expect(document.match(/<w:tbl>/g)).toHaveLength(6);
    expect(document).toContain('fondo');
  });

  it('embeds resolved images and replaces missing ones with italic alt text', async () => {
    const image: ResolvedImage = {
      mimeType: 'image/png',
      data: pngBytes(2000, 1000),
      widthPx: 2000,
      heightPx: 1000,
    };
    const files = await exportDocx(
      {
        blocks: [
          {
            type: 'paragraph',
            children: [
              { type: 'image', src: 'big.png', alt: 'Grande' },
              { type: 'image', src: 'missing.png', alt: 'Perdida' },
            ],
          },
        ],
        footnotes: [],
      },
      new Map([['big.png', image]]),
    );

    expect(
      Object.keys(files).some((path) => path.startsWith('word/media/')),
    ).toBe(true);
    const document = xml(files, 'word/document.xml');
    const extent = /<wp:extent cx="(\d+)" cy="(\d+)"\/>/.exec(document);
    const widthEmu = Number(extent?.[1]);
    const heightEmu = Number(extent?.[2]);
    const contentWidthEmu = ((210 - 2 * 25.4) / 25.4) * 914400;
    expect(widthEmu).toBeLessThanOrEqual(contentWidthEmu + 9525);
    expect(widthEmu / heightEmu).toBeCloseTo(2, 1);
    expect(document).toContain('descr="Grande"');
    expect(document).toMatch(/<w:i\/>[\s\S]*?Perdida/);
  });

  it('writes footnotes after a separator with superscript numbers', async () => {
    const document = await body({
      blocks: paragraphs('texto'),
      footnotes: [{ index: 1, children: paragraphs('nota') }],
    });

    const tail = document.slice(document.indexOf('texto'));
    expect(tail).toMatch(
      /<w:pBdr>[\s\S]*<w:vertAlign w:val="superscript"\/>[\s\S]*nota/,
    );
    expect(tail).toContain('<w:sz w:val="18"/>');
  });

  it('reports a failure of the docx library as EXPORT_FAILED', async () => {
    vi.spyOn(Packer, 'toBlob').mockRejectedValue(new Error('zip'));

    const result = await new DocxExporter().export({
      document: { blocks: [], footnotes: [] },
      images: new Map(),
      fonts,
      options,
    });

    expect(result).toEqual({
      ok: false,
      error: { code: 'EXPORT_FAILED', reference: 'docx' },
    });
  });
});
