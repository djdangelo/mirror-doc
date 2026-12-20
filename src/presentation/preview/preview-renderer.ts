import type {
  BlockNode,
  DocumentModel,
  FootnoteDefinition,
  InlineNode,
  ListItemNode,
  TableCell,
  TableColumn,
} from '@domain/models/document-ast';
import { isNavigableHref } from '@domain/models/link-target';
import { gapBetweenBlocks } from '@shared/theme/block-spacing';
import { bulletShapeForDepth } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import { gapStyle } from '@presentation/preview/preview-theme';
import {
  HEADING_TAGS,
  ROOT_PREVIEW_CONTEXT,
  SVG_NAMESPACE,
  LINK_TARGET,
  LINK_REL,
  PREVIEW_CLASSES,
  HEADING_CLASSES,
} from '@presentation/constants/preview';

export interface PreviewContext {
  readonly depth: number;
  readonly listDepth: number;
  readonly inListItem: boolean;
}

type BlockOf<T extends BlockNode['type']> = Extract<BlockNode, { type: T }>;

export class PreviewRenderer {
  constructor(private readonly document: Document) {}

  render(
    model: DocumentModel,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const page = this.element('article', PREVIEW_CLASSES.page);
    page.append(
      ...this.blocks(model.blocks, ROOT_PREVIEW_CONTEXT, 0, imageUrls),
      ...this.footnotes(model.footnotes, imageUrls),
    );
    return page;
  }

