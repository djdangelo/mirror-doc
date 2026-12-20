import { describe, expect, it } from 'vitest';
import { CachingImageResolver } from '../../src/application/caching-image-resolver';
import type { SessionFile } from '../../src/domain/contracts/image-resolver';
import { MapImageResolver } from './fakes';

const files: readonly SessionFile[] = [];

describe('CachingImageResolver', () => {
  it('resolves each source once while the session files stay the same', async () => {
    const inner = new MapImageResolver(new Map());
    const resolver = new CachingImageResolver(inner);

    await resolver.resolve('a.png', files);
    await resolver.resolve('a.png', files);
    await resolver.resolve('b.png', files);

    expect(inner.requested).toEqual(['a.png', 'b.png']);
  });

  it('forgets everything when the session files change', async () => {
    const inner = new MapImageResolver(new Map());
    const resolver = new CachingImageResolver(inner);

    await resolver.resolve('a.png', files);
    await resolver.resolve('a.png', []);

    expect(inner.requested).toEqual(['a.png', 'a.png']);
  });
});
