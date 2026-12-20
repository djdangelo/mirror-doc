import type { ResolvedImage } from '@domain/contracts/image-resolver';
import type { DocumentModel } from '@domain/models/document-ast';
import type { ExportOptions } from '@domain/models/export-options';
import type { Localizer } from '@presentation/i18n/localizer';
import { createElement } from '@presentation/dom/create-element';
import type { PreviewFontLoader } from '@presentation/preview/preview-fonts';
import type { PreviewImageUrls } from '@presentation/preview/preview-image-urls';
import type { PreviewRenderer } from '@presentation/preview/preview-renderer';
import { applyPreviewTheme } from '@presentation/preview/preview-theme';
import { UI } from '@presentation/constants/ui-classes';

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
    className: UI.panel,
  });
  const title = createElement(document, 'h2', { className: UI.panelTitle });
  const viewport = createElement(document, 'div', {
    className: UI.previewViewport,
  });
  const sheet = createElement(document, 'div', {
    className: UI.previewSheet,
  });
  const empty = createElement(document, 'p', {
    className: UI.previewEmpty,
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
