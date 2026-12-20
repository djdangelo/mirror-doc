import type {
  DocumentExporter,
  ExportInput,
} from '@domain/contracts/document-exporter';
import type { FontFaces } from '@domain/contracts/font-provider';
import type { ExportFormat } from '@domain/models/export-options';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '@domain/models/result';
import { readFontMetrics } from '@infrastructure/fonts/truetype-metrics';
import { layoutDocument } from '@infrastructure/exporters/pdf/layout/document-layout';
import {
  type FaceMetrics,
  TextMeasurer,
} from '@infrastructure/exporters/pdf/layout/text-measurer';
import { renderPdf } from '@infrastructure/exporters/pdf/render/jspdf-renderer';

const faceMetrics = (faces: FontFaces): FaceMetrics | undefined => {
  const regular = readFontMetrics(faces.regular);
  const bold = readFontMetrics(faces.bold);
  const italic = readFontMetrics(faces.italic);
  const boldItalic = readFontMetrics(faces.boldItalic);
  return regular === undefined ||
    bold === undefined ||
    italic === undefined ||
    boldItalic === undefined
    ? undefined
    : { regular, bold, italic, boldItalic };
};

export class PdfExporter implements DocumentExporter {
  readonly format: ExportFormat = 'pdf';

  export(input: ExportInput): Promise<Result<Blob, ConversionError>> {
    return Promise.resolve(this.build(input));
  }

  private build(input: ExportInput): Result<Blob, ConversionError> {
    const failure = err(conversionError('EXPORT_FAILED', this.format));
    const body = faceMetrics(input.fonts.body);
    const mono = faceMetrics(input.fonts.mono);
    if (body === undefined || mono === undefined) {
      return failure;
    }
    try {
      const layout = layoutDocument({
        document: input.document,
        images: input.images,
        pageSize: input.options.pageSize,
        measurer: new TextMeasurer({ body, mono }),
      });
      return ok(renderPdf(layout, input.fonts, input.document.title));
    } catch {
      return failure;
    }
  }
}
