import type {
  FootnoteReference,
  Html,
  ImageReference,
  LinkReference,
  PhrasingContent,
} from 'mdast';
import { fidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type { InlineNode } from '@domain/models/document-ast';
import type { ConversionContext } from '@infrastructure/parsers/conversion-context';
import { isLineBreakTag } from '@infrastructure/parsers/raw-html';
import { SOFT_LINE_BREAK } from '@infrastructure/constants/parsers';

export const convertPhrasing = (
  nodes: readonly PhrasingContent[],
  context: ConversionContext,
): readonly InlineNode[] =>
  nodes.flatMap((node) => convertPhrasingNode(node, context));

const convertPhrasingNode = (
  node: PhrasingContent,
  context: ConversionContext,
): readonly InlineNode[] => {
  switch (node.type) {
    case 'text':
      return [
        { type: 'text', value: node.value.replace(SOFT_LINE_BREAK, ' ') },
      ];
    case 'emphasis':
      return [
        { type: 'italic', children: convertPhrasing(node.children, context) },
      ];
    case 'strong':
      return [
        { type: 'bold', children: convertPhrasing(node.children, context) },
      ];
    case 'delete':
      return [
        { type: 'strike', children: convertPhrasing(node.children, context) },
      ];
    case 'inlineCode':
      return [{ type: 'inlineCode', value: node.value }];
    case 'break':
      return [{ type: 'lineBreak' }];
    case 'link':
      return [
        {
          type: 'link',
          href: node.url,
          children: convertPhrasing(node.children, context),
        },
      ];
    case 'image':
      return [{ type: 'image', src: node.url, alt: node.alt ?? '' }];
    case 'linkReference':
      return convertLinkReference(node, context);
    case 'imageReference':
      return convertImageReference(node, context);
    case 'footnoteReference':
      return convertFootnoteReference(node, context);
    case 'html':
      return convertInlineHtml(node, context);
  }
};

const convertLinkReference = (
  node: LinkReference,
  context: ConversionContext,
): readonly InlineNode[] => {
  const children = convertPhrasing(node.children, context);
  const definition = context.definitions.get(node.identifier);
  if (definition === undefined) {
    context.warnings.add(
      fidelityWarning(
        'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        'warning',
        'link',
        node.label ?? node.identifier,
      ),
    );
    return children;
  }
  return [{ type: 'link', href: definition.url, children }];
};

const convertImageReference = (
  node: ImageReference,
  context: ConversionContext,
): readonly InlineNode[] => {
  const alt = node.alt ?? '';
  const definition = context.definitions.get(node.identifier);
  if (definition === undefined) {
    context.warnings.add(
      fidelityWarning(
        'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        'warning',
        'image',
        node.label ?? node.identifier,
      ),
    );
    return [{ type: 'italic', children: [{ type: 'text', value: alt }] }];
  }
  return [{ type: 'image', src: definition.url, alt }];
};

const convertFootnoteReference = (
  node: FootnoteReference,
  context: ConversionContext,
): readonly InlineNode[] => {
  const index = context.footnotes.reference(node.identifier);
  if (index === undefined) {
    const label = node.label ?? node.identifier;
    context.warnings.add(
      fidelityWarning(
        'UNSUPPORTED_SYNTAX_SIMPLIFIED',
        'warning',
        'footnoteReference',
        label,
      ),
    );
    return [{ type: 'text', value: `[^${label}]` }];
  }
  return [{ type: 'footnoteReference', index }];
};

const convertInlineHtml = (
  node: Html,
  context: ConversionContext,
): readonly InlineNode[] => {
  if (isLineBreakTag(node.value)) {
    return [{ type: 'lineBreak' }];
  }
  context.warnings.add(
    fidelityWarning(
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'warning',
      'inlineCode',
      node.value,
    ),
  );
  return [{ type: 'inlineCode', value: node.value }];
};
