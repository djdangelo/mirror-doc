import { Buffer } from 'buffer';
import type {
  FontFaces,
  FontSet,
} from '../../../domain/contracts/font-provider';

const toBuffer = (data: Uint8Array): Buffer => Buffer.from(data);

const embeddedFont = (faces: FontFaces) => ({
  name: faces.familyName,
  data: toBuffer(faces.regular),
  bold: toBuffer(faces.bold),
  italic: toBuffer(faces.italic),
  boldItalic: toBuffer(faces.boldItalic),
});

export const embeddedFonts = (fonts: FontSet) => [
  embeddedFont(fonts.body),
  embeddedFont(fonts.mono),
];

export const fontCovering = (fonts: FontSet, text: string): string => {
  const codePoints = Array.from(text, (character) => character.codePointAt(0));
  const covers = (faces: FontFaces): boolean =>
    codePoints.every(
      (codePoint) =>
        codePoint !== undefined && faces.supportedCodePoints.has(codePoint),
    );
  return !covers(fonts.body) && covers(fonts.mono)
    ? fonts.mono.familyName
    : fonts.body.familyName;
};
