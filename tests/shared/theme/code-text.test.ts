import { describe, expect, it } from 'vitest';
import { codeLines, expandTabs } from '../../../src/shared/theme/code-text';

describe('expandTabs', () => {
  it('advances each tab to the next tab stop', () => {
    expect(expandTabs('\tx')).toBe('    x');
    expect(expandTabs('ab\tc')).toBe('ab  c');
    expect(expandTabs('abcd\te')).toBe('abcd    e');
  });

  it('leaves lines without tabs unchanged', () => {
    expect(expandTabs('  indentado')).toBe('  indentado');
  });
});

describe('codeLines', () => {
  it('splits on LF and CRLF line endings', () => {
    expect(codeLines('a\r\nb\n\tc')).toEqual(['a', 'b', '    c']);
  });

  it('keeps empty lines', () => {
    expect(codeLines('a\n\nb')).toEqual(['a', '', 'b']);
  });
});
