import type { FontFaceStyle } from '@domain/contracts/font-provider';
import type { HeadingLevel } from '@domain/models/document-ast';
import type { PreviewContext } from '@presentation/preview/preview-renderer';

export const PREVIEW_FAMILY_PREFIX = 'mirror-doc';

export const FACE_DESCRIPTORS: Readonly<
  Record<FontFaceStyle, FontFaceDescriptors>
> = {
  regular: { weight: 'normal', style: 'normal' },
  bold: { weight: 'bold', style: 'normal' },
  italic: { weight: 'normal', style: 'italic' },
  boldItalic: { weight: 'bold', style: 'italic' },
};

export const HEADING_TAGS = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const satisfies Readonly<
  Record<HeadingLevel, keyof HTMLElementTagNameMap>
>;

export const ROOT_PREVIEW_CONTEXT: PreviewContext = {
  depth: 0,
  listDepth: 0,
  inListItem: false,
};

export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export const LINK_TARGET = '_blank';

export const LINK_REL = 'noopener noreferrer';

export const PREVIEW_CLASSES = {
  page: 'md-page',
  paragraph: 'md-p',
  headingRule: 'md-rule',
  codeBlock: 'md-code-block',
  thematicBreak: 'md-hr',
  quote: 'md-quote',
  list: 'md-list',
  flat: 'md-flat',
  listItem: 'md-li',
  task: 'md-task',
  checkbox: 'md-checkbox',
  table: 'md-table',
  footnotes: 'md-footnotes',
  footnoteSeparator: 'md-footnote-separator',
  inlineCode: 'md-inline-code',
  superscript: 'md-sup',
  link: 'md-link',
  image: 'md-img',
} as const;

export const HEADING_CLASSES = {
  1: 'md-h1',
  2: 'md-h2',
  3: 'md-h3',
  4: 'md-h4',
  5: 'md-h5',
  6: 'md-h6',
} as const satisfies Readonly<Record<HeadingLevel, string>>;

export const CSS_UNITS = {
  pt: 'pt',
  mm: 'mm',
  em: 'em',
  percent: '%',
} as const;

export const PERCENT_SCALE = 100;
