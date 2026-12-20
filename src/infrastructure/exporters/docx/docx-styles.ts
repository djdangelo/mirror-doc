import {
  BorderStyle,
  type IBaseParagraphStyleOptions,
  type IStylesOptions,
  LineRuleType,
} from 'docx';
import type { FontSet } from '../../../domain/contracts/font-provider';
import type { HeadingLevel } from '../../../domain/models/document-ast';
import { theme } from '../../../shared/theme/tokens';
import {
  autoLineSpacing,
  borderEighths,
  docxColor,
  halfPoints,
  twips,
} from './docx-units';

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
    heading1: headingStyle(1),
    heading2: headingStyle(2),
    heading3: headingStyle(3),
    heading4: headingStyle(4),
    heading5: headingStyle(5),
    heading6: headingStyle(6),
  },
});
