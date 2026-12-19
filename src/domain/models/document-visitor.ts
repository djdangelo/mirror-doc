import type { BlockNode, DocumentModel, InlineNode } from './document-ast';

export type ContainerKind = 'list' | 'blockquote';

export interface VisitContext {
  readonly containers: readonly ContainerKind[];
}

export interface DocumentVisitor {
  readonly block?: (node: BlockNode, context: VisitContext) => void;
  readonly inline?: (node: InlineNode, context: VisitContext) => void;
}

const visitInlines = (
  nodes: readonly InlineNode[],
  context: VisitContext,
  visitor: DocumentVisitor,
): void => {
  for (const node of nodes) {
    visitor.inline?.(node, context);
    if ('children' in node) {
      visitInlines(node.children, context, visitor);
    }
  }
};

const nest = (context: VisitContext, kind: ContainerKind): VisitContext => ({
  containers: [...context.containers, kind],
});

const visitBlocks = (
  blocks: readonly BlockNode[],
  context: VisitContext,
  visitor: DocumentVisitor,
): void => {
  for (const block of blocks) {
    visitBlock(block, context, visitor);
  }
};

const visitBlock = (
  block: BlockNode,
  context: VisitContext,
  visitor: DocumentVisitor,
): void => {
  visitor.block?.(block, context);
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      visitInlines(block.children, context, visitor);
      return;
    case 'blockquote':
      visitBlocks(block.children, nest(context, 'blockquote'), visitor);
      return;
    case 'list': {
      const inner = nest(context, 'list');
      for (const item of block.items) {
        visitBlocks(item.children, inner, visitor);
      }
      return;
    }
    case 'table':
      for (const cell of [...block.header, ...block.rows.flat()]) {
        visitInlines(cell.children, context, visitor);
      }
      return;
    case 'codeBlock':
    case 'thematicBreak':
      return;
  }
};

const ROOT_CONTEXT: VisitContext = { containers: [] };

export const visitDocument = (
  document: DocumentModel,
  visitor: DocumentVisitor,
): void => {
  visitBlocks(document.blocks, ROOT_CONTEXT, visitor);
  for (const footnote of document.footnotes) {
    visitBlocks(footnote.children, ROOT_CONTEXT, visitor);
  }
};
