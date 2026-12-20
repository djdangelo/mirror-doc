import type { FontFaceStyle } from '@domain/contracts/font-provider';
import { FONT_BASE_PATH, FACE_SUFFIXES } from '@shared/constants/font-catalog';

export interface FontFamilyEntry {
  readonly familyName: string;
  readonly directory: string;
  readonly cssFallback: string;
}

export const fontFilePath = (
  entry: FontFamilyEntry,
  face: FontFaceStyle,
): string =>
  `${FONT_BASE_PATH}/${entry.directory}/${entry.directory}-${FACE_SUFFIXES[face]}.ttf`;
