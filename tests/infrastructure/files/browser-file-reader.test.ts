import { describe, expect, it } from 'vitest';
import { BrowserFileReader } from '../../../src/infrastructure/files/browser-file-reader';

const reader = new BrowserFileReader();

const failingBlob = (): Blob => {
  const blob = new Blob(['x']);
  const reject = (): Promise<never> => Promise.reject(new Error('read'));
  Object.assign(blob, { text: reject, arrayBuffer: reject });
  return blob;
};

describe('BrowserFileReader', () => {
  it('reads text and bytes', async () => {
    const blob = new Blob(['# Hola']);

    expect(await reader.readText(blob, 'a.md')).toEqual({
      ok: true,
      value: '# Hola',
    });
    const bytes = await reader.readBytes(blob, 'a.md');
    expect(bytes.ok && [...bytes.value].length).toBe(6);
  });

  it('turns read failures into FILE_READ_FAILED with the file name', async () => {
    const expected = {
      ok: false,
      error: { code: 'FILE_READ_FAILED', reference: 'a.md' },
    };

    expect(await reader.readText(failingBlob(), 'a.md')).toEqual(expected);
    expect(await reader.readBytes(failingBlob(), 'a.md')).toEqual(expected);
  });
});
