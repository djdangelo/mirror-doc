import type { ResolvedImageMimeType } from '@domain/contracts/image-resolver';
import type { FontFaceStyle } from '@domain/contracts/font-provider';
import type { FontRef } from '@infrastructure/exporters/pdf/layout/draw-commands';

export const JSPDF_STYLES = {
  regular: 'normal',
  bold: 'bold',
  italic: 'italic',
  boldItalic: 'bolditalic',
} as const satisfies Record<FontFaceStyle, string>;

export const UNICODE_ENCODING = 'Identity-H';

export const BINARY_CHUNK = 0x8000;

export const ROUND_STROKE = 'round';

export const TEXT_TOKENS = /\s+|\S+/g;

export const LEADING_WHITESPACE = /^\s/;

export const MARKER_FONT: FontRef = { role: 'body', face: 'regular' };

export const FONT_ID_PREFIX = 'mirror-doc';

export const FONT_FILE_EXTENSION = '.ttf';

export const FONT_NAME_SPACES = /\s+/g;

export const PDF_UNIT = 'pt';

export const PDF_ORIENTATION = 'portrait';

export const PDF_OUTPUT_TYPE = 'blob';

export const TEXT_BASELINE = 'alphabetic';

export const PAINT_FILL = 'F';

export const PAINT_STROKE = 'S';

export const PAINT_FILL_AND_STROKE = 'FD';

export const UNIT_SCALE: [number, number] = [1, 1];

export const IMAGE_FORMATS = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
} as const satisfies Record<ResolvedImageMimeType, string>;
