import type { FontFamilyId } from '@domain/models/export-options';
import type { ConversionError, Result } from '@domain/models/result';

export type FontFaceStyle = 'regular' | 'bold' | 'italic' | 'boldItalic';

export interface FontFaces {
  readonly familyName: string;
  readonly regular: Uint8Array;
  readonly bold: Uint8Array;
  readonly italic: Uint8Array;
  readonly boldItalic: Uint8Array;
  readonly supportedCodePoints: ReadonlySet<number>;
}

export interface FontSet {
  readonly body: FontFaces;
  readonly mono: FontFaces;
}

export interface FontProvider {
  load(fontFamily: FontFamilyId): Promise<Result<FontSet, ConversionError>>;
}
