import type { ResolvedImage } from '@domain/contracts/image-resolver';
import type { FontRef } from '@infrastructure/exporters/pdf/layout/draw-commands';
import {
  type Piece,
  type TextStyle,
  faceOf,
} from '@infrastructure/exporters/pdf/layout/inline-pieces';
import type { TextMeasurer } from '@infrastructure/exporters/pdf/layout/text-measurer';

export type PlacedItem =
  | {
      readonly type: 'text';
      readonly text: string;
      readonly style: TextStyle;
      readonly isSpace: boolean;
      readonly x: number;
      readonly width: number;
    }
  | {
      readonly type: 'image';
      readonly image: ResolvedImage;
      readonly x: number;
      readonly width: number;
      readonly height: number;
      readonly link?: string;
    };

export interface Line {
  readonly items: readonly PlacedItem[];
  readonly width: number;
  readonly ascent: number;
  readonly descent: number;
}

export interface BreakOptions {
  readonly maxWidth: number;
  readonly strut: TextStyle;
  readonly lineHeight: number;
  readonly preserveSpaces: boolean;
}

type TextPiece = Extract<Piece, { type: 'text' }>;

type Segment =
  | { readonly type: 'word'; readonly pieces: readonly TextPiece[] }
  | { readonly type: 'space'; readonly piece: TextPiece }
  | {
      readonly type: 'image';
      readonly piece: Extract<Piece, { type: 'image' }>;
    }
  | { readonly type: 'break' };

export const fontOf = (style: TextStyle): FontRef => ({
  role: style.role,
  face: faceOf(style),
});

const segmentsOf = (pieces: readonly Piece[]): readonly Segment[] => {
  const segments: Segment[] = [];
  let word: TextPiece[] = [];
  const flushWord = (): void => {
    if (word.length > 0) {
      segments.push({ type: 'word', pieces: word });
      word = [];
    }
  };
  for (const piece of pieces) {
    if (piece.type === 'text' && !piece.isSpace) {
      word.push(piece);
      continue;
    }
    flushWord();
    if (piece.type === 'text') {
      segments.push({ type: 'space', piece });
    } else if (piece.type === 'image') {
      segments.push({ type: 'image', piece });
    } else {
      segments.push({ type: 'break' });
    }
  }
  flushWord();
  return segments;
};

class LineBuilder {
  readonly lines: Line[] = [];
  private items: PlacedItem[] = [];
  private x = 0;

  constructor(
    private readonly measurer: TextMeasurer,
    private readonly options: BreakOptions,
  ) {}

  get isEmpty(): boolean {
    return this.items.length === 0;
  }

  get remaining(): number {
    return this.options.maxWidth - this.x;
  }

  textWidth(piece: TextPiece, text: string = piece.text): number {
    return this.measurer.width(text, fontOf(piece.style), piece.style.sizePt);
  }

  placeText(piece: TextPiece, text: string, width: number): void {
    const last = this.items.at(-1);
    if (
      last?.type === 'text' &&
      last.style === piece.style &&
      last.isSpace === piece.isSpace &&
      last.x + last.width === this.x
    ) {
      this.items[this.items.length - 1] = {
        ...last,
        text: last.text + text,
        width: last.width + width,
      };
    } else {
      this.items.push({
        type: 'text',
        text,
        style: piece.style,
        isSpace: piece.isSpace,
        x: this.x,
        width,
      });
    }
    this.x += width;
  }

  placeImage(piece: Extract<Piece, { type: 'image' }>): void {
    this.items.push({
      type: 'image',
      image: piece.image,
      x: this.x,
      width: piece.widthPt,
      height: piece.heightPt,
      ...(piece.link === undefined ? {} : { link: piece.link }),
    });
    this.x += piece.widthPt;
  }

  finish(): void {
    const items = this.options.preserveSpaces
      ? this.items
      : trimTrailingSpaces(this.items);
    const last = items.at(-1);
    const metrics = this.verticalMetrics(items);
    this.lines.push({
      items,
      width: last === undefined ? 0 : last.x + last.width,
      ...metrics,
    });
    this.items = [];
    this.x = 0;
  }

  private verticalMetrics(items: readonly PlacedItem[]): {
    ascent: number;
    descent: number;
  } {
    const strut = this.textMetrics(this.options.strut);
    let ascent = strut.ascent;
    let descent = strut.descent;
    for (const item of items) {
      const metrics =
        item.type === 'image'
          ? { ascent: item.height, descent: 0 }
          : this.textMetrics(item.style);
      ascent = Math.max(ascent, metrics.ascent);
      descent = Math.max(descent, metrics.descent);
    }
    return { ascent, descent };
  }

  private textMetrics(style: TextStyle): { ascent: number; descent: number } {
    const font = fontOf(style);
    const ascent = this.measurer.ascent(font, style.sizePt);
    const descent = this.measurer.descent(font, style.sizePt);
    const halfLeading =
      (style.sizePt * this.options.lineHeight - ascent - descent) / 2;
    return {
      ascent: ascent + halfLeading + style.risePt,
      descent: Math.max(0, descent + halfLeading - style.risePt),
    };
  }
}

const trimTrailingSpaces = (
  items: readonly PlacedItem[],
): readonly PlacedItem[] => {
  let end = items.length;
  while (end > 0) {
    const item = items[end - 1];
    if (item?.type !== 'text' || !item.isSpace) {
      break;
    }
    end -= 1;
  }
  return items.slice(0, end);
};

const placeByCharacters = (
  builder: LineBuilder,
  pieces: readonly TextPiece[],
): void => {
  for (const piece of pieces) {
    for (const character of piece.text) {
      const width = builder.textWidth(piece, character);
      if (width > builder.remaining && !builder.isEmpty) {
        builder.finish();
      }
      builder.placeText(piece, character, width);
    }
  }
};

const placeWord = (
  builder: LineBuilder,
  pieces: readonly TextPiece[],
  maxWidth: number,
): void => {
  const widths = pieces.map((piece) => builder.textWidth(piece));
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (total > builder.remaining && !builder.isEmpty) {
    builder.finish();
  }
  if (total > maxWidth) {
    placeByCharacters(builder, pieces);
    return;
  }
  pieces.forEach((piece, index) => {
    builder.placeText(piece, piece.text, widths[index] ?? 0);
  });
};

export const breakLines = (
  pieces: readonly Piece[],
  measurer: TextMeasurer,
  options: BreakOptions,
): readonly Line[] => {
  const builder = new LineBuilder(measurer, options);
  for (const segment of segmentsOf(pieces)) {
    switch (segment.type) {
      case 'word':
        placeWord(builder, segment.pieces, options.maxWidth);
        break;
      case 'space':
        if (options.preserveSpaces) {
          placeWord(builder, [segment.piece], options.maxWidth);
        } else if (!builder.isEmpty) {
          builder.placeText(
            segment.piece,
            segment.piece.text,
            builder.textWidth(segment.piece),
          );
        }
        break;
      case 'image':
        if (segment.piece.widthPt > builder.remaining && !builder.isEmpty) {
          builder.finish();
        }
        builder.placeImage(segment.piece);
        break;
      case 'break':
        builder.finish();
        break;
    }
  }
  if (!builder.isEmpty || builder.lines.length === 0) {
    builder.finish();
  }
  return builder.lines;
};
