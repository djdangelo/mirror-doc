import type { DocumentModel } from '../domain/models/document-ast';
import { visitDocument } from '../domain/models/document-visitor';

export const collectImageSources = (
  document: DocumentModel,
): readonly string[] => {
  const sources = new Set<string>();
  visitDocument(document, {
    inline: (node) => {
      if (node.type === 'image') {
        sources.add(node.src);
      }
    },
  });
  return [...sources];
};
