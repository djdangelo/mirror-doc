import {
  LINE_BREAK_TAG,
  NORMALIZED_LINE_ENDING,
} from '@infrastructure/constants/parsers';

export const isLineBreakTag = (html: string): boolean =>
  LINE_BREAK_TAG.test(html.trim());

export const firstLine = (text: string): string =>
  text.trim().split(NORMALIZED_LINE_ENDING, 1)[0] ?? '';
