import { describe, expect, it } from 'vitest';
import { PrepareDocumentUseCase } from '../../src/application/prepare-document';
import { fidelityWarning } from '../../src/domain/fidelity/fidelity-warnings';
import {
  MapImageResolver,
  fixedAnalyzer,
  fixedParser,
  pngImage,
} from './fakes';

describe('PrepareDocumentUseCase', () => {
  it('parses, resolves images and joins every warning without loading fonts', async () => {
    const imageResolver = new MapImageResolver(
      new Map([['a.png', { status: 'resolved', image: pngImage }]]),
    );
    const useCase = new PrepareDocumentUseCase({
      parser: fixedParser({
        document: {
          blocks: [
            {
              type: 'paragraph',
              children: [
                { type: 'image', src: 'a.png', alt: 'a' },
                { type: 'image', src: 'b.png', alt: 'b' },
              ],
            },
          ],
          footnotes: [],
        },
        warnings: [
          fidelityWarning('UNSUPPORTED_SYNTAX_SIMPLIFIED', 'warning', 'text'),
        ],
      }),
      imageResolver,
      fidelityAnalyzer: fixedAnalyzer([
        fidelityWarning('DEEP_NESTING_ADJUSTED', 'info', 'list'),
      ]),
    });

    const prepared = await useCase.execute({
      rawMarkdown: '',
      sessionFiles: [],
      options: { format: 'pdf', pageSize: 'a4', fontFamily: 'lato' },
    });

    expect([...prepared.images.keys()]).toEqual(['a.png']);
    expect(prepared.warnings.map((warning) => warning.code)).toEqual([
      'UNSUPPORTED_SYNTAX_SIMPLIFIED',
      'LOCAL_IMAGE_PATH_UNRESOLVED',
      'DEEP_NESTING_ADJUSTED',
    ]);
  });
});
