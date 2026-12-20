import type { DocumentModel } from '@domain/models/document-ast';
import type {
  ExportFormat,
  ExportOptions,
} from '@domain/models/export-options';
import type { ConversionError, Result } from '@domain/models/result';
import type { FontSet } from '@domain/contracts/font-provider';
import type { ResolvedImage } from '@domain/contracts/image-resolver';

export interface ExportInput {
  readonly document: DocumentModel;
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly fonts: FontSet;
  readonly options: ExportOptions;
}

export interface DocumentExporter {
  readonly format: ExportFormat;
  export(input: ExportInput): Promise<Result<Blob, ConversionError>>;
}
