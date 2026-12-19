import { describe, expect, it } from 'vitest';
import { collectImageSources } from '../../src/application/collect-image-sources';
import type { DocumentModel } from '../../src/domain/models/document-ast';

describe('collectImageSources', () => {
  it('collects unique sources in document order, including tables and footnotes', () => {
    const document: DocumentModel = {
      blocks: [
        {
          type: 'paragraph',
          children: [
            { type: 'image', src: 'b.png', alt: '' },
            {
              type: 'link',
              href: 'https://a.com',
              children: [{ type: 'image', src: 'a.png', alt: '' }],
            },
          ],
        },
        {
          type: 'table',
          columns: [{}],
          header: [{ children: [{ type: 'image', src: 'b.png', alt: '' }] }],
          rows: [[{ children: [{ type: 'image', src: 'c.png', alt: '' }] }]],
        },
      ],
      footnotes: [
        {
          index: 1,
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'image', src: 'd.png', alt: '' }],
            },
          ],
        },
      ],
    };
    expect(collectImageSources(document)).toEqual([
      'b.png',
      'a.png',
      'c.png',
      'd.png',
    ]);
  });
});
