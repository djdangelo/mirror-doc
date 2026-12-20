import type { HexColor } from '../../../shared/theme/tokens';
import { ptToPx } from '../../../shared/theme/units';

const TWIPS_PER_PT = 20;
const HALF_POINTS_PER_PT = 2;
const EIGHTHS_PER_PT = 8;
const AUTO_LINE_UNIT = 240;

export const twips = (pt: number): number => Math.round(pt * TWIPS_PER_PT);

export const halfPoints = (pt: number): number =>
  Math.round(pt * HALF_POINTS_PER_PT);

export const borderEighths = (pt: number): number =>
  Math.round(pt * EIGHTHS_PER_PT);

export const autoLineSpacing = (lineHeight: number): number =>
  Math.round(lineHeight * AUTO_LINE_UNIT);

export const pixels = (pt: number): number => Math.round(ptToPx(pt));

export const docxColor = (color: HexColor): string =>
  color.slice(1).toUpperCase();
