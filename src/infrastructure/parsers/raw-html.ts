const LINE_BREAK_TAG = /^<br\s*\/?>$/i;

export const isLineBreakTag = (html: string): boolean =>
  LINE_BREAK_TAG.test(html.trim());

export const firstLine = (text: string): string =>
  text.trim().split('\n', 1)[0] ?? '';
