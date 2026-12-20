import type { HeadingLevel } from '../../domain/models/document-ast';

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

const colors: ThemeColors = {
  text: '#1f2328',
  muted: '#59636e',
  link: '#0969da',
  border: '#d1d9e0',
  codeBackground: '#f6f8fa',
  inlineCodeBackground: '#eff1f3',
  tableHeaderBackground: '#f6f8fa',
  checkboxBorder: '#59636e',
  checkboxFill: '#ffffff',
  checkboxMark: '#1f2328',
};

export const theme: Theme = {
  colors,
  typography: {
    bodySizePt: 11,
    lineHeight: 1.4,
    codeSizePt: 9.5,
    footnoteSizePt: 9,
    superscriptScale: 0.7,
    superscriptRiseRatio: 0.35,
    strikePositionRatio: 0.3,
    decorationThicknessRatio: 0.06,
  },
  headings: {
    1: {
      sizePt: 24,
      spaceBeforePt: 18,
      spaceAfterPt: 10,
      color: colors.text,
      ruleBelow: true,
    },
    2: {
      sizePt: 19,
      spaceBeforePt: 16,
      spaceAfterPt: 8,
      color: colors.text,
      ruleBelow: true,
    },
    3: {
      sizePt: 15,
      spaceBeforePt: 14,
      spaceAfterPt: 6,
      color: colors.text,
      ruleBelow: false,
    },
    4: {
      sizePt: 13,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: colors.text,
      ruleBelow: false,
    },
    5: {
      sizePt: 11.5,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: colors.text,
      ruleBelow: false,
    },
    6: {
      sizePt: 11,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: colors.muted,
      ruleBelow: false,
    },
  },
  headingRule: {
    thicknessPt: 0.75,
    gapPt: 4,
  },
  spacing: {
    paragraphAfterPt: 8,
    blockGapPt: 8,
  },
  codeBlock: {
    paddingPt: 8,
    borderWidthPt: 0.75,
    inlinePaddingPt: 1.5,
    tabSize: 4,
  },
  blockquote: {
    barWidthPt: 3,
    gapPt: 10,
  },
  list: {
    indentPt: 18,
    markerGapPt: 6,
    itemGapPt: 2,
    bulletSizeRatio: 0.32,
    bullets: ['disc', 'circle', 'square'],
    bulletGlyphs: { disc: '•', circle: '◦', square: '▪' },
    checkboxSizePt: 8,
    checkboxBorderWidthPt: 0.75,
    markerCenterRatio: 0.33,
    checkmarkPoints: [
      [0.22, 0.52],
      [0.42, 0.72],
      [0.78, 0.3],
    ],
    checkmarkWidthRatio: 0.14,
  },
  table: {
    cellPaddingXPt: 5,
    cellPaddingYPt: 3,
    borderWidthPt: 0.75,
    minColumnWidthMm: 20,
  },
  thematicBreak: {
    thicknessPt: 1.5,
    spaceAroundPt: 12,
  },
  footnotes: {
    spaceBeforePt: 18,
    separatorWidthRatio: 0.33,
    separatorThicknessPt: 0.5,
  },
  image: {
    fallbackWidthPx: 300,
    fallbackHeightPx: 150,
  },
  nesting: {
    maxDepth: 6,
  },
  pagination: {
    keepWithNextLines: 2,
  },
};

export const bulletShapeForDepth = (depth: number): BulletShape => {
  const { bullets } = theme.list;
  return bullets[depth % bullets.length] ?? 'disc';
};

export const inlineCodeSizePt = (textSizePt: number): number =>
  (textSizePt * theme.typography.codeSizePt) / theme.typography.bodySizePt;
