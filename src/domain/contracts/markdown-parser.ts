import type { FidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type { DocumentModel } from '@domain/models/document-ast';

export interface ParseResult {
  readonly document: DocumentModel;
  readonly warnings: readonly FidelityWarning[];
}

export interface MarkdownParser {
  parse(rawMarkdown: string): ParseResult;
}
