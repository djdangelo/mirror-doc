import { describe, expect, it } from 'vitest';
import {
  type HttpFetch,
  fetchBytes,
} from '../../../src/infrastructure/http/fetch-bytes';

const respondWith =
  (response: Response): HttpFetch =>
  () =>
    Promise.resolve(response);

describe('fetchBytes', () => {
  it('returns the body and the media type without parameters', async () => {
    const fetched = await fetchBytes(
      respondWith(
        new Response(new Uint8Array([1, 2]), {
          headers: { 'content-type': 'Image/PNG; charset=binary' },
        }),
      ),
      'https://host/a.png',
    );

    expect(fetched).toEqual({
      data: new Uint8Array([1, 2]),
      mimeType: 'image/png',
    });
  });

  it('returns an empty media type when the header is missing', async () => {
    const fetched = await fetchBytes(
      respondWith(new Response(new Uint8Array([1]))),
      'https://host/a',
    );

    expect(fetched?.mimeType).toBe('');
  });

  it('returns undefined for an unsuccessful status', async () => {
    const fetched = await fetchBytes(
      respondWith(new Response(null, { status: 500 })),
      'https://host/a.png',
    );

    expect(fetched).toBeUndefined();
  });

  it('returns undefined when the request is rejected', async () => {
    const fetched = await fetchBytes(
      () => Promise.reject(new TypeError('Failed to fetch')),
      'https://host/a.png',
    );

    expect(fetched).toBeUndefined();
  });

  it('only attaches an abort signal when a timeout is given', async () => {
    const inits: RequestInit[] = [];
    const recording: HttpFetch = (_url, init) => {
      inits.push(init);
      return Promise.resolve(new Response(''));
    };

    await fetchBytes(recording, 'https://host/a');
    await fetchBytes(recording, 'https://host/a', 1000);

    expect(inits[0]?.signal).toBeUndefined();
    expect(inits[1]?.signal).toBeInstanceOf(AbortSignal);
  });
});
