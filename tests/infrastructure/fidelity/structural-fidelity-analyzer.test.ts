import { describe, expect, it } from 'vitest';
import type {
  BlockNode,
  DocumentModel,
} from '../../../src/domain/models/document-ast';
import type { ExportOptions } from '../../../src/domain/models/export-options';
import { StructuralFidelityAnalyzer } from '../../../src/infrastructure/fidelity/structural-fidelity-analyzer';

const analyzer = new StructuralFidelityAnalyzer();
const options: ExportOptions = {
  format: 'pdf',
  pageSize: 'a4',
  fontFamily: 'liberation-sans',
};
const documentOf = (blocks: readonly BlockNode[]): DocumentModel => ({
  blocks,
  footnotes: [],
});

const nestedLists = (depth: number): BlockNode => {
  const leaf: BlockNode = { type: 'paragraph', children: [] };
  let node: BlockNode = leaf;
  for (let level = 0; level < depth; level += 1) {
    node = { type: 'list', ordered: false, items: [{ children: [node] }] };
  }
  return node;
};

const table = (columnCount: number): BlockNode => ({
  type: 'table',
  columns: Array.from({ length: columnCount }, () => ({})),
  header: Array.from({ length: columnCount }, () => ({ children: [] })),
  rows: [],
});

describe('StructuralFidelityAnalyzer', () => {
  it('reports nothing for a simple document', () => {
    const report = analyzer.analyze(
      documentOf([{ type: 'paragraph', children: [] }]),
      options,
    );
    expect(report).toEqual({ warnings: [], hasWarnings: false });
  });

  it('allows six nesting levels', () => {
    const report = analyzer.analyze(documentOf([nestedLists(6)]), options);
    expect(report.warnings).toEqual([]);
  });

  it('warns once when nesting exceeds six levels', () => {
    const report = analyzer.analyze(documentOf([nestedLists(9)]), options);
    expect(report.warnings).toEqual([
      { code: 'DEEP_NESTING_ADJUSTED', severity: 'info', nodeType: 'list' },
    ]);
  });

  it('counts blockquotes and lists together', () => {
    let node: BlockNode = nestedLists(4);
    for (let level = 0; level < 3; level += 1) {
      node = { type: 'blockquote', children: [node] };
    }
    const report = analyzer.analyze(documentOf([node]), options);
    expect(report.warnings).toEqual([
      { code: 'DEEP_NESTING_ADJUSTED', severity: 'info', nodeType: 'list' },
    ]);
  });

  it('accepts tables whose columns stay at or above 20 mm', () => {
    // A4 content width is 159.2 mm → 7 columns of 22.7 mm.
    const report = analyzer.analyze(documentOf([table(7)]), options);
    expect(report.warnings).toEqual([]);
  });

  it('warns about tables whose columns fall below 20 mm', () => {
    // 8 columns of 19.9 mm.
    const report = analyzer.analyze(documentOf([table(8)]), options);
    expect(report.warnings).toEqual([
      {
        code: 'WIDE_TABLE_TRUNCATED_OR_WRAPPED',
        severity: 'warning',
        nodeType: 'table',
        reference: '8',
      },
    ]);
  });

  it('subtracts the nesting indentation from the table width', () => {
    // 7 columns fit at the root (22.7 mm each) but five blockquotes take
    // 5 × 13 pt ≈ 22.9 mm, leaving 19.5 mm per column.
    let quoted: BlockNode = table(7);
    for (let level = 0; level < 5; level += 1) {
      quoted = { type: 'blockquote', children: [quoted] };
    }
    const report = analyzer.analyze(documentOf([quoted]), options);
    expect(report.warnings.map((warning) => warning.code)).toEqual([
      'WIDE_TABLE_TRUNCATED_OR_WRAPPED',
    ]);
  });

  it('warns about links that cannot navigate, including in footnotes', () => {
    const document: DocumentModel = {
      blocks: [
        {
          type: 'paragraph',
          children: [
            { type: 'link', href: 'https://ok.com', children: [] },
            { type: 'link', href: 'mailto:a@b.c', children: [] },
            { type: 'link', href: './otro.md', children: [] },
          ],
        },
      ],
      footnotes: [
        {
          index: 1,
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'link', href: '#seccion', children: [] }],
            },
          ],
        },
      ],
    };
    const report = analyzer.analyze(document, options);
    expect(report.warnings.map((warning) => warning.reference)).toEqual([
      './otro.md',
      '#seccion',
    ]);
  });
});
