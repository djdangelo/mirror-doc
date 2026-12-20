// Construye fuentes TrueType mínimas (solo la tabla cmap) para probar la lectura de glifos.

class ByteWriter {
  readonly bytes: number[] = [];

  u16(value: number): this {
    this.bytes.push((value >> 8) & 0xff, value & 0xff);
    return this;
  }

  u32(value: number): this {
    return this.u16(Math.floor(value / 0x10000)).u16(value & 0xffff);
  }

  tag(value: string): this {
    for (const character of value) {
      this.bytes.push(character.charCodeAt(0));
    }
    return this;
  }

  append(other: readonly number[]): this {
    this.bytes.push(...other);
    return this;
  }
}

export interface Format4Segment {
  readonly start: number;
  readonly end: number;
  readonly delta: number;
  // Si se indica, el segmento usa idRangeOffset y estos son los glifos por código.
  readonly glyphIds?: readonly number[];
}

export const format4Subtable = (
  segments: readonly Format4Segment[],
): readonly number[] => {
  const all: readonly Format4Segment[] = [
    ...segments,
    { start: 0xffff, end: 0xffff, delta: 1 },
  ];
  const count = all.length;
  const writer = new ByteWriter()
    .u16(4)
    .u16(0)
    .u16(0)
    .u16(count * 2)
    .u16(0)
    .u16(0)
    .u16(0);
  all.forEach((segment) => writer.u16(segment.end));
  writer.u16(0);
  all.forEach((segment) => writer.u16(segment.start));
  all.forEach((segment) => writer.u16(segment.delta & 0xffff));
  let glyphArrayIndex = 0;
  const glyphArray: number[] = [];
  all.forEach((segment, index) => {
    if (segment.glyphIds !== undefined) {
      writer.u16((count - index) * 2 + glyphArrayIndex * 2);
      glyphArray.push(...segment.glyphIds);
      glyphArrayIndex += segment.glyphIds.length;
    } else {
      writer.u16(0);
    }
  });
  glyphArray.forEach((glyph) => writer.u16(glyph));
  return writer.bytes;
};

export interface Format12Group {
  readonly start: number;
  readonly end: number;
  readonly startGlyph: number;
}

export const format12Subtable = (
  groups: readonly Format12Group[],
): readonly number[] => {
  const writer = new ByteWriter()
    .u16(12)
    .u16(0)
    .u32(16 + groups.length * 12)
    .u32(0)
    .u32(groups.length);
  groups.forEach((group) =>
    writer.u32(group.start).u32(group.end).u32(group.startGlyph),
  );
  return writer.bytes;
};

export interface EncodedSubtable {
  readonly platformId: number;
  readonly encodingId: number;
  readonly bytes: readonly number[];
}

export const trueTypeFont = (
  subtables: readonly EncodedSubtable[],
): Uint8Array<ArrayBuffer> => {
  const cmap = new ByteWriter().u16(0).u16(subtables.length);
  let offset = 4 + subtables.length * 8;
  for (const subtable of subtables) {
    cmap.u16(subtable.platformId).u16(subtable.encodingId).u32(offset);
    offset += subtable.bytes.length;
  }
  subtables.forEach((subtable) => cmap.append(subtable.bytes));

  const font = new ByteWriter()
    .u32(0x00010000)
    .u16(1)
    .u16(0)
    .u16(0)
    .u16(0)
    .tag('cmap')
    .u32(0)
    .u32(28)
    .u32(cmap.bytes.length)
    .append(cmap.bytes);
  return new Uint8Array(font.bytes);
};
