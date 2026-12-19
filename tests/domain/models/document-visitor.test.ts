import { describe, expect, it } from 'vitest';
import type { DocumentModel } from '../../../src/domain/models/document-ast';
import { visitDocument } from '../../../src/domain/models/document-visitor';

describe('visitDocument', () => {
  it('visits blocks and inlines in document order, footnotes last', () => {
    const document: DocumentModel = {
      blocks: [
        {
          type: 'blockquote',
          children: [
            {
              type: 'list',
              ordered: false,
              items: [
                {
                  children: [
                    {
                      type: 'paragraph',
                      children: [
                        {
                          type: 'bold',
                          children: [{ type: 'text', value: 'a' }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'table',
          columns: [{}],
          header: [{ children: [{ type: 'text', value: 'h' }] }],
          rows: [[{ children: [{ type: 'text', value: 'r' }] }]],
        },
      ],
      footnotes: [
        {
          index: 1,
          children: [
            { type: 'paragraph', children: [{ type: 'text', value: 'f' }] },
          ],
        },
      ],
    };
    const seen: string[] = [];
    visitDocument(document, {
      block: (node, context) => {
        seen.push(`${node.type}@${context.containers.join('>')}`);
      },
      inline: (node, context) => {
        seen.push(
          node.type === 'text'
            ? `${node.value}@${context.containers.join('>')}`
            : node.type,
        );
      },
    });
    expect(seen).toEqual([
      'blockquote@',
      'list@blockquote',
      'paragraph@blockquote>list',
      'bold',
      'a@blockquote>list',
      'table@',
      'h@',
      'r@',
      'paragraph@',
      'f@',
    ]);
  });
});
