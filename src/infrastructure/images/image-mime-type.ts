import {
  IMAGE_SIGNATURES,
  SVG_MIME_TYPE,
  SVG_SNIFF_LENGTH,
  SVG_ROOT,
  IMAGE_MIME_PREFIX,
} from '@infrastructure/constants/images';

export interface Signature {
  readonly mimeType: string;
  readonly bytes: string;
  readonly offset: number;
}

const matches = (data: Uint8Array, signature: Signature): boolean =>
  data.length >= signature.offset + signature.bytes.length &&
  Array.from(signature.bytes).every(
    (character, index) =>
      data[signature.offset + index] === character.charCodeAt(0),
  );

const looksLikeSvg = (data: Uint8Array): boolean =>
  SVG_ROOT.test(new TextDecoder().decode(data.subarray(0, SVG_SNIFF_LENGTH)));

const sniffMimeType = (data: Uint8Array): string | undefined =>
  IMAGE_SIGNATURES.find((signature) => matches(data, signature))?.mimeType ??
  (looksLikeSvg(data) ? SVG_MIME_TYPE : undefined);

export const decodableMimeType = (
  data: Uint8Array,
  declaredMimeType: string,
): string | undefined => {
  const sniffed = sniffMimeType(data);
  if (sniffed !== undefined) {
    return sniffed;
  }
  const declared = declaredMimeType.trim().toLowerCase();
  return declared.startsWith(IMAGE_MIME_PREFIX) ? declared : undefined;
};
