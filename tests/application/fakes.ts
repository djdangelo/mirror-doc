// Implementaciones falsas de los contratos del dominio para probar la capa de aplicación.
import type {
  DocumentExporter,
  ExportInput,
} from '@domain/contracts/document-exporter';
import type {
  FontFaces,
  FontProvider,
  FontSet,
} from '@domain/contracts/font-provider';
import type {
  ImageResolution,
  ImageResolver,
  ResolvedImage,
} from '@domain/contracts/image-resolver';
import type {
  MarkdownParser,
  ParseResult,
} from '@domain/contracts/markdown-parser';
import {
  type FidelityAnalyzer,
  type FidelityWarning,
  type GlyphCoverageAnalyzer,
  fidelityReport,
} from '@domain/fidelity/fidelity-warnings';
import type { ExportFormat } from '@domain/models/export-options';
import type { ConversionError, Result } from '@domain/models/result';
import { ok } from '@domain/models/result';

export const pngImage: ResolvedImage = {
  mimeType: 'image/png',
  data: new Uint8Array([1, 2, 3]),
  widthPx: 10,
  heightPx: 20,
};

const faces = (familyName: string): FontFaces => ({
  familyName,
  regular: new Uint8Array(),
  bold: new Uint8Array(),
  italic: new Uint8Array(),
  boldItalic: new Uint8Array(),
  supportedCodePoints: new Set(),
});

export const fontSet: FontSet = {
  body: faces('Body'),
  mono: faces('Mono'),
};

export const fixedParser = (result: ParseResult): MarkdownParser => ({
  parse: () => result,
});

export class MapImageResolver implements ImageResolver {
  readonly requested: string[] = [];

  constructor(
    private readonly resolutions: ReadonlyMap<string, ImageResolution>,
  ) {}

  resolve(source: string): Promise<ImageResolution> {
    this.requested.push(source);
    return Promise.resolve(
      this.resolutions.get(source) ?? {
        status: 'failed',
        code: 'LOCAL_IMAGE_PATH_UNRESOLVED',
      },
    );
  }
}

export const fixedAnalyzer = (
  warnings: readonly FidelityWarning[],
): FidelityAnalyzer => ({ analyze: () => fidelityReport(warnings) });

export const fixedGlyphAnalyzer = (
  warnings: readonly FidelityWarning[],
): GlyphCoverageAnalyzer => ({ analyze: () => warnings });

export const fixedFontProvider = (
  result: Result<FontSet, ConversionError>,
): FontProvider => ({ load: () => Promise.resolve(result) });

export class RecordingExporter implements DocumentExporter {
  readonly inputs: ExportInput[] = [];

  constructor(
    readonly format: ExportFormat,
    private readonly result: Result<Blob, ConversionError> = ok(
      new Blob([format]),
    ),
  ) {}

  export(input: ExportInput): Promise<Result<Blob, ConversionError>> {
    this.inputs.push(input);
    return Promise.resolve(this.result);
  }
}
