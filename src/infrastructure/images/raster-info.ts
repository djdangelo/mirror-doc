import type { ResolvedImageMimeType } from '../../domain/contracts/image-resolver';

export interface RasterInfo {
  readonly mimeType: ResolvedImageMimeType;
  readonly widthPx: number;
  readonly heightPx: number;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_HEADER_CHUNK = 'IHDR';
const PNG_HEADER_CHUNK_OFFSET = 12;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const PNG_MIN_LENGTH = PNG_HEIGHT_OFFSET + 4;

const MARKER_PREFIX = 0xff;
const JPEG_START_OF_IMAGE = 0xd8;
const JPEG_END_OF_IMAGE = 0xd9;
const JPEG_START_OF_SCAN = 0xda;
const JPEG_TEMPORARY_MARKER = 0x01;
const JPEG_FIRST_RESTART = 0xd0;
const JPEG_LAST_RESTART = 0xd7;
const JPEG_FIRST_FRAME = 0xc0;
const JPEG_LAST_FRAME = 0xcf;
const JPEG_NON_FRAME_MARKERS = new Set([0xc4, 0xc8, 0xcc]);
const JPEG_FRAME_HEIGHT_OFFSET = 5;
const JPEG_FRAME_WIDTH_OFFSET = 7;

const viewOf = (data: Uint8Array): DataView =>
  new DataView(data.buffer, data.byteOffset, data.byteLength);

const startsWithBytes = (
  data: Uint8Array,
  expected: readonly number[],
  offset = 0,
): boolean =>
  data.length >= offset + expected.length &&
  expected.every((byte, index) => data[offset + index] === byte);

const asciiBytes = (text: string): readonly number[] =>
  Array.from(text, (character) => character.charCodeAt(0));

const positiveSize = (
  mimeType: ResolvedImageMimeType,
  widthPx: number,
  heightPx: number,
): RasterInfo | undefined =>
  widthPx > 0 && heightPx > 0 ? { mimeType, widthPx, heightPx } : undefined;

const readPngInfo = (data: Uint8Array): RasterInfo | undefined => {
  if (
    data.length < PNG_MIN_LENGTH ||
    !startsWithBytes(data, PNG_SIGNATURE) ||
    !startsWithBytes(
      data,
      asciiBytes(PNG_HEADER_CHUNK),
      PNG_HEADER_CHUNK_OFFSET,
    )
  ) {
    return undefined;
  }
  const view = viewOf(data);
  return positiveSize(
    'image/png',
    view.getUint32(PNG_WIDTH_OFFSET),
    view.getUint32(PNG_HEIGHT_OFFSET),
  );
};

const isStandaloneMarker = (marker: number): boolean =>
  marker === JPEG_START_OF_IMAGE ||
  marker === JPEG_TEMPORARY_MARKER ||
  (marker >= JPEG_FIRST_RESTART && marker <= JPEG_LAST_RESTART);

const isFrameMarker = (marker: number): boolean =>
  marker >= JPEG_FIRST_FRAME &&
  marker <= JPEG_LAST_FRAME &&
  !JPEG_NON_FRAME_MARKERS.has(marker);

const readJpegFrame = (data: Uint8Array): RasterInfo | undefined => {
  const view = viewOf(data);
  let position = 2;
  while (position + 4 <= data.length) {
    if (view.getUint8(position) !== MARKER_PREFIX) {
      return undefined;
    }
    const marker = view.getUint8(position + 1);
    if (marker === MARKER_PREFIX) {
      position += 1;
    } else if (isStandaloneMarker(marker)) {
      position += 2;
    } else if (marker === JPEG_END_OF_IMAGE || marker === JPEG_START_OF_SCAN) {
      return undefined;
    } else if (isFrameMarker(marker)) {
      return positiveSize(
        'image/jpeg',
        view.getUint16(position + JPEG_FRAME_WIDTH_OFFSET),
        view.getUint16(position + JPEG_FRAME_HEIGHT_OFFSET),
      );
    } else {
      position += 2 + view.getUint16(position + 2);
    }
  }
  return undefined;
};

const readJpegInfo = (data: Uint8Array): RasterInfo | undefined => {
  if (!startsWithBytes(data, [MARKER_PREFIX, JPEG_START_OF_IMAGE])) {
    return undefined;
  }
  try {
    return readJpegFrame(data);
  } catch {
    return undefined;
  }
};

export const readRasterInfo = (data: Uint8Array): RasterInfo | undefined =>
  readPngInfo(data) ?? readJpegInfo(data);
