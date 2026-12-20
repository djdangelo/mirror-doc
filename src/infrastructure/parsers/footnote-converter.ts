import type { FootnoteDefinition as MdastFootnoteDefinition } from 'mdast';
import type { FootnoteDefinition } from '@domain/models/document-ast';
import { convertBlocks } from '@infrastructure/parsers/block-converter';
import type { ConversionContext } from '@infrastructure/parsers/conversion-context';

export const convertFootnotes = (
  definitions: ReadonlyMap<string, MdastFootnoteDefinition>,
  context: ConversionContext,
): readonly FootnoteDefinition[] => {
  const converted = new Map<number, FootnoteDefinition>();

  const nextPending = (): readonly [string, number] | undefined =>
    context.footnotes.entries().find(([, index]) => !converted.has(index));

  const drainPending = (): void => {
    for (
      let pending = nextPending();
      pending !== undefined;
      pending = nextPending()
    ) {
      const [identifier, index] = pending;
      const definition = definitions.get(identifier);
      converted.set(index, {
        index,
        children:
          definition === undefined
            ? []
            : convertBlocks(definition.children, context),
      });
    }
  };

  drainPending();
  for (const identifier of definitions.keys()) {
    if (!context.footnotes.has(identifier)) {
      context.footnotes.register(identifier);
      drainPending();
    }
  }

  return [...converted.values()].sort(
    (left, right) => left.index - right.index,
  );
};
