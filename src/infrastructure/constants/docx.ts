import {
  AlignmentType,
  BorderStyle,
  HeadingLevel as DocxHeadingLevel,
  type IBorderOptions,
} from 'docx';
import type { HeadingLevel, TextAlignment } from '@domain/models/document-ast';

export const TWIPS_PER_PT = 20;

export const HALF_POINTS_PER_PT = 2;

export const EIGHTHS_PER_PT = 8;

export const AUTO_LINE_UNIT = 240;

export const HEADING_STYLES = {
  1: DocxHeadingLevel.HEADING_1,
  2: DocxHeadingLevel.HEADING_2,
  3: DocxHeadingLevel.HEADING_3,
  4: DocxHeadingLevel.HEADING_4,
  5: DocxHeadingLevel.HEADING_5,
  6: DocxHeadingLevel.HEADING_6,
} as const satisfies Record<HeadingLevel, string>;

export const CELL_END_SPACER_PT = 0.05;

export const NO_BORDER: IBorderOptions = { style: BorderStyle.NONE, size: 0 };

export const ORDERED_LEVEL_TEXT = '%1.';

export const ALIGNMENTS = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
} as const satisfies Record<TextAlignment, string>;

export const HEADING_STYLE_KEYS = {
  1: 'heading1',
  2: 'heading2',
  3: 'heading3',
  4: 'heading4',
  5: 'heading5',
  6: 'heading6',
} as const satisfies Readonly<Record<HeadingLevel, string>>;
