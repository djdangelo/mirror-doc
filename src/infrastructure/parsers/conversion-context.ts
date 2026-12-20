import type { Definition } from 'mdast';
import type { FootnoteRegistry } from '@infrastructure/parsers/footnote-registry';
import type { WarningCollector } from '@infrastructure/parsers/warning-collector';

export interface ConversionContext {
  readonly definitions: ReadonlyMap<string, Definition>;
  readonly footnotes: FootnoteRegistry;
  readonly warnings: WarningCollector;
}
