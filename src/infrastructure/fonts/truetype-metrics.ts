import { readCharacterMap } from './truetype-cmap';
import { findTable, fontView } from './truetype-tables';

const HEAD_TAG = 'head';
const HHEA_TAG = 'hhea';
const HMTX_TAG = 'hmtx';
const UNITS_PER_EM_OFFSET = 18;
const ASCENDER_OFFSET = 4;
const DESCENDER_OFFSET = 6;
const HORIZONTAL_METRICS_COUNT_OFFSET = 34;
const HORIZONTAL_METRIC_SIZE = 4;
const MISSING_GLYPH = 0;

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
