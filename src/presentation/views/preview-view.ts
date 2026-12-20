import type { ResolvedImage } from '../../domain/contracts/image-resolver';
import type { DocumentModel } from '../../domain/models/document-ast';
import type { ExportOptions } from '../../domain/models/export-options';
import type { Localizer } from '../i18n/localizer';
import { createElement } from '../dom/create-element';
import type { PreviewFontLoader } from '../preview/preview-fonts';
import type { PreviewImageUrls } from '../preview/preview-image-urls';
import type { PreviewRenderer } from '../preview/preview-renderer';
import { applyPreviewTheme } from '../preview/preview-theme';
import { UI } from './ui-classes';

export interface PreviewDependencies {
  readonly renderer: PreviewRenderer;
  readonly fonts: PreviewFontLoader;
  readonly imageUrls: PreviewImageUrls;
}

export interface PreviewView {
  readonly element: HTMLElement;
  show(
    document: DocumentModel,
    images: ReadonlyMap<string, ResolvedImage>,
    options: ExportOptions,
  ): void;
}

export const previewView = (
  document: Document,
  localizer: Localizer,
  dependencies: PreviewDependencies,
): PreviewView => {
  const element = createElement(document, 'section', {
    className: 'flex min-h-0 flex-col gap-2',
  });
  const title = createElement(document, 'h2', { className: UI.panelTitle });
  const viewport = createElement(document, 'div', {
    className:
      'min-h-80 flex-1 overflow-auto rounded-md border border-slate-200 bg-slate-100 p-4',
  });
  const sheet = createElement(document, 'div', {
    className: 'mx-auto w-fit bg-white shadow-md',
  });
  const empty = createElement(document, 'p', {
    className: `${UI.hint} text-center`,
  });
  viewport.append(empty);
  localizer.bind((t) => {
    title.textContent = t.t('preview.label');
    empty.textContent = t.t('preview.empty');
  });
  element.append(title, viewport);

  return {
    element,
    show(model, images, options) {
      if (model.blocks.length === 0 && model.footnotes.length === 0) {
        dependencies.imageUrls.update(new Map());
        viewport.replaceChildren(empty);
        return;
      }
      dependencies.fonts.ensure(options.fontFamily);
      const page = dependencies.renderer.render(
        model,
        dependencies.imageUrls.update(images),
      );
      applyPreviewTheme(page, options);
      sheet.replaceChildren(page);
      viewport.replaceChildren(sheet);
    },
  };
};
