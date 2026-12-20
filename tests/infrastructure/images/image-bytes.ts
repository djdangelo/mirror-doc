// Cabeceras mínimas de PNG y JPEG: bastan para leer formato y dimensiones.

const u16 = (value: number): number[] => [(value >> 8) & 0xff, value & 0xff];

const u32 = (value: number): number[] => [
  ...u16(Math.floor(value / 0x10000)),
  ...u16(value & 0xffff),
];

const ascii = (text: string): number[] =>
  Array.from(text, (character) => character.charCodeAt(0));

export const pngBytes = (
  width: number,
  height: number,
): Uint8Array<ArrayBuffer> =>
  new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...u32(13),
    ...ascii('IHDR'),
    ...u32(width),
    ...u32(height),
    8,
    6,
    0,
    0,
    0,
  ]);

export const jpegBytes = (
  width: number,
  height: number,
): Uint8Array<ArrayBuffer> =>
  new Uint8Array([
    0xff,
    0xd8,
    // APP0 (JFIF) de 16 bytes que hay que saltar.
    0xff,
    0xe0,
    ...u16(16),
    ...ascii('JFIF'),
    0,
    1,
    1,
    0,
    ...u16(1),
    ...u16(1),
    0,
    0,
    // Relleno permitido entre segmentos.
    0xff,
    // DHT, que no es un marcador de frame aunque esté en el rango 0xC0-0xCF.
    0xff,
    0xc4,
    ...u16(2),
    // SOF2 (progresivo).
    0xff,
    0xc2,
    ...u16(11),
    8,
    ...u16(height),
    ...u16(width),
    1,
    1,
    0x11,
    0,
  ]);

export const gifBytes = (): Uint8Array<ArrayBuffer> =>
  new Uint8Array([...ascii('GIF89a'), 1, 0, 1, 0, 0, 0, 0]);

export const textBytes = (text: string): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(text);

// PNG completo y decodificable (RGB de un solo color), para jsPDF.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});

const crc32 = (bytes: readonly number[]): number => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type: string, data: readonly number[]): number[] => {
  const body = [...ascii(type), ...data];
  return [...u32(data.length), ...body, ...u32(crc32(body))];
};

export const decodablePngBytes = (
  width: number,
  height: number,
  compress: (raw: Uint8Array) => Uint8Array,
): Uint8Array<ArrayBuffer> => {
  const row = [0, ...Array.from({ length: width }, () => [200, 40, 40]).flat()];
  const raw = new Uint8Array(Array.from({ length: height }, () => row).flat());
  return new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...chunk('IHDR', [...u32(width), ...u32(height), 8, 2, 0, 0, 0]),
    ...chunk('IDAT', [...compress(raw)]),
    ...chunk('IEND', []),
  ]);
};
