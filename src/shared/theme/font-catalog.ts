import type { FontFaceStyle } from '../../domain/contracts/font-provider';
import type { FontFamilyId } from '../../domain/models/export-options';

export interface FontFamilyEntry {
  readonly familyName: string;
  readonly directory: string;
  readonly cssFallback: string;
}

export const DEFAULT_FONT_FAMILY: FontFamilyId = 'liberation-sans';

export const FONT_BASE_PATH = 'fonts';

export const BODY_FONTS: Readonly<Record<FontFamilyId, FontFamilyEntry>> = {
  'liberation-sans': {
    familyName: 'Liberation Sans',
    directory: 'liberation-sans',
    cssFallback: 'Arial, Helvetica, sans-serif',
  },
  'liberation-serif': {
    familyName: 'Liberation Serif',
    directory: 'liberation-serif',
    cssFallback: '"Times New Roman", Times, serif',
  },
  roboto: {
    familyName: 'Roboto',
    directory: 'roboto',
    cssFallback: 'Roboto, Arial, sans-serif',
  },
  'open-sans': {
    familyName: 'Open Sans',
    directory: 'open-sans',
    cssFallback: '"Open Sans", Arial, sans-serif',
  },
  lato: {
    familyName: 'Lato',
    directory: 'lato',
    cssFallback: 'Lato, Arial, sans-serif',
  },
  merriweather: {
    familyName: 'Merriweather',
    directory: 'merriweather',
    cssFallback: 'Merriweather, Georgia, serif',
  },
};

export const MONO_FONT: FontFamilyEntry = {
  familyName: 'Liberation Mono',
  directory: 'liberation-mono',
  cssFallback: '"Courier New", Courier, monospace',
};

const FACE_SUFFIXES: Readonly<Record<FontFaceStyle, string>> = {
  regular: 'regular',
  bold: 'bold',
  italic: 'italic',
  boldItalic: 'bold-italic',
};

export const FONT_FACE_STYLES: readonly FontFaceStyle[] = [
  'regular',
  'bold',
  'italic',
  'boldItalic',
];

export const fontFilePath = (
  entry: FontFamilyEntry,
  face: FontFaceStyle,
): string =>
  `${FONT_BASE_PATH}/${entry.directory}/${entry.directory}-${FACE_SUFFIXES[face]}.ttf`;
