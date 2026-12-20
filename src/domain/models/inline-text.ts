import type { InlineNode } from '@domain/models/document-ast';

const inlineToText = (node: InlineNode): string => {
  switch (node.type) {
    case 'text':
    case 'inlineCode':
      return node.value;
    case 'bold':
    case 'italic':
    case 'strike':
    case 'link':
      return inlineToPlainText(node.children);
    case 'image':
      return node.alt;
    case 'lineBreak':
      return ' ';
    case 'footnoteReference':
      return '';
  }
};

export const inlineToPlainText = (nodes: readonly InlineNode[]): string =>
  nodes.map(inlineToText).join('');
