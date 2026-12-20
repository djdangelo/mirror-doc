export const TABLE_COUNT_OFFSET = 4;

export const TABLE_DIRECTORY_OFFSET = 12;

export const TABLE_RECORD_SIZE = 16;

export const TABLE_OFFSET_FIELD = 8;

export const ENCODING_RECORD_OFFSET = 4;

export const ENCODING_RECORD_SIZE = 8;

export const CMAP_TAG = 'cmap';

export const PLATFORM_UNICODE = 0;

export const PLATFORM_WINDOWS = 3;

export const WINDOWS_UNICODE_BMP = 1;

export const WINDOWS_UNICODE_FULL = 10;

export const SEGMENT_MAPPING_FORMAT = 4;

export const SEGMENTED_COVERAGE_FORMAT = 12;

export const PREFERRED_FORMATS = [
  SEGMENTED_COVERAGE_FORMAT,
  SEGMENT_MAPPING_FORMAT,
];

export const MISSING_GLYPH = 0;

export const LAST_BMP_CODE_POINT = 0xfffe;

export const LAST_CODE_POINT = 0x10ffff;

export const UINT16_MASK = 0xffff;

export const HEAD_TAG = 'head';

export const HHEA_TAG = 'hhea';

export const HMTX_TAG = 'hmtx';

export const UNITS_PER_EM_OFFSET = 18;

export const ASCENDER_OFFSET = 4;

export const DESCENDER_OFFSET = 6;

export const HORIZONTAL_METRICS_COUNT_OFFSET = 34;

export const HORIZONTAL_METRIC_SIZE = 4;

export const UINT16_SIZE = 2;

export const TAG_LENGTH = 4;

export const ENCODING_RECORD_COUNT_OFFSET = 2;

export const ENCODING_ID_FIELD = 2;

export const SUBTABLE_OFFSET_FIELD = 4;

export const SEGMENT_COUNT_X2_OFFSET = 6;

export const SEGMENT_END_CODES_OFFSET = 14;

export const SEGMENT_RESERVED_PAD = 2;

export const NO_RANGE_OFFSET = 0;

export const GROUP_COUNT_OFFSET = 12;

export const GROUPS_OFFSET = 16;

export const GROUP_SIZE = 12;

export const GROUP_END_CODE_FIELD = 4;

export const GROUP_START_GLYPH_FIELD = 8;
