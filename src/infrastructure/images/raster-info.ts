import type { ResolvedImageMimeType } from '@domain/contracts/image-resolver';
import {
  PNG_SIGNATURE,
  PNG_HEADER_CHUNK,
  PNG_HEADER_CHUNK_OFFSET,
  PNG_WIDTH_OFFSET,
  PNG_HEIGHT_OFFSET,
  PNG_MIN_LENGTH,
  MARKER_PREFIX,
  JPEG_START_OF_IMAGE,
  JPEG_END_OF_IMAGE,
  JPEG_START_OF_SCAN,
  JPEG_TEMPORARY_MARKER,
  JPEG_FIRST_RESTART,
  JPEG_LAST_RESTART,
  JPEG_FIRST_FRAME,
  JPEG_LAST_FRAME,
  JPEG_NON_FRAME_MARKERS,
  JPEG_FRAME_HEIGHT_OFFSET,
  JPEG_FRAME_WIDTH_OFFSET,
  PNG_MIME_TYPE,
  JPEG_MIME_TYPE,
  JPEG_FIRST_SEGMENT_OFFSET,
  JPEG_MARKER_SIZE,
  JPEG_SEGMENT_HEADER_SIZE,
  JPEG_SEGMENT_LENGTH_OFFSET,
} from '@infrastructure/constants/images';

export interface RasterInfo {
  readonly mimeType: ResolvedImageMimeType;
  readonly widthPx: number;
  readonly heightPx: number;
}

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
    PNG_MIME_TYPE,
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
  let position = JPEG_FIRST_SEGMENT_OFFSET;
  while (position + JPEG_SEGMENT_HEADER_SIZE <= data.length) {
    if (view.getUint8(position) !== MARKER_PREFIX) {
      return undefined;
    }
    const marker = view.getUint8(position + 1);
    if (marker === MARKER_PREFIX) {
      position += 1;
    } else if (isStandaloneMarker(marker)) {
      position += JPEG_MARKER_SIZE;
    } else if (marker === JPEG_END_OF_IMAGE || marker === JPEG_START_OF_SCAN) {
      return undefined;
    } else if (isFrameMarker(marker)) {
      return positiveSize(
        JPEG_MIME_TYPE,
        view.getUint16(position + JPEG_FRAME_WIDTH_OFFSET),
        view.getUint16(position + JPEG_FRAME_HEIGHT_OFFSET),
      );
    } else {
      position +=
        JPEG_MARKER_SIZE +
        view.getUint16(position + JPEG_SEGMENT_LENGTH_OFFSET);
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
