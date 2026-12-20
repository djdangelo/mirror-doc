import type {
  FontFaceStyle,
  FontFaces,
} from '../../domain/contracts/font-provider';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '../../domain/models/result';
import {
  type FontFamilyEntry,
  fontFilePath,
} from '../../shared/theme/font-catalog';
import { readSupportedCodePoints } from './truetype-cmap';

export type FontFileFetcher = (path: string) => Promise<Uint8Array | undefined>;

interface LoadedFace {
  readonly data: Uint8Array;
  readonly codePoints: ReadonlySet<number>;
}

const loadFace = async (
  entry: FontFamilyEntry,
  face: FontFaceStyle,
  fetchFile: FontFileFetcher,
): Promise<Result<LoadedFace, ConversionError>> => {
  const path = fontFilePath(entry, face);
  const data = await fetchFile(path);
  const codePoints =
    data === undefined ? undefined : readSupportedCodePoints(data);
  return data === undefined || codePoints === undefined
    ? err(conversionError('FONT_LOAD_FAILED', path))
    : ok({ data, codePoints });
};

const intersect = (
  first: ReadonlySet<number>,
  others: readonly ReadonlySet<number>[],
): ReadonlySet<number> =>
  new Set(
    [...first].filter((codePoint) =>
      others.every((other) => other.has(codePoint)),
    ),
  );

export const loadFontFaces = async (
  entry: FontFamilyEntry,
  fetchFile: FontFileFetcher,
): Promise<Result<FontFaces, ConversionError>> => {
  const [regular, bold, italic, boldItalic] = await Promise.all([
    loadFace(entry, 'regular', fetchFile),
    loadFace(entry, 'bold', fetchFile),
    loadFace(entry, 'italic', fetchFile),
    loadFace(entry, 'boldItalic', fetchFile),
  ]);
  if (!regular.ok) {
    return regular;
  }
  if (!bold.ok) {
    return bold;
  }
  if (!italic.ok) {
    return italic;
  }
  if (!boldItalic.ok) {
    return boldItalic;
  }
  return ok({
    familyName: entry.familyName,
    regular: regular.value.data,
    bold: bold.value.data,
    italic: italic.value.data,
    boldItalic: boldItalic.value.data,
    supportedCodePoints: intersect(regular.value.codePoints, [
      bold.value.codePoints,
      italic.value.codePoints,
      boldItalic.value.codePoints,
    ]),
  });
};
