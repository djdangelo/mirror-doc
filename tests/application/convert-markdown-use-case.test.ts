import { describe, expect, it } from 'vitest';
import {
  type ConvertMarkdownDependencies,
  ConvertMarkdownUseCase,
} from '../../src/application/convert-markdown-use-case';
import type { ParseResult } from '../../src/domain/contracts/markdown-parser';
import { fidelityWarning } from '../../src/domain/fidelity/fidelity-warnings';
import type { ExportOptions } from '../../src/domain/models/export-options';
import { err, ok } from '../../src/domain/models/result';
import {
  MapImageResolver,
  RecordingExporter,
  fixedAnalyzer,
  fixedFontProvider,
  fixedGlyphAnalyzer,
  fixedParser,
  fontSet,
  pngImage,
} from './fakes';

const parsed: ParseResult = {
  document: {
    title: 'Mi Título',
    blocks: [
      {
        type: 'paragraph',
        children: [
          { type: 'image', src: 'ok.png', alt: 'ok' },
          { type: 'image', src: 'missing.png', alt: 'missing' },
          { type: 'image', src: 'ok.png', alt: 'otra vez' },
        ],
      },
    ],
    footnotes: [],
  },
  warnings: [
    fidelityWarning(
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'warning',
      'inlineCode',
      '<b>',
    ),
  ],
};

const pdfOptions: ExportOptions = {
  format: 'pdf',
  pageSize: 'letter',
  fontFamily: 'lato',
};

const build = (overrides: Partial<ConvertMarkdownDependencies> = {}) => {
  const imageResolver = new MapImageResolver(
    new Map([['ok.png', { status: 'resolved', image: pngImage }]]),
  );
  const pdf = new RecordingExporter('pdf');
  const docx = new RecordingExporter('docx');
  const useCase = new ConvertMarkdownUseCase({
    parser: fixedParser(parsed),
    imageResolver,
    fidelityAnalyzer: fixedAnalyzer([
      fidelityWarning('DEEP_NESTING_ADJUSTED', 'info', 'list'),
    ]),
    glyphCoverageAnalyzer: fixedGlyphAnalyzer([
      fidelityWarning('GLYPH_UNSUPPORTED', 'warning', 'text', '😀'),
    ]),
    fontProvider: fixedFontProvider(ok(fontSet)),
    exporters: [docx, pdf],
    ...overrides,
  });
  return { useCase, imageResolver, pdf, docx };
};

describe('ConvertMarkdownUseCase', () => {
  it('exports with the exporter of the chosen format', async () => {
    const { useCase, pdf, docx } = build();
    const result = await useCase.execute({
      rawMarkdown: '# x',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(result.ok).toBe(true);
    expect(pdf.inputs).toHaveLength(1);
    expect(docx.inputs).toHaveLength(0);
    expect(pdf.inputs[0]?.options).toBe(pdfOptions);
    expect(pdf.inputs[0]?.fonts).toBe(fontSet);
    expect(pdf.inputs[0]?.document).toBe(parsed.document);
  });

  it('resolves each image once and passes only the resolved ones', async () => {
    const { useCase, imageResolver, pdf } = build();
    await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(imageResolver.requested).toEqual(['ok.png', 'missing.png']);
    expect([...(pdf.inputs[0]?.images.keys() ?? [])]).toEqual(['ok.png']);
  });

  it('merges every warning in pipeline order', async () => {
    const { useCase } = build();
    const result = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(
      result.ok && result.value.warnings.map((warning) => warning.code),
    ).toEqual([
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'LOCAL_IMAGE_PATH_UNRESOLVED',
      'DEEP_NESTING_ADJUSTED',
      'GLYPH_UNSUPPORTED',
    ]);
    expect(result.ok && result.value.warnings[1]).toEqual({
      code: 'LOCAL_IMAGE_PATH_UNRESOLVED',
      severity: 'warning',
      nodeType: 'image',
      reference: 'missing.png',
    });
  });

  it('names the file after the loaded .md or else the title', async () => {
    const { useCase } = build();
    const fromFile = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      sourceFileName: 'notas.md',
      options: pdfOptions,
    });
    const fromTitle = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: { ...pdfOptions, format: 'docx' },
    });
    expect(fromFile.ok && fromFile.value.fileName).toBe('notas.pdf');
    expect(fromTitle.ok && fromTitle.value.fileName).toBe('mi-titulo.docx');
    expect(fromTitle.ok && fromTitle.value.format).toBe('docx');
  });

  it('returns the font error without exporting', async () => {
    const { useCase, pdf } = build({
      fontProvider: fixedFontProvider(
        err({ code: 'FONT_LOAD_FAILED', reference: 'lato' }),
      ),
    });
    const result = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(result).toEqual({
      ok: false,
      error: { code: 'FONT_LOAD_FAILED', reference: 'lato' },
    });
    expect(pdf.inputs).toHaveLength(0);
  });

  it('returns the exporter error', async () => {
    const failing = new RecordingExporter(
      'pdf',
      err({ code: 'EXPORT_FAILED' }),
    );
    const { useCase } = build({ exporters: [failing] });
    const result = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(result).toEqual({ ok: false, error: { code: 'EXPORT_FAILED' } });
  });

  it('fails with EXPORT_FAILED when no exporter handles the format', async () => {
    const { useCase } = build({ exporters: [new RecordingExporter('docx')] });
    const result = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: pdfOptions,
    });
    expect(result).toEqual({
      ok: false,
      error: { code: 'EXPORT_FAILED', reference: 'pdf' },
    });
  });
});
