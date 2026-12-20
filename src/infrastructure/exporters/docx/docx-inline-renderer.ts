import {
  ExternalHyperlink,
  type IRunOptions,
  ImageRun,
  type ParagraphChild,
  ShadingType,
  TextRun,
} from 'docx';
import type { FontSet } from '@domain/contracts/font-provider';
import type { ResolvedImage } from '@domain/contracts/image-resolver';
import type { InlineNode } from '@domain/models/document-ast';
import { isNavigableHref } from '@domain/models/link-target';
import { fitImage } from '@shared/theme/image-fit';
import { inlineCodeSizePt } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import {
  docxColor,
  halfPoints,
  pixels,
} from '@infrastructure/exporters/docx/docx-units';

export interface InlineFrame {
  readonly sizePt: number;
  readonly maxImageWidthPt: number;
  readonly bold?: boolean;
}

interface RunStyle {
  readonly sizePt: number;
  readonly bold: boolean;
  readonly italics: boolean;
  readonly strike: boolean;
  readonly link: boolean;
}

export interface InlineEnvironment {
  readonly fonts: FontSet;
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly maxImageHeightPt: number;
}

export class DocxInlineRenderer {
  constructor(private readonly environment: InlineEnvironment) {}

  render(
    nodes: readonly InlineNode[],
    frame: InlineFrame,
  ): readonly ParagraphChild[] {
    const style: RunStyle = {
      sizePt: frame.sizePt,
      bold: frame.bold ?? false,
      italics: false,
      strike: false,
      link: false,
    };
    return this.renderAll(nodes, style, frame.maxImageWidthPt);
  }

  private renderAll(
    nodes: readonly InlineNode[],
    style: RunStyle,
    maxImageWidthPt: number,
  ): readonly ParagraphChild[] {
    return nodes.flatMap((node) =>
      this.renderNode(node, style, maxImageWidthPt),
    );
  }

  private renderNode(
    node: InlineNode,
    style: RunStyle,
    maxImageWidthPt: number,
  ): readonly ParagraphChild[] {
    switch (node.type) {
      case 'text':
        return [new TextRun({ ...this.runOptions(style), text: node.value })];
      case 'bold':
        return this.renderAll(
          node.children,
          { ...style, bold: true },
          maxImageWidthPt,
        );
      case 'italic':
        return this.renderAll(
          node.children,
          { ...style, italics: true },
          maxImageWidthPt,
        );
      case 'strike':
        return this.renderAll(
          node.children,
          { ...style, strike: true },
          maxImageWidthPt,
        );
      case 'inlineCode':
        return [
          new TextRun({ ...this.codeRunOptions(style), text: node.value }),
        ];
      case 'link':
        return this.renderLink(
          node.href,
          node.children,
          style,
          maxImageWidthPt,
        );
      case 'image':
        return this.renderImage(node.src, node.alt, style, maxImageWidthPt);
      case 'lineBreak':
        return [new TextRun({ ...this.runOptions(style), break: 1 })];
      case 'footnoteReference':
        return [
          new TextRun({
            ...this.runOptions(style),
            superScript: true,
            text: String(node.index),
          }),
        ];
    }
  }

  private renderLink(
    href: string,
    children: readonly InlineNode[],
    style: RunStyle,
    maxImageWidthPt: number,
  ): readonly ParagraphChild[] {
    const runs = this.renderAll(
      children,
      { ...style, link: true },
      maxImageWidthPt,
    );
    return isNavigableHref(href)
      ? [new ExternalHyperlink({ link: href.trim(), children: [...runs] })]
      : runs;
  }

  private renderImage(
    src: string,
    alt: string,
    style: RunStyle,
    maxImageWidthPt: number,
  ): readonly ParagraphChild[] {
    const image = this.environment.images.get(src);
    if (image === undefined) {
      return [
        new TextRun({
          ...this.runOptions({ ...style, italics: true }),
          text: alt,
        }),
      ];
    }
    const box = fitImage(
      image.widthPx,
      image.heightPx,
      maxImageWidthPt,
      this.environment.maxImageHeightPt,
    );
    return [
      new ImageRun({
        type: image.mimeType === 'image/png' ? 'png' : 'jpg',
        data: image.data,
        transformation: {
          width: Math.max(1, pixels(box.widthPt)),
          height: Math.max(1, pixels(box.heightPt)),
        },
        ...(alt === '' ? {} : { altText: { name: alt, description: alt } }),
      }),
    ];
  }

  private runOptions(style: RunStyle): IRunOptions {
    return {
      size: halfPoints(style.sizePt),
      ...(style.bold ? { bold: true } : {}),
      ...(style.italics ? { italics: true } : {}),
      ...(style.strike ? { strike: true } : {}),
      ...(style.link ? { color: docxColor(theme.colors.link) } : {}),
    };
  }

  private codeRunOptions(style: RunStyle): IRunOptions {
    return {
      ...this.runOptions(style),
      size: halfPoints(inlineCodeSizePt(style.sizePt)),
      font: this.environment.fonts.mono.familyName,
      shading: {
        type: ShadingType.CLEAR,
        fill: docxColor(theme.colors.inlineCodeBackground),
      },
    };
  }
}
