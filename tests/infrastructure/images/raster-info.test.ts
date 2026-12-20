import { describe, expect, it } from 'vitest';
import { readRasterInfo } from '@infrastructure/images/raster-info';
import {
  gifBytes,
  jpegBytes,
  pngBytes,
} from '@tests/infrastructure/images/image-bytes';

describe('readRasterInfo', () => {
  it('reads the size of a PNG from its header', () => {
    expect(readRasterInfo(pngBytes(640, 480))).toEqual({
      mimeType: 'image/png',
      widthPx: 640,
      heightPx: 480,
    });
  });

  it('reads the size of a JPEG from its frame header', () => {
    expect(readRasterInfo(jpegBytes(1024, 768))).toEqual({
      mimeType: 'image/jpeg',
      widthPx: 1024,
      heightPx: 768,
    });
  });

  it('rejects images with an empty size', () => {
    expect(readRasterInfo(pngBytes(0, 10))).toBeUndefined();
    expect(readRasterInfo(jpegBytes(10, 0))).toBeUndefined();
  });

  it('rejects truncated headers', () => {
    expect(readRasterInfo(pngBytes(10, 10).subarray(0, 20))).toBeUndefined();
    expect(readRasterInfo(jpegBytes(10, 10).subarray(0, 30))).toBeUndefined();
  });

  it('rejects a JPEG whose scan starts before any frame header', () => {
    const scanFirst = new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 0, 0]);

    expect(readRasterInfo(scanFirst)).toBeUndefined();
  });

  it('does not recognize other formats', () => {
    expect(readRasterInfo(gifBytes())).toBeUndefined();
    expect(readRasterInfo(new Uint8Array())).toBeUndefined();
  });
});
