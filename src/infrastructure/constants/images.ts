import type { ImageResolution } from '@domain/contracts/image-resolver';
import type { Signature } from '@infrastructure/images/image-mime-type';

export const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export const PNG_HEADER_CHUNK = 'IHDR';

export const PNG_HEADER_CHUNK_OFFSET = 12;

export const PNG_WIDTH_OFFSET = 16;

export const PNG_HEIGHT_OFFSET = 20;

export const PNG_DIMENSION_SIZE = 4;

export const PNG_MIN_LENGTH = PNG_HEIGHT_OFFSET + PNG_DIMENSION_SIZE;

export const MARKER_PREFIX = 0xff;

export const JPEG_START_OF_IMAGE = 0xd8;

export const JPEG_END_OF_IMAGE = 0xd9;

export const JPEG_START_OF_SCAN = 0xda;

export const JPEG_TEMPORARY_MARKER = 0x01;

export const JPEG_FIRST_RESTART = 0xd0;

export const JPEG_LAST_RESTART = 0xd7;

export const JPEG_FIRST_FRAME = 0xc0;

export const JPEG_LAST_FRAME = 0xcf;

export const JPEG_NON_FRAME_MARKERS = new Set([0xc4, 0xc8, 0xcc]);

export const JPEG_FRAME_HEIGHT_OFFSET = 5;

export const JPEG_FRAME_WIDTH_OFFSET = 7;

export const DATA_URL_PREFIX = /^data:/i;

export const REMOTE_URL_PREFIX = /^https?:\/\//i;

export const PROTOCOL_RELATIVE_PREFIX = '//';

export const FILE_URL_PREFIX = /^file:\/\//i;

export const QUERY_OR_FRAGMENT = /[?#].*$/;

export const WHITESPACE_RUN = /\s/g;

export const BASE64_PARAMETER = 'base64';

export const DEFAULT_DATA_URL_MIME_TYPE = 'text/plain';

export const IMAGE_SIGNATURES: readonly Signature[] = [
  { mimeType: 'image/gif', bytes: 'GIF87a', offset: 0 },
  { mimeType: 'image/gif', bytes: 'GIF89a', offset: 0 },
  { mimeType: 'image/webp', bytes: 'WEBP', offset: 8 },
  { mimeType: 'image/bmp', bytes: 'BM', offset: 0 },
  { mimeType: 'image/avif', bytes: 'ftypavif', offset: 4 },
];

export const SVG_MIME_TYPE = 'image/svg+xml';

export const SVG_SNIFF_LENGTH = 1024;

export const SVG_ROOT = /<svg[\s>]/i;

export const IMAGE_MIME_PREFIX = 'image/';

export const PATH_SEPARATORS = /[\\/]/;

export const CURRENT_DIRECTORY = '.';

export const PARENT_DIRECTORY = '..';

export const UNSUPPORTED_IMAGE: ImageResolution = {
  status: 'failed',
  code: 'IMAGE_FORMAT_UNSUPPORTED',
};

export const PNG_MIME_TYPE = 'image/png';

export const REMOTE_IMAGE_TIMEOUT_MS = 10_000;

export const JPEG_MIME_TYPE = 'image/jpeg';

export const JPEG_FIRST_SEGMENT_OFFSET = 2;

export const JPEG_MARKER_SIZE = 2;

export const JPEG_SEGMENT_HEADER_SIZE = 4;

export const JPEG_SEGMENT_LENGTH_OFFSET = 2;

export const CANVAS_CONTEXT = '2d';

export const DATA_URL_SCHEME = 'data:';
