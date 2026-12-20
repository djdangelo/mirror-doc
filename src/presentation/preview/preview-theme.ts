import type { FontFamilyId, PageSizeId } from '@domain/models/export-options';
import { BODY_FONTS, MONO_FONT } from '@shared/constants/font-catalog';
import { PAGE_MARGIN_MM, PAGE_SIZES } from '@shared/constants/page-sizes';
import { theme } from '@shared/constants/theme';
import { previewFontStack } from '@presentation/preview/preview-fonts';
import { HEADING_LEVELS } from '@domain/constants/document';
import { CSS_UNITS, PERCENT_SCALE } from '@presentation/constants/preview';

export interface PreviewThemeOptions {
  readonly fontFamily: FontFamilyId;
  readonly pageSize: PageSizeId;
}

const pt = (value: number): string => `${String(value)}${CSS_UNITS.pt}`;
const mm = (value: number): string => `${String(value)}${CSS_UNITS.mm}`;
const percent = (ratio: number): string =>
  `${String(ratio * PERCENT_SCALE)}${CSS_UNITS.percent}`;
const em = (ratio: number): string => `${String(ratio)}${CSS_UNITS.em}`;

const headingVariables = (): Record<string, string> =>
  Object.fromEntries(
    HEADING_LEVELS.flatMap((level) => {
      const style = theme.headings[level];
      const prefix = `--md-h${String(level)}`;
      return [
        [`${prefix}-size`, pt(style.sizePt)],
        [`${prefix}-before`, pt(style.spaceBeforePt)],
        [`${prefix}-color`, style.color],
      ];
    }),
  );

export const previewThemeVariables = (
  options: PreviewThemeOptions,
): Readonly<Record<string, string>> => {
  const page = PAGE_SIZES[options.pageSize];
  const { colors, typography } = theme;
  return {
    '--md-font-body': previewFontStack(BODY_FONTS[options.fontFamily]),
    '--md-font-mono': previewFontStack(MONO_FONT),
    '--md-page-width': mm(page.widthMm),
    '--md-page-height': mm(page.heightMm),
    '--md-page-margin': mm(PAGE_MARGIN_MM),
    '--md-text': colors.text,
    '--md-muted': colors.muted,
    '--md-link': colors.link,
    '--md-border': colors.border,
    '--md-code-bg': colors.codeBackground,
    '--md-inline-code-bg': colors.inlineCodeBackground,
    '--md-table-header-bg': colors.tableHeaderBackground,
    '--md-checkbox-border': colors.checkboxBorder,
    '--md-checkbox-fill': colors.checkboxFill,
    '--md-checkbox-mark': colors.checkboxMark,
    '--md-body-size': pt(typography.bodySizePt),
    '--md-line-height': String(typography.lineHeight),
    '--md-code-ratio': em(typography.codeSizePt / typography.bodySizePt),
    '--md-footnote-size': pt(typography.footnoteSizePt),
    '--md-superscript-scale': em(typography.superscriptScale),
    '--md-rule-thickness': pt(theme.headingRule.thicknessPt),
    '--md-rule-gap': pt(theme.headingRule.gapPt),
    '--md-code-padding': pt(theme.codeBlock.paddingPt),
    '--md-code-border': pt(theme.codeBlock.borderWidthPt),
    '--md-inline-code-padding': pt(theme.codeBlock.inlinePaddingPt),
    '--md-tab-size': String(theme.codeBlock.tabSize),
    '--md-quote-bar': pt(theme.blockquote.barWidthPt),
    '--md-quote-gap': pt(theme.blockquote.gapPt),
    '--md-list-indent': pt(theme.list.indentPt),
    '--md-marker-gap': pt(theme.list.markerGapPt),
    '--md-checkbox-size': pt(theme.list.checkboxSizePt),
    '--md-checkbox-border-width': pt(theme.list.checkboxBorderWidthPt),
    '--md-table-pad-x': pt(theme.table.cellPaddingXPt),
    '--md-table-pad-y': pt(theme.table.cellPaddingYPt),
    '--md-table-border': pt(theme.table.borderWidthPt),
    '--md-hr-thickness': pt(theme.thematicBreak.thicknessPt),
    '--md-hr-space': pt(theme.thematicBreak.spaceAroundPt),
    '--md-paragraph-after': pt(theme.spacing.paragraphAfterPt),
    '--md-footnote-before': pt(theme.footnotes.spaceBeforePt),
    '--md-footnote-separator-width': percent(
      theme.footnotes.separatorWidthRatio,
    ),
    '--md-footnote-separator': pt(theme.footnotes.separatorThicknessPt),
    ...headingVariables(),
  };
};

export const applyPreviewTheme = (
  element: HTMLElement,
  options: PreviewThemeOptions,
): void => {
  for (const [name, value] of Object.entries(previewThemeVariables(options))) {
    element.style.setProperty(name, value);
  }
};

export const gapStyle = (gapPt: number): string => pt(gapPt);
