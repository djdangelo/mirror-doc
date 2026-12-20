import type { FontSet } from '@domain/contracts/font-provider';
import type { DocumentModel, NodeType } from '@domain/models/document-ast';
import type { ExportOptions } from '@domain/models/export-options';

export type FidelityIssueCode =
  | 'LOCAL_IMAGE_PATH_UNRESOLVED'
  | 'REMOTE_IMAGE_FETCH_FAILED'
  | 'IMAGE_FORMAT_UNSUPPORTED'
  | 'WIDE_TABLE_TRUNCATED_OR_WRAPPED'
  | 'UNSUPPORTED_SYNTAX_SIMPLIFIED'
  | 'DEEP_NESTING_ADJUSTED'
  | 'GLYPH_UNSUPPORTED';

export type FidelitySeverity = 'info' | 'warning';

export interface FidelityWarning {
  readonly code: FidelityIssueCode;
  readonly severity: FidelitySeverity;
  readonly nodeType: NodeType;
  readonly reference?: string;
}

export interface FidelityReport {
  readonly warnings: readonly FidelityWarning[];
  readonly hasWarnings: boolean;
}

export interface FidelityAnalyzer {
  analyze(document: DocumentModel, options: ExportOptions): FidelityReport;
}

export interface GlyphCoverageAnalyzer {
  analyze(document: DocumentModel, fonts: FontSet): readonly FidelityWarning[];
}

export const fidelityWarning = (
  code: FidelityIssueCode,
  severity: FidelitySeverity,
  nodeType: NodeType,
  reference?: string,
): FidelityWarning =>
  reference === undefined
    ? { code, severity, nodeType }
    : { code, severity, nodeType, reference };

export const fidelityReport = (
  warnings: readonly FidelityWarning[],
): FidelityReport => ({ warnings, hasWarnings: warnings.length > 0 });
