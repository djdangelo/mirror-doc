import { theme } from '@shared/constants/theme';
import { LINE_ENDING, TAB } from '@shared/constants/text';

export const expandTabs = (line: string): string => {
  let expanded = '';
  for (const character of line) {
    if (character === TAB) {
      const { tabSize } = theme.codeBlock;
      expanded += ' '.repeat(tabSize - (expanded.length % tabSize));
    } else {
      expanded += character;
    }
  }
  return expanded;
};

export const codeLines = (code: string): readonly string[] =>
  code.split(LINE_ENDING).map(expandTabs);
