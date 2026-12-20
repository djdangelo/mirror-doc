import type { HexColor } from '@shared/theme/tokens';
import { ptToPx } from '@shared/theme/units';
import {
  TWIPS_PER_PT,
  HALF_POINTS_PER_PT,
  EIGHTHS_PER_PT,
  AUTO_LINE_UNIT,
} from '@infrastructure/constants/docx';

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
