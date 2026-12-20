import { findTable, fontView } from '@infrastructure/fonts/truetype-tables';
import {
  ENCODING_RECORD_OFFSET,
  ENCODING_RECORD_SIZE,
  CMAP_TAG,
  PLATFORM_UNICODE,
  PLATFORM_WINDOWS,
  WINDOWS_UNICODE_BMP,
  WINDOWS_UNICODE_FULL,
  SEGMENTED_COVERAGE_FORMAT,
  PREFERRED_FORMATS,
  MISSING_GLYPH,
  LAST_BMP_CODE_POINT,
  LAST_CODE_POINT,
  UINT16_MASK,
  UINT16_SIZE,
  ENCODING_RECORD_COUNT_OFFSET,
  ENCODING_ID_FIELD,
  SUBTABLE_OFFSET_FIELD,
  SEGMENT_COUNT_X2_OFFSET,
  SEGMENT_END_CODES_OFFSET,
  SEGMENT_RESERVED_PAD,
  NO_RANGE_OFFSET,
  GROUP_COUNT_OFFSET,
  GROUPS_OFFSET,
  GROUP_SIZE,
  GROUP_END_CODE_FIELD,
  GROUP_START_GLYPH_FIELD,
} from '@infrastructure/constants/truetype';

interface Subtable {
  readonly format: number;
  readonly offset: number;
}

const isUnicodeEncoding = (platformId: number, encodingId: number): boolean =>
  platformId === PLATFORM_UNICODE ||
  (platformId === PLATFORM_WINDOWS &&
    (encodingId === WINDOWS_UNICODE_BMP ||
      encodingId === WINDOWS_UNICODE_FULL));

const unicodeSubtables = (
  view: DataView,
  cmapOffset: number,
): readonly Subtable[] => {
  const recordCount = view.getUint16(cmapOffset + ENCODING_RECORD_COUNT_OFFSET);
  const subtables: Subtable[] = [];
  for (let index = 0; index < recordCount; index += 1) {
    const record =
      cmapOffset + ENCODING_RECORD_OFFSET + index * ENCODING_RECORD_SIZE;
    if (
      isUnicodeEncoding(
        view.getUint16(record),
        view.getUint16(record + ENCODING_ID_FIELD),
      )
    ) {
      const offset =
        cmapOffset + view.getUint32(record + SUBTABLE_OFFSET_FIELD);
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
  if (rangeOffset === NO_RANGE_OFFSET) {
    return (codePoint + delta) & UINT16_MASK;
  }
  const glyph = view.getUint16(
    rangeOffsetPosition + rangeOffset + UINT16_SIZE * (codePoint - start),
  );
  return glyph === MISSING_GLYPH
    ? MISSING_GLYPH
    : (glyph + delta) & UINT16_MASK;
};

const readSegmentMapping = (
  view: DataView,
  offset: number,
  glyphs: Map<number, number>,
): void => {
  const segmentCount =
    view.getUint16(offset + SEGMENT_COUNT_X2_OFFSET) / UINT16_SIZE;
  const endCodes = offset + SEGMENT_END_CODES_OFFSET;
  const startCodes =
    endCodes + segmentCount * UINT16_SIZE + SEGMENT_RESERVED_PAD;
  const deltas = startCodes + segmentCount * UINT16_SIZE;
  const rangeOffsets = deltas + segmentCount * UINT16_SIZE;
  for (let segment = 0; segment < segmentCount; segment += 1) {
    const start = view.getUint16(startCodes + segment * UINT16_SIZE);
    const end = Math.min(
      view.getUint16(endCodes + segment * UINT16_SIZE),
      LAST_BMP_CODE_POINT,
    );
    const delta = view.getUint16(deltas + segment * UINT16_SIZE);
    const rangeOffsetPosition = rangeOffsets + segment * UINT16_SIZE;
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      const glyph = segmentGlyph(
        view,
        codePoint,
        start,
        delta,
        rangeOffsetPosition,
      );
      if (glyph !== MISSING_GLYPH) {
        glyphs.set(codePoint, glyph);
      }
    }
  }
};

const readSegmentedCoverage = (
  view: DataView,
  offset: number,
  glyphs: Map<number, number>,
): void => {
  const groupCount = view.getUint32(offset + GROUP_COUNT_OFFSET);
  for (let group = 0; group < groupCount; group += 1) {
    const record = offset + GROUPS_OFFSET + group * GROUP_SIZE;
    const start = view.getUint32(record);
    const end = Math.min(
      view.getUint32(record + GROUP_END_CODE_FIELD),
      LAST_CODE_POINT,
    );
    const startGlyph = view.getUint32(record + GROUP_START_GLYPH_FIELD);
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      const glyph = startGlyph + codePoint - start;
      if (glyph !== MISSING_GLYPH) {
        glyphs.set(codePoint, glyph);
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

export const readCharacterMap = (
  view: DataView,
): ReadonlyMap<number, number> | undefined => {
  const cmapOffset = findTable(view, CMAP_TAG);
  if (cmapOffset === undefined) {
    return undefined;
  }
  const subtable = preferredSubtable(unicodeSubtables(view, cmapOffset));
  if (subtable === undefined) {
    return undefined;
  }
  const glyphs = new Map<number, number>();
  if (subtable.format === SEGMENTED_COVERAGE_FORMAT) {
    readSegmentedCoverage(view, subtable.offset, glyphs);
  } else {
    readSegmentMapping(view, subtable.offset, glyphs);
  }
  return glyphs;
};

export const readSupportedCodePoints = (
  font: Uint8Array,
): ReadonlySet<number> | undefined => {
  try {
    const glyphs = readCharacterMap(fontView(font));
    return glyphs === undefined ? undefined : new Set(glyphs.keys());
  } catch {
    return undefined;
  }
};
