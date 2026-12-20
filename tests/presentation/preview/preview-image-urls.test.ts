import { describe, expect, it } from 'vitest';
import type { ResolvedImage } from '../../../src/domain/contracts/image-resolver';
import { PreviewImageUrls } from '../../../src/presentation/preview/preview-image-urls';

const image = (): ResolvedImage => ({
  mimeType: 'image/png',
  data: new Uint8Array([1]),
  widthPx: 1,
  heightPx: 1,
});

const factory = () => {
  let next = 0;
  const revoked: string[] = [];
  return {
    revoked,
    create: (): string => {
      next += 1;
      return `blob:${String(next)}`;
    },
    revoke: (url: string): void => {
      revoked.push(url);
    },
  };
};

describe('PreviewImageUrls', () => {
  it('reuses URLs of unchanged images and revokes the ones no longer shown', () => {
    const urls = factory();
    const registry = new PreviewImageUrls(urls);
    const a = image();
    const b = image();

    const first = registry.update(
      new Map([
        ['a.png', a],
        ['b.png', b],
      ]),
    );
    const second = registry.update(
      new Map([
        ['a.png', a],
        ['otra/a.png', a],
      ]),
    );

    expect([...first.values()]).toEqual(['blob:1', 'blob:2']);
    expect([...second.values()]).toEqual(['blob:1', 'blob:1']);
    expect(urls.revoked).toEqual(['blob:2']);
  });
});
