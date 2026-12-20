import { BorderStyle, LineRuleType, Paragraph, TextRun } from 'docx';
import type { FootnoteDefinition } from '@domain/models/document-ast';
import { theme } from '@shared/constants/theme';
import type { BlockElement } from '@infrastructure/exporters/docx/docx-box';
import type { DocxBlockRenderer } from '@infrastructure/exporters/docx/docx-block-renderer';
import {
  borderEighths,
  docxColor,
  halfPoints,
  twips,
} from '@infrastructure/exporters/docx/docx-units';

const separator = (contentWidthPt: number): Paragraph => {
  const tokens = theme.footnotes;
  return new Paragraph({
    indent: {
      right: twips(contentWidthPt * (1 - tokens.separatorWidthRatio)),
    },
    border: {
      bottom: {
        style: BorderStyle.SINGLE,
        size: borderEighths(tokens.separatorThicknessPt),
        color: docxColor(theme.colors.border),
        space: 0,
      },
    },
    spacing: {
      before: twips(tokens.spaceBeforePt),
      after: twips(theme.spacing.paragraphAfterPt),
      line: twips(tokens.separatorThicknessPt),
      lineRule: LineRuleType.EXACT,
    },
  });
};

const numberPrefix = (index: number, sizePt: number): readonly TextRun[] => [
  new TextRun({
    text: String(index),
    superScript: true,
    size: halfPoints(sizePt),
  }),
  new TextRun({ text: ' ', size: halfPoints(sizePt) }),
];

export const footnoteSection = (
  footnotes: readonly FootnoteDefinition[],
  blocks: DocxBlockRenderer,
  contentWidthPt: number,
): readonly BlockElement[] => {
  if (footnotes.length === 0) {
    return [];
  }
  const sizePt = theme.typography.footnoteSizePt;
  const layout = {
    depth: 0,
    listDepth: 0,
    inListItem: false,
    indentPt: 0,
    boxWidthPt: contentWidthPt,
    sizePt,
  };
  return [
    separator(contentWidthPt),
    ...footnotes.flatMap((footnote) =>
      blocks.renderBlocks(
        footnote.children,
        layout,
        theme.spacing.paragraphAfterPt,
        { prefix: numberPrefix(footnote.index, sizePt) },
      ),
    ),
  ];
};
