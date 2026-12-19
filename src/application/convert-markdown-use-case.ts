import type { DocumentExporter } from '../domain/contracts/document-exporter';
import type { ExportResult } from '../domain/contracts/export-result';
import type { FontProvider } from '../domain/contracts/font-provider';
import type {
  ImageResolver,
  SessionFile,
} from '../domain/contracts/image-resolver';
import type { MarkdownParser } from '../domain/contracts/markdown-parser';
import type {
  FidelityAnalyzer,
  GlyphCoverageAnalyzer,
} from '../domain/fidelity/fidelity-warnings';
import type { ExportOptions } from '../domain/models/export-options';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '../domain/models/result';
import { collectImageSources } from './collect-image-sources';
import { exportFileName } from './export-file-name';
import { resolveImages } from './resolve-images';

export interface ConvertMarkdownRequest {
  readonly rawMarkdown: string;
  readonly sessionFiles: readonly SessionFile[];
  readonly sourceFileName?: string;
  readonly options: ExportOptions;
}

export interface ConvertMarkdownDependencies {
  readonly parser: MarkdownParser;
  readonly imageResolver: ImageResolver;
  readonly fidelityAnalyzer: FidelityAnalyzer;
  readonly glyphCoverageAnalyzer: GlyphCoverageAnalyzer;
  readonly fontProvider: FontProvider;
  readonly exporters: readonly DocumentExporter[];
}

export class ConvertMarkdownUseCase {
  constructor(private readonly dependencies: ConvertMarkdownDependencies) {}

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

    const parsed = this.dependencies.parser.parse(request.rawMarkdown);
    const { document } = parsed;
    const resolved = await resolveImages(
      this.dependencies.imageResolver,
      collectImageSources(document),
      request.sessionFiles,
    );
    const structural = this.dependencies.fidelityAnalyzer.analyze(
      document,
      options,
    );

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
      images: resolved.images,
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
      warnings: [
        ...parsed.warnings,
        ...resolved.warnings,
        ...structural.warnings,
        ...glyphWarnings,
      ],
    });
  }
}
