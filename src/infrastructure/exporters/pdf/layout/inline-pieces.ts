import type { FontFaceStyle } from '@domain/contracts/font-provider';
import type { ResolvedImage } from '@domain/contracts/image-resolver';
import type { InlineNode } from '@domain/models/document-ast';
import { isNavigableHref } from '@domain/models/link-target';
import { fitImage } from '@shared/theme/image-fit';
import { type HexColor, inlineCodeSizePt } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import type { FontRole } from '@infrastructure/exporters/pdf/layout/draw-commands';
import { TEXT_TOKENS, LEADING_WHITESPACE } from '@infrastructure/constants/pdf';

export interface TextStyle {
  readonly role: FontRole;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly sizePt: number;
  readonly color: HexColor;
  readonly strike: boolean;
  readonly code: boolean;
  readonly risePt: number;
  readonly link?: string;
}

export type Piece =
  | {
      readonly type: 'text';
      readonly text: string;
      readonly style: TextStyle;
      readonly isSpace: boolean;
    }
  | {
      readonly type: 'image';
      readonly image: ResolvedImage;
      readonly widthPt: number;
      readonly heightPt: number;
      readonly link?: string;
    }
  | { readonly type: 'break' };

export interface PieceFrame {
  readonly maxImageWidthPt: number;
  readonly maxImageHeightPt: number;
  readonly images: ReadonlyMap<string, ResolvedImage>;
}

export const faceOf = (style: TextStyle): FontFaceStyle => {
  if (style.bold && style.italic) {
    return 'boldItalic';
  }
  if (style.bold) {
    return 'bold';
  }
  return style.italic ? 'italic' : 'regular';
};

export const baseTextStyle = (
  sizePt: number,
  overrides: Partial<TextStyle> = {},
): TextStyle => ({
  role: 'body',
  bold: false,
  italic: false,
  sizePt,
  color: theme.colors.text,
  strike: false,
  code: false,
  risePt: 0,
  ...overrides,
});

export const textPieces = (text: string, style: TextStyle): Piece[] =>
  (text.match(TEXT_TOKENS) ?? []).map((token) => ({
    type: 'text',
    text: token,
    style,
    isSpace: LEADING_WHITESPACE.test(token),
  }));

const linkStyle = (style: TextStyle, href: string): TextStyle => {
  const linked = { ...style, color: theme.colors.link };
  return isNavigableHref(href) ? { ...linked, link: href.trim() } : linked;
};

const codeStyle = (style: TextStyle): TextStyle => ({
  ...style,
  role: 'mono',
  code: true,
  sizePt: inlineCodeSizePt(style.sizePt),
});

const superscriptStyle = (style: TextStyle): TextStyle => ({
  ...style,
  sizePt: style.sizePt * theme.typography.superscriptScale,
  risePt: style.risePt + style.sizePt * theme.typography.superscriptRiseRatio,
});

const imagePieces = (
  src: string,
  alt: string,
  style: TextStyle,
  frame: PieceFrame,
): Piece[] => {
  const image = frame.images.get(src);
  if (image === undefined) {
    return textPieces(alt, { ...style, italic: true });
  }
  const box = fitImage(
    image.widthPx,
    image.heightPx,
    frame.maxImageWidthPt,
    frame.maxImageHeightPt,
  );
  return [
    {
      type: 'image',
      image,
      widthPt: box.widthPt,
      heightPt: box.heightPt,
      ...(style.link === undefined ? {} : { link: style.link }),
    },
  ];
};

export const inlinePieces = (
  nodes: readonly InlineNode[],
  style: TextStyle,
  frame: PieceFrame,
): Piece[] =>
  nodes.flatMap((node): Piece[] => {
    switch (node.type) {
      case 'text':
        return textPieces(node.value, style);
      case 'bold':
        return inlinePieces(node.children, { ...style, bold: true }, frame);
      case 'italic':
        return inlinePieces(node.children, { ...style, italic: true }, frame);
      case 'strike':
        return inlinePieces(node.children, { ...style, strike: true }, frame);
      case 'inlineCode':
        return textPieces(node.value, codeStyle(style));
      case 'link':
        return inlinePieces(node.children, linkStyle(style, node.href), frame);
      case 'image':
        return imagePieces(node.src, node.alt, style, frame);
      case 'lineBreak':
        return [{ type: 'break' }];
      case 'footnoteReference':
        return textPieces(String(node.index), superscriptStyle(style));
    }
  });
