import { describe, expect, it } from 'vitest';
import type { SessionFile } from '../../../src/domain/contracts/image-resolver';
import type { HttpFetch } from '../../../src/infrastructure/http/fetch-bytes';
import { BrowserImageResolver } from '../../../src/infrastructure/images/browser-image-resolver';
import { ImageNormalizer } from '../../../src/infrastructure/images/image-normalizer';
import type { ImageTranscoder } from '../../../src/infrastructure/images/image-transcoder';
import { gifBytes, jpegBytes, pngBytes, textBytes } from './image-bytes';

// Transcodificador falso: registra lo que recibe y devuelve un PNG fijo (o nada).
class FakeTranscoder implements ImageTranscoder {
  readonly calls: string[] = [];

  constructor(private readonly output: Uint8Array | undefined) {}

  toPng(_data: Uint8Array, mimeType: string): Promise<Uint8Array | undefined> {
    this.calls.push(mimeType);
    return Promise.resolve(this.output);
  }
}

const noNetwork: HttpFetch = () =>
  Promise.reject(new TypeError('Failed to fetch'));

const resolverWith = (
  fetcher: HttpFetch = noNetwork,
  transcoder: ImageTranscoder = new FakeTranscoder(undefined),
): BrowserImageResolver =>
  new BrowserImageResolver(fetcher, new ImageNormalizer(transcoder));

const toBase64 = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes));

const sessionFile = (
  path: string,
  data: Uint8Array,
  mimeType = 'image/png',
): SessionFile => ({ path, mimeType, data });

describe('BrowserImageResolver', () => {
  it('resolves a PNG data URL without transcoding it', async () => {
    const transcoder = new FakeTranscoder(undefined);
    const png = pngBytes(3, 4);

    const resolution = await resolverWith(noNetwork, transcoder).resolve(
      `data:image/png;base64,${toBase64(png)}`,
      [],
    );

    expect(resolution).toEqual({
      status: 'resolved',
      image: { mimeType: 'image/png', data: png, widthPx: 3, heightPx: 4 },
    });
    expect(transcoder.calls).toEqual([]);
  });

  it('reports a malformed data URL as an unsupported format', async () => {
    const resolution = await resolverWith().resolve('data:image/png', []);

    expect(resolution).toEqual({
      status: 'failed',
      code: 'IMAGE_FORMAT_UNSUPPORTED',
    });
  });

  it('resolves a relative path against the session files', async () => {
    const jpeg = jpegBytes(20, 10);

    const resolution = await resolverWith().resolve('./img/photo.jpg', [
      sessionFile('notes/img/photo.jpg', jpeg, 'image/jpeg'),
    ]);

    expect(resolution.status === 'resolved' && resolution.image).toEqual({
      mimeType: 'image/jpeg',
      data: jpeg,
      widthPx: 20,
      heightPx: 10,
    });
  });

  it('reports a local path without a matching session file', async () => {
    const resolution = await resolverWith().resolve('img/missing.png', [
      sessionFile('img/other.png', pngBytes(1, 1)),
    ]);

    expect(resolution).toEqual({
      status: 'failed',
      code: 'LOCAL_IMAGE_PATH_UNRESOLVED',
    });
  });

  it('fetches remote images with a timeout', async () => {
    const requests: string[] = [];
    const fetcher: HttpFetch = (url, init) => {
      requests.push(url);
      expect(init.signal).toBeInstanceOf(AbortSignal);
      return Promise.resolve(new Response(pngBytes(8, 8)));
    };

    const resolution = await resolverWith(fetcher).resolve(
      'https://host/a.png',
      [sessionFile('a.png', pngBytes(1, 1))],
    );

    expect(requests).toEqual(['https://host/a.png']);
    expect(resolution.status === 'resolved' && resolution.image.widthPx).toBe(
      8,
    );
  });

  it('reports remote images that cannot be fetched', async () => {
    const resolution = await resolverWith().resolve('https://host/a.png', []);

    expect(resolution).toEqual({
      status: 'failed',
      code: 'REMOTE_IMAGE_FETCH_FAILED',
    });
  });

  it('converts other formats to PNG using the sniffed type', async () => {
    const transcoder = new FakeTranscoder(pngBytes(5, 6));

    const resolution = await resolverWith(noNetwork, transcoder).resolve(
      'anim.gif',
      [sessionFile('anim.gif', gifBytes(), 'application/octet-stream')],
    );

    expect(transcoder.calls).toEqual(['image/gif']);
    expect(resolution.status === 'resolved' && resolution.image).toMatchObject({
      mimeType: 'image/png',
      widthPx: 5,
      heightPx: 6,
    });
  });

  it('recognizes SVG documents by their content', async () => {
    const transcoder = new FakeTranscoder(pngBytes(1, 1));

    await resolverWith(noNetwork, transcoder).resolve('logo.svg', [
      sessionFile(
        'logo.svg',
        textBytes(
          '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        ),
        '',
      ),
    ]);

    expect(transcoder.calls).toEqual(['image/svg+xml']);
  });

  it('falls back to the declared image type when sniffing fails', async () => {
    const transcoder = new FakeTranscoder(pngBytes(1, 1));

    await resolverWith(noNetwork, transcoder).resolve('pic.heic', [
      sessionFile('pic.heic', new Uint8Array([0, 1, 2]), 'image/heic'),
    ]);

    expect(transcoder.calls).toEqual(['image/heic']);
  });

  it('reports files that are not images', async () => {
    const transcoder = new FakeTranscoder(pngBytes(1, 1));

    const resolution = await resolverWith(noNetwork, transcoder).resolve(
      'notes.txt',
      [sessionFile('notes.txt', textBytes('hello'), 'text/plain')],
    );

    expect(resolution).toEqual({
      status: 'failed',
      code: 'IMAGE_FORMAT_UNSUPPORTED',
    });
    expect(transcoder.calls).toEqual([]);
  });

  it('reports images the browser cannot decode', async () => {
    const resolution = await resolverWith(
      noNetwork,
      new FakeTranscoder(undefined),
    ).resolve('anim.gif', [sessionFile('anim.gif', gifBytes(), 'image/gif')]);

    expect(resolution).toEqual({
      status: 'failed',
      code: 'IMAGE_FORMAT_UNSUPPORTED',
    });
  });
});