  private element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
  ): HTMLElementTagNameMap[K] {
    const created = this.document.createElement(tag);
    if (className !== undefined) {
      created.className = className;
    }
    return created;
  }

  private blocks(
    blocks: readonly BlockNode[],
    context: PreviewContext,
    trailingGapPt: number,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement[] {
    const lastIndex = blocks.length - 1;
    return blocks.map((block, index) => {
      const rendered = this.block(block, context, imageUrls);
      if (block.type !== 'thematicBreak') {
        rendered.style.marginBottom = gapStyle(
          index === lastIndex
            ? trailingGapPt
            : gapBetweenBlocks(block, blocks[index + 1], context.inListItem),
        );
      }
      return rendered;
    });
  }

  private block(
    block: BlockNode,
    context: PreviewContext,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    switch (block.type) {
      case 'heading': {
        const heading = this.element(
          HEADING_TAGS[block.level],
          theme.headings[block.level].ruleBelow
            ? `${HEADING_CLASSES[block.level]} ${PREVIEW_CLASSES.headingRule}`
            : HEADING_CLASSES[block.level],
        );
        heading.append(...this.inlines(block.children, imageUrls));
        return heading;
      }
      case 'paragraph':
        return this.paragraph(block.children, imageUrls);
      case 'blockquote':
        return this.blockquote(block, context, imageUrls);
      case 'codeBlock': {
        const pre = this.element('pre', PREVIEW_CLASSES.codeBlock);
        const code = this.element('code');
        code.textContent = block.code;
        pre.append(code);
        return pre;
      }
      case 'list':
        return this.list(block, context, imageUrls);
      case 'table':
        return this.table(block, imageUrls);
      case 'thematicBreak':
        return this.element('hr', PREVIEW_CLASSES.thematicBreak);
    }
  }

  private paragraph(
    children: readonly InlineNode[],
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const paragraph = this.element('p', PREVIEW_CLASSES.paragraph);
    paragraph.append(...this.inlines(children, imageUrls));
    return paragraph;
  }

  private nestable(context: PreviewContext): boolean {
    return context.depth < theme.nesting.maxDepth;
  }

  private containerClass(base: string, context: PreviewContext): string {
    return this.nestable(context) ? base : `${base} ${PREVIEW_CLASSES.flat}`;
  }

  private blockquote(
    block: BlockOf<'blockquote'>,
    context: PreviewContext,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const quote = this.element(
      'blockquote',
      this.containerClass(PREVIEW_CLASSES.quote, context),
    );
    quote.append(
      ...this.blocks(
        block.children,
        { ...context, depth: context.depth + 1, inListItem: false },
        0,
        imageUrls,
      ),
    );
    return quote;
  }

  private list(
    block: BlockOf<'list'>,
    context: PreviewContext,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const list = this.element(
      block.ordered ? 'ol' : 'ul',
      this.containerClass(PREVIEW_CLASSES.list, context),
    );
    if (
      block.ordered &&
      block.startIndex !== undefined &&
      list instanceof HTMLOListElement
    ) {
      list.start = block.startIndex;
    }
    list.style.listStyleType = block.ordered
      ? 'decimal'
      : bulletShapeForDepth(context.listDepth);
    const itemContext: PreviewContext = {
      depth: context.depth + 1,
      listDepth: context.listDepth + 1,
      inListItem: true,
    };
    const lastIndex = block.items.length - 1;
    list.append(
      ...block.items.map((item, index) =>
        this.listItem(
          item,
          itemContext,
          index === lastIndex ? 0 : theme.list.itemGapPt,
          imageUrls,
        ),
      ),
    );
    return list;
  }

  private listItem(
    item: ListItemNode,
    context: PreviewContext,
    gapPt: number,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const listItem = this.element('li', PREVIEW_CLASSES.listItem);
    listItem.style.marginBottom = gapStyle(gapPt);
    if (item.checked !== undefined) {
      listItem.classList.add(PREVIEW_CLASSES.task);
      listItem.append(this.checkbox(item.checked));
    }
    listItem.append(...this.blocks(item.children, context, 0, imageUrls));
    return listItem;
  }

  private svg<K extends keyof SVGElementTagNameMap>(
    tag: K,
    attributes: Readonly<Record<string, string>>,
  ): SVGElementTagNameMap[K] {
    const created = this.document.createElementNS(SVG_NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) {
      created.setAttribute(name, value);
    }
    return created;
  }

  private checkbox(checked: boolean): SVGSVGElement {
    const { colors, list } = theme;
    const borderRatio = list.checkboxBorderWidthPt / list.checkboxSizePt;
    const inset = String(borderRatio / 2);
    const side = String(1 - borderRatio);
    const box = this.svg('svg', {
      class: PREVIEW_CLASSES.checkbox,
      viewBox: '0 0 1 1',
      role: 'img',
      'aria-checked': String(checked),
    });
    box.append(
      this.svg('rect', {
        x: inset,
        y: inset,
        width: side,
        height: side,
        fill: colors.checkboxFill,
        stroke: colors.checkboxBorder,
        'stroke-width': String(borderRatio),
      }),
    );
    if (checked) {
      box.append(
        this.svg('polyline', {
          points: list.checkmarkPoints
            .map(([x, y]) => `${String(x)},${String(y)}`)
            .join(' '),
          fill: 'none',
          stroke: colors.checkboxMark,
          'stroke-width': String(list.checkmarkWidthRatio),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      );
    }
    return box;
  }

  private table(
    block: BlockOf<'table'>,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const count = Math.max(
      block.columns.length,
      block.header.length,
      ...block.rows.map((row) => row.length),
      1,
    );
    const table = this.element('table', PREVIEW_CLASSES.table);
    const head = this.element('thead');
    head.append(this.row(block.header, block.columns, count, 'th', imageUrls));
    const body = this.element('tbody');
    body.append(
      ...block.rows.map((row) =>
        this.row(row, block.columns, count, 'td', imageUrls),
      ),
    );
    table.append(head, body);
    return table;
  }

  private row(
    cells: readonly TableCell[],
    columns: readonly TableColumn[],
    count: number,
    tag: 'th' | 'td',
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLTableRowElement {
    const row = this.element('tr');
    for (let index = 0; index < count; index += 1) {
      const cell = this.element(tag);
      const align = columns[index]?.align;
      if (align !== undefined) {
        cell.style.textAlign = align;
      }
      cell.append(...this.inlines(cells[index]?.children ?? [], imageUrls));
      row.append(cell);
    }
    return row;
  }

  private footnotes(
    footnotes: readonly FootnoteDefinition[],
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement[] {
    if (footnotes.length === 0) {
      return [];
    }
    const section = this.element('section', PREVIEW_CLASSES.footnotes);
    section.append(
      this.element('div', PREVIEW_CLASSES.footnoteSeparator),
      ...footnotes.flatMap((footnote) =>
        this.blocks(
          withNumber(footnote),
          ROOT_PREVIEW_CONTEXT,
          theme.spacing.paragraphAfterPt,
          imageUrls,
        ),
      ),
    );
    return [section];
  }

  private inlines(
    nodes: readonly InlineNode[],
    imageUrls: ReadonlyMap<string, string>,
  ): Node[] {
    return nodes.map((node) => this.inline(node, imageUrls));
  }

  private wrap(
    tag: 'strong' | 'em' | 'del',
    children: readonly InlineNode[],
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const wrapper = this.element(tag);
    wrapper.append(...this.inlines(children, imageUrls));
    return wrapper;
  }

  private inline(
    node: InlineNode,
    imageUrls: ReadonlyMap<string, string>,
  ): Node {
    switch (node.type) {
      case 'text':
        return this.document.createTextNode(node.value);
      case 'bold':
        return this.wrap('strong', node.children, imageUrls);
      case 'italic':
        return this.wrap('em', node.children, imageUrls);
      case 'strike':
        return this.wrap('del', node.children, imageUrls);
      case 'inlineCode': {
        const code = this.element('code', PREVIEW_CLASSES.inlineCode);
        code.textContent = node.value;
        return code;
      }
      case 'link':
        return this.link(node.href, node.children, imageUrls);
      case 'image':
        return this.image(node.src, node.alt, imageUrls);
      case 'lineBreak':
        return this.element('br');
      case 'footnoteReference': {
        const reference = this.element('sup', PREVIEW_CLASSES.superscript);
        reference.textContent = String(node.index);
        return reference;
      }
    }
  }

  private link(
    href: string,
    children: readonly InlineNode[],
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    if (!isNavigableHref(href)) {
      const span = this.element('span', PREVIEW_CLASSES.link);
      span.append(...this.inlines(children, imageUrls));
      return span;
    }
    const anchor = this.element('a', PREVIEW_CLASSES.link);
    anchor.href = href.trim();
    anchor.target = LINK_TARGET;
    anchor.rel = LINK_REL;
    anchor.append(...this.inlines(children, imageUrls));
    return anchor;
  }

  private image(
    src: string,
    alt: string,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const url = imageUrls.get(src);
    if (url === undefined) {
      const fallback = this.element('em');
      fallback.textContent = alt;
      return fallback;
    }
    const image = this.element('img', PREVIEW_CLASSES.image);
    image.src = url;
    image.alt = alt;
    return image;
  }
}

const withNumber = (footnote: FootnoteDefinition): readonly BlockNode[] => {
  const lead: readonly InlineNode[] = [
    { type: 'footnoteReference', index: footnote.index },
    { type: 'text', value: ' ' },
  ];
  const [first, ...rest] = footnote.children;
  return first?.type === 'paragraph'
    ? [{ ...first, children: [...lead, ...first.children] }, ...rest]
    : [{ type: 'paragraph', children: lead }, ...footnote.children];
};
