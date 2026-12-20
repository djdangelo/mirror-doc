const TABLE_COUNT_OFFSET = 4;
const TABLE_DIRECTORY_OFFSET = 12;
const TABLE_RECORD_SIZE = 16;
const TABLE_OFFSET_FIELD = 8;

export const fontView = (font: Uint8Array): DataView =>
  new DataView(font.buffer, font.byteOffset, font.byteLength);

const readTag = (view: DataView, offset: number): string =>
  String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );

export const findTable = (view: DataView, tag: string): number | undefined => {
  const tableCount = view.getUint16(TABLE_COUNT_OFFSET);
  for (let index = 0; index < tableCount; index += 1) {
    const record = TABLE_DIRECTORY_OFFSET + index * TABLE_RECORD_SIZE;
    if (readTag(view, record) === tag) {
      return view.getUint32(record + TABLE_OFFSET_FIELD);
    }
  }
  return undefined;
};
