import type { FidelityWarning } from '../fidelity/fidelity-warnings';
import type { DocumentModel } from '../models/document-ast';

export interface ParseResult {
  readonly document: DocumentModel;
  readonly warnings: readonly FidelityWarning[];
}

export interface MarkdownParser {
  parse(rawMarkdown: string): ParseResult;
}
