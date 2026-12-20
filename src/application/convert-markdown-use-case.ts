import type { DocumentExporter } from '@domain/contracts/document-exporter';
import type { ExportResult } from '@domain/contracts/export-result';
import type { FontProvider } from '@domain/contracts/font-provider';
import type { GlyphCoverageAnalyzer } from '@domain/fidelity/fidelity-warnings';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '@domain/models/result';
import { exportFileName } from '@application/export-file-name';
import {
  type PrepareDocumentDependencies,
  type PrepareDocumentRequest,
  PrepareDocumentUseCase,
} from '@application/prepare-document';

export interface ConvertMarkdownRequest extends PrepareDocumentRequest {
  readonly sourceFileName?: string;
}

export interface ConvertMarkdownDependencies extends PrepareDocumentDependencies {
  readonly glyphCoverageAnalyzer: GlyphCoverageAnalyzer;
  readonly fontProvider: FontProvider;
  readonly exporters: readonly DocumentExporter[];
}

export class ConvertMarkdownUseCase {
  private readonly prepare: PrepareDocumentUseCase;

  constructor(private readonly dependencies: ConvertMarkdownDependencies) {
    this.prepare = new PrepareDocumentUseCase(dependencies);
  }

  async execute(
    request: ConvertMarkdownRequest,
  ): Promise<Result<ExportResult, ConversionError>> {
    const { options } = request;
    const exporter = this.dependencies.exporters.find(
      (candidate) => candidate.format === options.format,
    );
    if (exporter === undefined) {
      return err(conversionError('EXPORT_FAILED', options.format));
    }

    const prepared = await this.prepare.execute(request);
    const { document } = prepared;

    const fonts = await this.dependencies.fontProvider.load(options.fontFamily);
    if (!fonts.ok) {
      return fonts;
    }
    const glyphWarnings = this.dependencies.glyphCoverageAnalyzer.analyze(
      document,
      fonts.value,
    );

    const exported = await exporter.export({
      document,
      images: prepared.images,
      fonts: fonts.value,
      options,
    });
    if (!exported.ok) {
      return exported;
    }

    return ok({
      format: options.format,
      fileName: exportFileName(
        request.sourceFileName,
        document.title,
        options.format,
      ),
      blob: exported.value,
      warnings: [...prepared.warnings, ...glyphWarnings],
    });
  }
}
