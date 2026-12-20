import type {
  BlockNode,
  DocumentModel,
  FootnoteDefinition,
  HeadingLevel,
  InlineNode,
  ListItemNode,
  TableCell,
  TableColumn,
} from '../../domain/models/document-ast';
import { isNavigableHref } from '../../domain/models/link-target';
import { gapBetweenBlocks } from '../../shared/theme/block-spacing';
import { bulletShapeForDepth, theme } from '../../shared/theme/tokens';
import { gapStyle } from './preview-theme';

interface PreviewContext {
  readonly depth: number;
  readonly listDepth: number;
  readonly inListItem: boolean;
}

type BlockOf<T extends BlockNode['type']> = Extract<BlockNode, { type: T }>;

const HEADING_TAGS = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const satisfies Readonly<
  Record<HeadingLevel, keyof HTMLElementTagNameMap>
>;

const ROOT: PreviewContext = { depth: 0, listDepth: 0, inListItem: false };

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const LINK_TARGET = '_blank';
const LINK_REL = 'noopener noreferrer';

export class PreviewRenderer {
  constructor(private readonly document: Document) {}

  render(
    model: DocumentModel,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const page = this.element('article', 'md-page');
    page.append(
      ...this.blocks(model.blocks, ROOT, 0, imageUrls),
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
            ? `md-h${String(block.level)} md-rule`
            : `md-h${String(block.level)}`,
        );
        heading.append(...this.inlines(block.children, imageUrls));
        return heading;
      }
      case 'paragraph':
        return this.paragraph(block.children, imageUrls);
      case 'blockquote':
        return this.blockquote(block, context, imageUrls);
      case 'codeBlock': {
        const pre = this.element('pre', 'md-code-block');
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
        return this.element('hr', 'md-hr');
    }
  }

  private paragraph(
    children: readonly InlineNode[],
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const paragraph = this.element('p', 'md-p');
    paragraph.append(...this.inlines(children, imageUrls));
    return paragraph;
  }

  private nestable(context: PreviewContext): boolean {
    return context.depth < theme.nesting.maxDepth;
  }

  private blockquote(
    block: BlockOf<'blockquote'>,
    context: PreviewContext,
    imageUrls: ReadonlyMap<string, string>,
  ): HTMLElement {
    const quote = this.element(
      'blockquote',
      this.nestable(context) ? 'md-quote' : 'md-quote md-flat',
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
      this.nestable(context) ? 'md-list' : 'md-list md-flat',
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
    const listItem = this.element('li', 'md-li');
    listItem.style.marginBottom = gapStyle(gapPt);
    if (item.checked !== undefined) {
      listItem.classList.add('md-task');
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
      class: 'md-checkbox',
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
    const table = this.element('table', 'md-table');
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
    const section = this.element('section', 'md-footnotes');
    section.append(
      this.element('div', 'md-footnote-separator'),
      ...footnotes.flatMap((footnote) =>
        this.blocks(
          withNumber(footnote),
          ROOT,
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
        const code = this.element('code', 'md-inline-code');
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
        const reference = this.element('sup', 'md-sup');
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
      const span = this.element('span', 'md-link');
      span.append(...this.inlines(children, imageUrls));
      return span;
    }
    const anchor = this.element('a', 'md-link');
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
    const image = this.element('img', 'md-img');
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
