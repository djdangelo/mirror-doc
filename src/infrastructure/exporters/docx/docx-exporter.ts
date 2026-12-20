import { Packer } from 'docx';
import type {
  DocumentExporter,
  ExportInput,
} from '@domain/contracts/document-exporter';
import type { ExportFormat } from '@domain/models/export-options';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '@domain/models/result';
import { buildDocxDocument } from '@infrastructure/exporters/docx/docx-document-builder';

export class DocxExporter implements DocumentExporter {
  readonly format: ExportFormat = 'docx';

  async export(input: ExportInput): Promise<Result<Blob, ConversionError>> {
    try {
      return ok(await Packer.toBlob(buildDocxDocument(input)));
    } catch {
      return err(conversionError('EXPORT_FAILED', this.format));
    }
  }
}
