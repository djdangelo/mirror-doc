import type { HeadingLevel } from '@domain/models/document-ast';
import { theme } from '@shared/constants/theme';

export type HexColor = `#${string}`;

export type BulletShape = 'disc' | 'circle' | 'square';

export interface HeadingStyle {
  readonly sizePt: number;
  readonly spaceBeforePt: number;
  readonly spaceAfterPt: number;
  readonly color: HexColor;
  readonly ruleBelow: boolean;
}

export interface ThemeColors {
  readonly text: HexColor;
  readonly muted: HexColor;
  readonly link: HexColor;
  readonly border: HexColor;
  readonly codeBackground: HexColor;
  readonly inlineCodeBackground: HexColor;
  readonly tableHeaderBackground: HexColor;
  readonly checkboxBorder: HexColor;
  readonly checkboxFill: HexColor;
  readonly checkboxMark: HexColor;
}

export interface TypographyTokens {
  readonly bodySizePt: number;
  readonly lineHeight: number;
  readonly codeSizePt: number;
  readonly footnoteSizePt: number;
  readonly superscriptScale: number;
  readonly superscriptRiseRatio: number;
  readonly strikePositionRatio: number;
  readonly decorationThicknessRatio: number;
}

export interface HeadingRuleTokens {
  readonly thicknessPt: number;
  readonly gapPt: number;
}

export interface SpacingTokens {
  readonly paragraphAfterPt: number;
  readonly blockGapPt: number;
}

export interface CodeBlockTokens {
  readonly paddingPt: number;
  readonly borderWidthPt: number;
  readonly inlinePaddingPt: number;
  readonly tabSize: number;
}

export interface BlockquoteTokens {
  readonly barWidthPt: number;
  readonly gapPt: number;
}

export interface ListTokens {
  readonly indentPt: number;
  readonly markerGapPt: number;
  readonly itemGapPt: number;
  readonly bulletSizeRatio: number;
  readonly bullets: readonly BulletShape[];
  readonly bulletGlyphs: Readonly<Record<BulletShape, string>>;
  readonly checkboxSizePt: number;
  readonly checkboxBorderWidthPt: number;
  readonly markerCenterRatio: number;
  readonly checkmarkPoints: readonly (readonly [number, number])[];
  readonly checkmarkWidthRatio: number;
}

export interface TableTokens {
  readonly cellPaddingXPt: number;
  readonly cellPaddingYPt: number;
  readonly borderWidthPt: number;
  readonly minColumnWidthMm: number;
}

export interface ThematicBreakTokens {
  readonly thicknessPt: number;
  readonly spaceAroundPt: number;
}

export interface FootnoteTokens {
  readonly spaceBeforePt: number;
  readonly separatorWidthRatio: number;
  readonly separatorThicknessPt: number;
}

export interface ImageTokens {
  readonly fallbackWidthPx: number;
  readonly fallbackHeightPx: number;
}

export interface NestingTokens {
  readonly maxDepth: number;
}

export interface PaginationTokens {
  readonly keepWithNextLines: number;
}

export interface Theme {
  readonly colors: ThemeColors;
  readonly typography: TypographyTokens;
  readonly headings: Readonly<Record<HeadingLevel, HeadingStyle>>;
  readonly headingRule: HeadingRuleTokens;
  readonly spacing: SpacingTokens;
  readonly codeBlock: CodeBlockTokens;
  readonly blockquote: BlockquoteTokens;
  readonly list: ListTokens;
  readonly table: TableTokens;
  readonly thematicBreak: ThematicBreakTokens;
  readonly footnotes: FootnoteTokens;
  readonly image: ImageTokens;
  readonly nesting: NestingTokens;
  readonly pagination: PaginationTokens;
}

export const bulletShapeForDepth = (depth: number): BulletShape => {
  const { bullets } = theme.list;
  return bullets[depth % bullets.length] ?? 'disc';
};

export const inlineCodeSizePt = (textSizePt: number): number =>
  (textSizePt * theme.typography.codeSizePt) / theme.typography.bodySizePt;
