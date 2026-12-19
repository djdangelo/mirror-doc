import {
  type FidelityAnalyzer,
  type FidelityReport,
  type FidelityWarning,
  fidelityReport,
  fidelityWarning,
} from '../../domain/fidelity/fidelity-warnings';
import type {
  BlockNode,
  DocumentModel,
  InlineNode,
} from '../../domain/models/document-ast';
import type { VisitContext } from '../../domain/models/document-visitor';
import { visitDocument } from '../../domain/models/document-visitor';
import type { ExportOptions } from '../../domain/models/export-options';
import { isNavigableHref } from '../../domain/models/link-target';
import { nestedIndentPt } from '../../shared/theme/nesting';
import { contentArea } from '../../shared/theme/page-sizes';
import { theme } from '../../shared/theme/tokens';
import { mmToPt } from '../../shared/theme/units';

const deepNestingWarning = (
  node: BlockNode,
  context: VisitContext,
): FidelityWarning | undefined =>
  (node.type === 'list' || node.type === 'blockquote') &&
  context.containers.length === theme.nesting.maxDepth
    ? fidelityWarning('DEEP_NESTING_ADJUSTED', 'info', node.type)
    : undefined;

const wideTableWarning = (
  node: BlockNode,
  context: VisitContext,
  contentWidthPt: number,
): FidelityWarning | undefined => {
  if (node.type !== 'table' || node.columns.length === 0) {
    return undefined;
  }
  const availablePt = contentWidthPt - nestedIndentPt(context.containers);
  const columnPt = availablePt / node.columns.length;
  return columnPt < mmToPt(theme.table.minColumnWidthMm)
    ? fidelityWarning(
        'WIDE_TABLE_TRUNCATED_OR_WRAPPED',
        'warning',
        'table',
        String(node.columns.length),
      )
    : undefined;
};

const linkTargetWarning = (node: InlineNode): FidelityWarning | undefined =>
  node.type === 'link' && !isNavigableHref(node.href)
    ? fidelityWarning(
        'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        'info',
        'link',
        node.href,
      )
    : undefined;

export class StructuralFidelityAnalyzer implements FidelityAnalyzer {
  analyze(document: DocumentModel, options: ExportOptions): FidelityReport {
    const contentWidthPt = contentArea(options.pageSize).widthPt;
    const warnings: FidelityWarning[] = [];
    const collect = (warning: FidelityWarning | undefined): void => {
      if (warning !== undefined) {
        warnings.push(warning);
      }
    };
    visitDocument(document, {
      block: (node, context) => {
        collect(deepNestingWarning(node, context));
        collect(wideTableWarning(node, context, contentWidthPt));
      },
      inline: (node) => {
        collect(linkTargetWarning(node));
      },
    });
    return fidelityReport(warnings);
  }
}
