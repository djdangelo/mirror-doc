const TABLE_COUNT_OFFSET = 4;
const TABLE_DIRECTORY_OFFSET = 12;
const TABLE_RECORD_SIZE = 16;
const ENCODING_RECORD_OFFSET = 4;
const ENCODING_RECORD_SIZE = 8;
const CMAP_TAG = 'cmap';

const PLATFORM_UNICODE = 0;
const PLATFORM_WINDOWS = 3;
const WINDOWS_UNICODE_BMP = 1;
const WINDOWS_UNICODE_FULL = 10;

const SEGMENT_MAPPING_FORMAT = 4;
const SEGMENTED_COVERAGE_FORMAT = 12;
const PREFERRED_FORMATS = [SEGMENTED_COVERAGE_FORMAT, SEGMENT_MAPPING_FORMAT];

const MISSING_GLYPH = 0;
const LAST_BMP_CODE_POINT = 0xfffe;
const LAST_CODE_POINT = 0x10ffff;
const UINT16_MASK = 0xffff;

interface Subtable {
  readonly format: number;
  readonly offset: number;
}

const readTag = (view: DataView, offset: number): string =>
  String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );

const findCmapOffset = (view: DataView): number | undefined => {
  const tableCount = view.getUint16(TABLE_COUNT_OFFSET);
  for (let index = 0; index < tableCount; index += 1) {
    const record = TABLE_DIRECTORY_OFFSET + index * TABLE_RECORD_SIZE;
    if (readTag(view, record) === CMAP_TAG) {
      return view.getUint32(record + 8);
    }
  }
  return undefined;
};

const isUnicodeEncoding = (platformId: number, encodingId: number): boolean =>
  platformId === PLATFORM_UNICODE ||
  (platformId === PLATFORM_WINDOWS &&
    (encodingId === WINDOWS_UNICODE_BMP ||
      encodingId === WINDOWS_UNICODE_FULL));

const unicodeSubtables = (
  view: DataView,
  cmapOffset: number,
): readonly Subtable[] => {
  const recordCount = view.getUint16(cmapOffset + 2);
  const subtables: Subtable[] = [];
  for (let index = 0; index < recordCount; index += 1) {
    const record =
      cmapOffset + ENCODING_RECORD_OFFSET + index * ENCODING_RECORD_SIZE;
    if (isUnicodeEncoding(view.getUint16(record), view.getUint16(record + 2))) {
      const offset = cmapOffset + view.getUint32(record + 4);
      subtables.push({ format: view.getUint16(offset), offset });
    }
  }
  return subtables;
};

const segmentGlyph = (
  view: DataView,
  codePoint: number,
  start: number,
  delta: number,
  rangeOffsetPosition: number,
): number => {
  const rangeOffset = view.getUint16(rangeOffsetPosition);
  if (rangeOffset === 0) {
    return (codePoint + delta) & UINT16_MASK;
  }
  const glyph = view.getUint16(
    rangeOffsetPosition + rangeOffset + 2 * (codePoint - start),
  );
  return glyph === MISSING_GLYPH
    ? MISSING_GLYPH
    : (glyph + delta) & UINT16_MASK;
};

const readSegmentMapping = (
  view: DataView,
  offset: number,
  codePoints: Set<number>,
): void => {
  const segmentCount = view.getUint16(offset + 6) / 2;
  const endCodes = offset + 14;
  const startCodes = endCodes + segmentCount * 2 + 2;
  const deltas = startCodes + segmentCount * 2;
  const rangeOffsets = deltas + segmentCount * 2;
  for (let segment = 0; segment < segmentCount; segment += 1) {
    const start = view.getUint16(startCodes + segment * 2);
    const end = Math.min(
      view.getUint16(endCodes + segment * 2),
      LAST_BMP_CODE_POINT,
    );
    const delta = view.getUint16(deltas + segment * 2);
    const rangeOffsetPosition = rangeOffsets + segment * 2;
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      if (
        segmentGlyph(view, codePoint, start, delta, rangeOffsetPosition) !==
        MISSING_GLYPH
      ) {
        codePoints.add(codePoint);
      }
    }
  }
};

const readSegmentedCoverage = (
  view: DataView,
  offset: number,
  codePoints: Set<number>,
): void => {
  const groupCount = view.getUint32(offset + 12);
  for (let group = 0; group < groupCount; group += 1) {
    const record = offset + 16 + group * 12;
    const start = view.getUint32(record);
    const end = Math.min(view.getUint32(record + 4), LAST_CODE_POINT);
    const startGlyph = view.getUint32(record + 8);
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      if (startGlyph + codePoint - start !== MISSING_GLYPH) {
        codePoints.add(codePoint);
      }
    }
  }
};

const preferredSubtable = (
  subtables: readonly Subtable[],
): Subtable | undefined => {
  for (const format of PREFERRED_FORMATS) {
    const match = subtables.find((subtable) => subtable.format === format);
    if (match !== undefined) {
      return match;
    }
  }
  return undefined;
};

const readCodePoints = (view: DataView): ReadonlySet<number> | undefined => {
  const cmapOffset = findCmapOffset(view);
  if (cmapOffset === undefined) {
    return undefined;
  }
  const subtable = preferredSubtable(unicodeSubtables(view, cmapOffset));
  if (subtable === undefined) {
    return undefined;
  }
  const codePoints = new Set<number>();
  if (subtable.format === SEGMENTED_COVERAGE_FORMAT) {
    readSegmentedCoverage(view, subtable.offset, codePoints);
  } else {
    readSegmentMapping(view, subtable.offset, codePoints);
  }
  return codePoints;
};

export const readSupportedCodePoints = (
  font: Uint8Array,
): ReadonlySet<number> | undefined => {
  try {
    return readCodePoints(
      new DataView(font.buffer, font.byteOffset, font.byteLength),
    );
  } catch {
    return undefined;
  }
};
