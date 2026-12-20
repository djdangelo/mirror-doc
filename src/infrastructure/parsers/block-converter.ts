import type { Html, List, ListItem, RootContent, Table, TableRow } from 'mdast';
import { fidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type {
  BlockNode,
  ListItemNode,
  TableCell,
  TableColumn,
} from '@domain/models/document-ast';
import type { ConversionContext } from '@infrastructure/parsers/conversion-context';
import { convertPhrasing } from '@infrastructure/parsers/inline-converter';
import { mdastToString } from '@infrastructure/parsers/mdast-index';
import { firstLine, isLineBreakTag } from '@infrastructure/parsers/raw-html';

export const convertBlocks = (
  nodes: readonly RootContent[],
  context: ConversionContext,
): readonly BlockNode[] => nodes.flatMap((node) => convertBlock(node, context));

const convertBlock = (
  node: RootContent,
  context: ConversionContext,
): readonly BlockNode[] => {
  switch (node.type) {
    case 'heading':
      return [
        {
          type: 'heading',
          level: node.depth,
          children: convertPhrasing(node.children, context),
        },
      ];
    case 'paragraph':
      return [
        {
          type: 'paragraph',
          children: convertPhrasing(node.children, context),
        },
      ];
    case 'blockquote':
      return [
        { type: 'blockquote', children: convertBlocks(node.children, context) },
      ];
    case 'code':
      return [
        node.lang === null || node.lang === undefined || node.lang === ''
          ? { type: 'codeBlock', code: node.value }
          : { type: 'codeBlock', language: node.lang, code: node.value },
      ];
    case 'list':
      return [convertList(node, context)];
    case 'table':
      return convertTable(node, context);
    case 'thematicBreak':
      return [{ type: 'thematicBreak' }];
    case 'html':
      return convertBlockHtml(node, context);
    case 'definition':
    case 'footnoteDefinition':
    case 'yaml':
      return [];
    default:
      return convertUnexpected(node, context);
  }
};

const convertList = (node: List, context: ConversionContext): BlockNode => {
  const items = node.children.map((item) => convertListItem(item, context));
  const ordered = node.ordered === true;
  return ordered && typeof node.start === 'number'
    ? { type: 'list', ordered, startIndex: node.start, items }
    : { type: 'list', ordered, items };
};

const convertListItem = (
  item: ListItem,
  context: ConversionContext,
): ListItemNode => {
  const children = convertBlocks(item.children, context);
  return typeof item.checked === 'boolean'
    ? { checked: item.checked, children }
    : { children };
};

const convertRowCells = (
  row: TableRow,
  context: ConversionContext,
): readonly TableCell[] =>
  row.children.map((cell) => ({
    children: convertPhrasing(cell.children, context),
  }));

const fitRow = (
  cells: readonly TableCell[],
  columnCount: number,
): readonly TableCell[] =>
  Array.from(
    { length: columnCount },
    (_, index): TableCell => cells[index] ?? { children: [] },
  );

const convertTable = (
  node: Table,
  context: ConversionContext,
): readonly BlockNode[] => {
  const [headerRow, ...bodyRows] = node.children;
  if (headerRow === undefined) {
    return [];
  }
  const header = convertRowCells(headerRow, context);
  const columns = header.map((_, index): TableColumn => {
    const align = node.align?.[index];
    return align === null || align === undefined ? {} : { align };
  });
  const rawRows = bodyRows.map((row) => convertRowCells(row, context));
  if (rawRows.some((cells) => cells.length > columns.length)) {
    context.warnings.add(
      fidelityWarning('UNSUPPORTED_SYNTAX_SIMPLIFIED', 'warning', 'table'),
    );
  }
  const rows = rawRows.map((cells) => fitRow(cells, columns.length));
  return [{ type: 'table', columns, header, rows }];
};

const convertBlockHtml = (
  node: Html,
  context: ConversionContext,
): readonly BlockNode[] => {
  if (isLineBreakTag(node.value)) {
    return [{ type: 'paragraph', children: [{ type: 'lineBreak' }] }];
  }
  context.warnings.add(
    fidelityWarning(
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'warning',
      'codeBlock',
      firstLine(node.value),
    ),
  );
  return [{ type: 'codeBlock', language: 'html', code: node.value }];
};

const convertUnexpected = (
  node: RootContent,
  context: ConversionContext,
): readonly BlockNode[] => {
  context.warnings.add(
    fidelityWarning(
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'warning',
      'paragraph',
      node.type,
    ),
  );
  return [
    {
      type: 'paragraph',
      children: [{ type: 'text', value: mdastToString(node) }],
    },
  ];
};
