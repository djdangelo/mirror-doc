export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type TextAlignment = 'left' | 'center' | 'right';

export type InlineNode =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'bold'; readonly children: readonly InlineNode[] }
  | { readonly type: 'italic'; readonly children: readonly InlineNode[] }
  | { readonly type: 'strike'; readonly children: readonly InlineNode[] }
  | { readonly type: 'inlineCode'; readonly value: string }
  | {
      readonly type: 'link';
      readonly href: string;
      readonly children: readonly InlineNode[];
    }
  | { readonly type: 'image'; readonly src: string; readonly alt: string }
  | { readonly type: 'lineBreak' }
  | { readonly type: 'footnoteReference'; readonly index: number };

export interface ListItemNode {
  readonly checked?: boolean;
  readonly children: readonly BlockNode[];
}

export interface TableColumn {
  readonly align?: TextAlignment;
}

export interface TableCell {
  readonly children: readonly InlineNode[];
}

export type BlockNode =
  | {
      readonly type: 'heading';
      readonly level: HeadingLevel;
      readonly children: readonly InlineNode[];
    }
  | { readonly type: 'paragraph'; readonly children: readonly InlineNode[] }
  | { readonly type: 'blockquote'; readonly children: readonly BlockNode[] }
  | {
      readonly type: 'codeBlock';
      readonly language?: string;
      readonly code: string;
    }
  | {
      readonly type: 'list';
      readonly ordered: boolean;
      readonly startIndex?: number;
      readonly items: readonly ListItemNode[];
    }
  | {
      readonly type: 'table';
      readonly columns: readonly TableColumn[];
      readonly header: readonly TableCell[];
      readonly rows: readonly (readonly TableCell[])[];
    }
  | { readonly type: 'thematicBreak' };

export type BlockNodeType = BlockNode['type'];

export type InlineNodeType = InlineNode['type'];

export type NodeType = BlockNodeType | InlineNodeType;

export interface FootnoteDefinition {
  readonly index: number;
  readonly children: readonly BlockNode[];
}

export interface DocumentModel {
  readonly title?: string;
  readonly blocks: readonly BlockNode[];
  readonly footnotes: readonly FootnoteDefinition[];
}
