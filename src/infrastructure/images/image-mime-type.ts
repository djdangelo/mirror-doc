interface Signature {
  readonly mimeType: string;
  readonly bytes: string;
  readonly offset: number;
}

const SIGNATURES: readonly Signature[] = [
  { mimeType: 'image/gif', bytes: 'GIF87a', offset: 0 },
  { mimeType: 'image/gif', bytes: 'GIF89a', offset: 0 },
  { mimeType: 'image/webp', bytes: 'WEBP', offset: 8 },
  { mimeType: 'image/bmp', bytes: 'BM', offset: 0 },
  { mimeType: 'image/avif', bytes: 'ftypavif', offset: 4 },
];

const SVG_MIME_TYPE = 'image/svg+xml';
const SVG_SNIFF_LENGTH = 1024;
const SVG_ROOT = /<svg[\s>]/i;
const IMAGE_MIME_PREFIX = 'image/';

const matches = (data: Uint8Array, signature: Signature): boolean =>
  data.length >= signature.offset + signature.bytes.length &&
  Array.from(signature.bytes).every(
    (character, index) =>
      data[signature.offset + index] === character.charCodeAt(0),
  );

const looksLikeSvg = (data: Uint8Array): boolean =>
  SVG_ROOT.test(new TextDecoder().decode(data.subarray(0, SVG_SNIFF_LENGTH)));

const sniffMimeType = (data: Uint8Array): string | undefined =>
  SIGNATURES.find((signature) => matches(data, signature))?.mimeType ??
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
