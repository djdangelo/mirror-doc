import type { Definition, FootnoteDefinition, Nodes, Root } from 'mdast';

export interface MdastIndex {
  readonly definitions: ReadonlyMap<string, Definition>;
  readonly footnoteDefinitions: ReadonlyMap<string, FootnoteDefinition>;
}

const walk = (node: Nodes, visit: (node: Nodes) => void): void => {
  visit(node);
  if ('children' in node) {
    for (const child of node.children) {
      walk(child, visit);
    }
  }
};

export const indexAssociations = (root: Root): MdastIndex => {
  const definitions = new Map<string, Definition>();
  const footnoteDefinitions = new Map<string, FootnoteDefinition>();
  walk(root, (node) => {
    if (node.type === 'definition' && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node);
    }
    if (
      node.type === 'footnoteDefinition' &&
      !footnoteDefinitions.has(node.identifier)
    ) {
      footnoteDefinitions.set(node.identifier, node);
    }
  });
  return { definitions, footnoteDefinitions };
};

export const mdastToString = (node: Nodes): string => {
  if ('value' in node) {
    return node.value;
  }
  if ('children' in node) {
    return node.children.map(mdastToString).join('');
  }
  return '';
};
