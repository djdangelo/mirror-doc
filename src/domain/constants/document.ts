import type { HeadingLevel, TableCell } from '@domain/models/document-ast';
import type { VisitContext } from '@domain/models/document-visitor';

export const ROOT_VISIT_CONTEXT: VisitContext = { containers: [] };

export const EMPTY_TABLE_CELL: TableCell = { children: [] };

export const HEADING_LEVELS: readonly HeadingLevel[] = [1, 2, 3, 4, 5, 6];
