import {
  TABLE_COUNT_OFFSET,
  TABLE_DIRECTORY_OFFSET,
  TABLE_RECORD_SIZE,
  TABLE_OFFSET_FIELD,
  TAG_LENGTH,
} from '@infrastructure/constants/truetype';

export const fontView = (font: Uint8Array): DataView =>
  new DataView(font.buffer, font.byteOffset, font.byteLength);

const readTag = (view: DataView, offset: number): string =>
  String.fromCharCode(
    ...Array.from({ length: TAG_LENGTH }, (_, index) =>
      view.getUint8(offset + index),
    ),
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
