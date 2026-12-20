import { readCharacterMap } from '@infrastructure/fonts/truetype-cmap';
import { findTable, fontView } from '@infrastructure/fonts/truetype-tables';
import {
  HEAD_TAG,
  HHEA_TAG,
  HMTX_TAG,
  UNITS_PER_EM_OFFSET,
  ASCENDER_OFFSET,
  DESCENDER_OFFSET,
  HORIZONTAL_METRICS_COUNT_OFFSET,
  HORIZONTAL_METRIC_SIZE,
} from '@infrastructure/constants/truetype';
import { MISSING_GLYPH } from '@infrastructure/constants/truetype';

export interface FontMetrics {
  readonly ascent: number;
  readonly descent: number;
  advance(codePoint: number): number;
}

class TrueTypeMetrics implements FontMetrics {
  constructor(
    readonly ascent: number,
    readonly descent: number,
    private readonly glyphs: ReadonlyMap<number, number>,
    private readonly advances: readonly number[],
  ) {}

  advance(codePoint: number): number {
    const glyph = this.glyphs.get(codePoint) ?? MISSING_GLYPH;
    return this.advances[Math.min(glyph, this.advances.length - 1)] ?? 0;
  }
}

const readAdvances = (
  view: DataView,
  hmtxOffset: number,
  count: number,
  unitsPerEm: number,
): readonly number[] =>
  Array.from(
    { length: count },
    (_, glyph) =>
      view.getUint16(hmtxOffset + glyph * HORIZONTAL_METRIC_SIZE) / unitsPerEm,
  );

const readMetrics = (view: DataView): FontMetrics | undefined => {
  const head = findTable(view, HEAD_TAG);
  const hhea = findTable(view, HHEA_TAG);
  const hmtx = findTable(view, HMTX_TAG);
  const glyphs = readCharacterMap(view);
  if (
    head === undefined ||
    hhea === undefined ||
    hmtx === undefined ||
    glyphs === undefined
  ) {
    return undefined;
  }
  const unitsPerEm = view.getUint16(head + UNITS_PER_EM_OFFSET);
  const metricsCount = view.getUint16(hhea + HORIZONTAL_METRICS_COUNT_OFFSET);
  if (unitsPerEm === 0 || metricsCount === 0) {
    return undefined;
  }
  return new TrueTypeMetrics(
    view.getInt16(hhea + ASCENDER_OFFSET) / unitsPerEm,
    -view.getInt16(hhea + DESCENDER_OFFSET) / unitsPerEm,
    glyphs,
    readAdvances(view, hmtx, metricsCount, unitsPerEm),
  );
};

export const readFontMetrics = (font: Uint8Array): FontMetrics | undefined => {
  try {
    return readMetrics(fontView(font));
  } catch {
    return undefined;
  }
};
