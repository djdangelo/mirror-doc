import { zlibSync } from 'fflate';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FontSet } from '../../../../src/domain/contracts/font-provider';
import type { ResolvedImage } from '../../../../src/domain/contracts/image-resolver';
import type { DocumentModel } from '../../../../src/domain/models/document-ast';
import type { ExportOptions } from '../../../../src/domain/models/export-options';
import { PdfExporter } from '../../../../src/infrastructure/exporters/pdf/pdf-exporter';
import { decodablePngBytes } from '../../images/image-bytes';
import { loadPublicFontSet } from '../../public-fonts';

const options: ExportOptions = {
  format: 'pdf',
  pageSize: 'a4',
  fontFamily: 'open-sans',
};

let fonts: FontSet;

beforeAll(async () => {
  fonts = await loadPublicFontSet('open-sans');
});

const exportPdf = async (
  document: DocumentModel,
  images: ReadonlyMap<string, ResolvedImage> = new Map(),
): Promise<string> => {
  const result = await new PdfExporter().export({
    document,
    images,
    fonts,
    options,
  });
  if (!result.ok) {
    throw new Error(result.error.code);
  }
  expect(result.value.type).toBe('application/pdf');
  return new TextDecoder('latin1').decode(await result.value.arrayBuffer());
};

describe('PdfExporter', () => {
  it('writes a PDF with embedded TrueType fonts, title and links', async () => {
    const pdf = await exportPdf({
      title: 'Informe',
      blocks: [
        {
          type: 'paragraph',
          children: [
            { type: 'text', value: 'Hola ' },
            { type: 'inlineCode', value: 'código' },
            {
              type: 'link',
              href: 'https://example.com',
              children: [{ type: 'text', value: 'web' }],
            },
          ],
        },
      ],
      footnotes: [],
    });

    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf.match(/\/FontFile2/g)).toHaveLength(2);
    expect(pdf).toContain('/Title (Informe)');
    expect(pdf).toContain('/URI (https://example.com)');
  });

  it('adds one PDF page per laid out page', async () => {
    const pdf = await exportPdf({
      blocks: Array.from({ length: 120 }, () => ({
        type: 'paragraph' as const,
        children: [{ type: 'text' as const, value: 'Una línea de texto.' }],
      })),
      footnotes: [],
    });

    expect(pdf.match(/\/Type \/Page\b/g)?.length).toBeGreaterThan(1);
  });

  it('embeds resolved PNG images', async () => {
    const image: ResolvedImage = {
      mimeType: 'image/png',
      data: decodablePngBytes(4, 3, (raw) => zlibSync(raw)),
      widthPx: 4,
      heightPx: 3,
    };

    const pdf = await exportPdf(
      {
        blocks: [
          {
            type: 'paragraph',
            children: [{ type: 'image', src: 'a.png', alt: 'a' }],
          },
        ],
        footnotes: [],
      },
      new Map([['a.png', image]]),
    );

    expect(pdf).toContain('/Subtype /Image');
  });

  it('fails with EXPORT_FAILED when a font cannot be read', async () => {
    const result = await new PdfExporter().export({
      document: { blocks: [], footnotes: [] },
      images: new Map(),
      fonts: { ...fonts, mono: { ...fonts.mono, bold: new Uint8Array(4) } },
      options,
    });

    expect(result).toEqual({
      ok: false,
      error: { code: 'EXPORT_FAILED', reference: 'pdf' },
    });
  });
});
