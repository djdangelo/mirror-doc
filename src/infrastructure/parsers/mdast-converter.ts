import type { Root } from 'mdast';
import type { ParseResult } from '@domain/contracts/markdown-parser';
import { fidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type {
  BlockNode,
  DocumentModel,
  FootnoteDefinition,
} from '@domain/models/document-ast';
import { inlineToPlainText } from '@domain/models/inline-text';
import { convertBlocks } from '@infrastructure/parsers/block-converter';
import type { ConversionContext } from '@infrastructure/parsers/conversion-context';
import { FootnoteRegistry } from '@infrastructure/parsers/footnote-registry';
import { convertFootnotes } from '@infrastructure/parsers/footnote-converter';
import {
  type FrontMatter,
  readFrontMatter,
} from '@infrastructure/parsers/front-matter';
import { indexAssociations } from '@infrastructure/parsers/mdast-index';
import { WarningCollector } from '@infrastructure/parsers/warning-collector';

const firstHeadingTitle = (
  blocks: readonly BlockNode[],
): string | undefined => {
  for (const block of blocks) {
    if (block.type === 'heading' && block.level === 1) {
      const text = inlineToPlainText(block.children).trim();
      return text === '' ? undefined : text;
    }
  }
  return undefined;
};

const frontMatterBlocks = (
  frontMatter: FrontMatter,
  context: ConversionContext,
): readonly BlockNode[] => {
  if (frontMatter.status !== 'invalid') {
    return [];
  }
  context.warnings.add(
    fidelityWarning('UNSUPPORTED_SYNTAX_SIMPLIFIED', 'warning', 'codeBlock'),
  );
  return [{ type: 'codeBlock', language: 'yaml', code: frontMatter.source }];
};

const buildDocument = (
  title: string | undefined,
  blocks: readonly BlockNode[],
  footnotes: readonly FootnoteDefinition[],
): DocumentModel =>
  title === undefined ? { blocks, footnotes } : { title, blocks, footnotes };

export const convertRoot = (root: Root): ParseResult => {
  const index = indexAssociations(root);
  const context: ConversionContext = {
    definitions: index.definitions,
    footnotes: new FootnoteRegistry(new Set(index.footnoteDefinitions.keys())),
    warnings: new WarningCollector(),
  };
  const frontMatter = readFrontMatter(root);
  const blocks = [
    ...frontMatterBlocks(frontMatter, context),
    ...convertBlocks(root.children, context),
  ];
  const footnotes = convertFootnotes(index.footnoteDefinitions, context);
  const title =
    (frontMatter.status === 'parsed' ? frontMatter.title : undefined) ??
    firstHeadingTitle(blocks);
  return {
    document: buildDocument(title, blocks, footnotes),
    warnings: context.warnings.list(),
  };
};
