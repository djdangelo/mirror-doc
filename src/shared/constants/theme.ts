import type { Theme, ThemeColors } from '@shared/theme/tokens';

export const THEME_COLORS: ThemeColors = {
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
  colors: THEME_COLORS,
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
      color: THEME_COLORS.text,
      ruleBelow: true,
    },
    2: {
      sizePt: 19,
      spaceBeforePt: 16,
      spaceAfterPt: 8,
      color: THEME_COLORS.text,
      ruleBelow: true,
    },
    3: {
      sizePt: 15,
      spaceBeforePt: 14,
      spaceAfterPt: 6,
      color: THEME_COLORS.text,
      ruleBelow: false,
    },
    4: {
      sizePt: 13,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: THEME_COLORS.text,
      ruleBelow: false,
    },
    5: {
      sizePt: 11.5,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: THEME_COLORS.text,
      ruleBelow: false,
    },
    6: {
      sizePt: 11,
      spaceBeforePt: 12,
      spaceAfterPt: 6,
      color: THEME_COLORS.muted,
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
