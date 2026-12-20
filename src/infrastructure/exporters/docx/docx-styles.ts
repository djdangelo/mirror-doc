import {
  BorderStyle,
  type IBaseParagraphStyleOptions,
  type IStylesOptions,
  LineRuleType,
} from 'docx';
import type { FontSet } from '@domain/contracts/font-provider';
import type { HeadingLevel } from '@domain/models/document-ast';
import { theme } from '@shared/constants/theme';
import {
  autoLineSpacing,
  borderEighths,
  docxColor,
  halfPoints,
  twips,
} from '@infrastructure/exporters/docx/docx-units';
import { HEADING_LEVELS } from '@domain/constants/document';
import { HEADING_STYLE_KEYS } from '@infrastructure/constants/docx';

const headingStyle = (level: HeadingLevel): IBaseParagraphStyleOptions => {
  const style = theme.headings[level];
  const rule = theme.headingRule;
  return {
    run: {
      size: halfPoints(style.sizePt),
      bold: true,
      color: docxColor(style.color),
    },
    paragraph: {
      keepNext: true,
      keepLines: true,
      outlineLevel: level - 1,
      spacing: {
        before: twips(style.spaceBeforePt),
        after: twips(style.spaceAfterPt),
      },
      ...(style.ruleBelow
        ? {
            border: {
              bottom: {
                style: BorderStyle.SINGLE,
                size: borderEighths(rule.thicknessPt),
                color: docxColor(theme.colors.border),
                space: rule.gapPt,
              },
            },
          }
        : {}),
    },
  };
};

export const documentStyles = (fonts: FontSet): IStylesOptions => ({
  default: {
    document: {
      run: {
        font: fonts.body.familyName,
        size: halfPoints(theme.typography.bodySizePt),
        color: docxColor(theme.colors.text),
      },
      paragraph: {
        spacing: {
          before: 0,
          after: 0,
          line: autoLineSpacing(theme.typography.lineHeight),
          lineRule: LineRuleType.AUTO,
        },
      },
    },
    ...Object.fromEntries(
      HEADING_LEVELS.map((level) => [
        HEADING_STYLE_KEYS[level],
        headingStyle(level),
      ]),
    ),
  },
});
