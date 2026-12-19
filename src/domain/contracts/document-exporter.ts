import type { DocumentModel } from '../models/document-ast';
import type { ExportFormat, ExportOptions } from '../models/export-options';
import type { ConversionError, Result } from '../models/result';
import type { FontSet } from './font-provider';
import type { ResolvedImage } from './image-resolver';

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
