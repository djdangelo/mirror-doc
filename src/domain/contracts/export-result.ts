import type { FidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type { ExportFormat } from '@domain/models/export-options';

export interface ExportResult {
  readonly format: ExportFormat;
  readonly fileName: string;
  readonly blob: Blob;
  readonly warnings: readonly FidelityWarning[];
}
