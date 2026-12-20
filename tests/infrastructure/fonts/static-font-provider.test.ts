import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { StaticFontProvider } from '../../../src/infrastructure/fonts/static-font-provider';
import type { HttpFetch } from '../../../src/infrastructure/http/fetch-bytes';
import { format4Subtable, trueTypeFont } from './truetype-builder';

const BASE_URL = 'https://app.test/';
const publicFile = (path: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    readFileSync(new URL(`../../../public/${path}`, import.meta.url)),
  );

// Sirve las TTF de public/ y cuenta las peticiones por ruta.
class PublicFolderFetch {
  readonly requests: string[] = [];
  readonly overrides = new Map<string, Uint8Array<ArrayBuffer> | null>();

  readonly fetch: HttpFetch = (url) => {
    const path = url.slice(BASE_URL.length);
    this.requests.push(path);
    const override = this.overrides.get(path);
    if (override === null) {
      return Promise.resolve(new Response(null, { status: 404 }));
    }
    return Promise.resolve(new Response(override ?? publicFile(path)));
  };
}

describe('StaticFontProvider', () => {
  it('loads the four faces of the body font and of the mono font', async () => {
    const server = new PublicFolderFetch();
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    const result = await provider.load('lato');

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value.body.familyName).toBe('Lato');
    expect(result.value.mono.familyName).toBe('Liberation Mono');
    expect(result.value.body.boldItalic).toEqual(
      publicFile('fonts/lato/lato-bold-italic.ttf'),
    );
    expect(result.value.body.supportedCodePoints.has(0xe1)).toBe(true);
    expect(result.value.mono.supportedCodePoints.has(0x7b)).toBe(true);
    expect(server.requests).toHaveLength(8);
  });

  it('keeps only the code points shared by every face', async () => {
    const server = new PublicFolderFetch();
    server.overrides.set(
      'fonts/roboto/roboto-italic.ttf',
      trueTypeFont([
        {
          platformId: 3,
          encodingId: 1,
          bytes: format4Subtable([{ start: 0x41, end: 0x42, delta: 1 }]),
        },
      ]),
    );
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    const result = await provider.load('roboto');

    expect(result.ok && [...result.value.body.supportedCodePoints]).toEqual([
      0x41, 0x42,
    ]);
  });

  it('reuses the faces it already loaded', async () => {
    const server = new PublicFolderFetch();
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    await provider.load('lato');
    await provider.load('roboto');
    await provider.load('lato');

    expect(server.requests).toHaveLength(12);
  });

  it('fails with the path of a face that cannot be downloaded', async () => {
    const server = new PublicFolderFetch();
    server.overrides.set('fonts/merriweather/merriweather-bold.ttf', null);
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    const result = await provider.load('merriweather');

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'FONT_LOAD_FAILED',
        reference: 'fonts/merriweather/merriweather-bold.ttf',
      },
    });
  });

  it('fails when a face is not a readable font', async () => {
    const server = new PublicFolderFetch();
    server.overrides.set(
      'fonts/liberation-mono/liberation-mono-regular.ttf',
      new Uint8Array([0, 1, 2]),
    );
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    const result = await provider.load('lato');

    expect(!result.ok && result.error.reference).toBe(
      'fonts/liberation-mono/liberation-mono-regular.ttf',
    );
  });

  it('retries a family whose previous load failed', async () => {
    const server = new PublicFolderFetch();
    server.overrides.set('fonts/lato/lato-regular.ttf', null);
    const provider = new StaticFontProvider(BASE_URL, server.fetch);

    const first = await provider.load('lato');
    server.overrides.clear();
    const second = await provider.load('lato');

    expect(first.ok).toBe(false);
    expect(second.ok).toBe(true);
  });
});
