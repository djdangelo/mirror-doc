import { describe, expect, it } from 'vitest';
import { inlineToPlainText } from '../../../src/domain/models/inline-text';
import { isNavigableHref } from '../../../src/domain/models/link-target';

describe('inlineToPlainText', () => {
  it('flattens nested inline nodes', () => {
    expect(
      inlineToPlainText([
        { type: 'text', value: 'Hola ' },
        {
          type: 'link',
          href: 'https://a.com',
          children: [
            { type: 'bold', children: [{ type: 'text', value: 'mundo' }] },
          ],
        },
        { type: 'lineBreak' },
        { type: 'inlineCode', value: 'x' },
        { type: 'footnoteReference', index: 1 },
        { type: 'image', src: 'a.png', alt: 'img' },
      ]),
    ).toBe('Hola mundo ximg');
  });
});

describe('isNavigableHref', () => {
  it('accepts http(s) and mailto, case-insensitively', () => {
    expect(isNavigableHref('https://a.com')).toBe(true);
    expect(isNavigableHref('HTTP://a.com')).toBe(true);
    expect(isNavigableHref('mailto:a@b.c')).toBe(true);
  });

  it('rejects relative paths, anchors and other schemes', () => {
    expect(isNavigableHref('./doc.md')).toBe(false);
    expect(isNavigableHref('#intro')).toBe(false);
    expect(isNavigableHref('javascript:alert(1)')).toBe(false);
  });
});
