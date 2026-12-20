import type { FontFaceStyle } from '../../domain/contracts/font-provider';
import type { FontFamilyId } from '../../domain/models/export-options';
import {
  BODY_FONTS,
  FONT_FACE_STYLES,
  type FontFamilyEntry,
  MONO_FONT,
  fontFilePath,
} from '../../shared/theme/font-catalog';

const PREVIEW_FAMILY_PREFIX = 'mirror-doc';

const FACE_DESCRIPTORS: Readonly<Record<FontFaceStyle, FontFaceDescriptors>> = {
  regular: { weight: 'normal', style: 'normal' },
  bold: { weight: 'bold', style: 'normal' },
  italic: { weight: 'normal', style: 'italic' },
  boldItalic: { weight: 'bold', style: 'italic' },
};

export const previewFamilyName = (entry: FontFamilyEntry): string =>
  `${PREVIEW_FAMILY_PREFIX} ${entry.familyName}`;

export const previewFontStack = (entry: FontFamilyEntry): string =>
  `"${previewFamilyName(entry)}", "${entry.familyName}", ${entry.cssFallback}`;

export interface FontFaceRegistry {
  register(family: string, url: string, descriptors: FontFaceDescriptors): void;
}

export const documentFontRegistry = (fonts: FontFaceSet): FontFaceRegistry => ({
  register(family, url, descriptors) {
    fonts.add(new FontFace(family, `url("${url}")`, descriptors));
  },
});

export class PreviewFontLoader {
  private readonly registered = new Set<string>();

  constructor(
    private readonly registry: FontFaceRegistry,
    private readonly baseUrl: string,
  ) {}

  ensure(fontFamily: FontFamilyId): void {
    this.register(BODY_FONTS[fontFamily]);
    this.register(MONO_FONT);
  }

  private register(entry: FontFamilyEntry): void {
    if (this.registered.has(entry.directory)) {
      return;
    }
    this.registered.add(entry.directory);
    for (const face of FONT_FACE_STYLES) {
      const url = new URL(fontFilePath(entry, face), this.baseUrl).href;
      this.registry.register(
        previewFamilyName(entry),
        url,
        FACE_DESCRIPTORS[face],
      );
    }
  }
}
