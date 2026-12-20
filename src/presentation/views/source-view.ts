import type { Localizer } from '@presentation/i18n/localizer';
import type { PickedFile } from '@presentation/session/picked-files';
import { pickedFromList } from '@presentation/session/browser-picked-files';
import { createElement } from '@presentation/dom/create-element';
import { UI } from '@presentation/constants/ui-classes';
import { MARKDOWN_ACCEPT, IMAGE_ACCEPT } from '@presentation/constants/session';

export interface SourceViewEvents {
  readonly onFiles: (files: readonly PickedFile[]) => void;
  readonly onClearImages: () => void;
}

export interface SourceView {
  readonly element: HTMLElement;
  setSource(fileName: string | undefined): void;
  setImageCount(count: number): void;
}

const filePicker = (
  document: Document,
  accept: string,
  onFiles: (files: readonly PickedFile[]) => void,
  directory = false,
): { readonly button: HTMLButtonElement; readonly input: HTMLInputElement } => {
  const input = createElement(document, 'input', {
    className: UI.hiddenInput,
    attributes: { type: 'file' },
  });
  input.accept = accept;
  input.multiple = true;
  if (directory) {
    input.webkitdirectory = true;
  }
  input.addEventListener('change', () => {
    onFiles(pickedFromList(input.files));
    input.value = '';
  });
  const button = createElement(document, 'button', {
    className: UI.button,
    attributes: { type: 'button' },
  });
  button.addEventListener('click', () => {
    input.click();
  });
  return { button, input };
};

export const sourceView = (
  document: Document,
  localizer: Localizer,
  events: SourceViewEvents,
): SourceView => {
  let source: string | undefined;
  let imageCount = 0;

  const element = createElement(document, 'div', {
    className: UI.sourceBar,
  });
  const open = filePicker(document, MARKDOWN_ACCEPT, events.onFiles);
  const images = filePicker(document, IMAGE_ACCEPT, events.onFiles);
  const folder = filePicker(document, '', events.onFiles, true);
  const clear = createElement(document, 'button', {
    className: UI.button,
    attributes: { type: 'button' },
  });
  clear.addEventListener('click', events.onClearImages);
  const status = createElement(document, 'span', {
    className: UI.sourceStatus,
  });

  const refresh = (): void => {
    const t = localizer.translator;
    const sourceText =
      source === undefined
        ? t.t('source.pasted')
        : t.t('source.fileName', { name: source });
    const imagesText =
      imageCount === 0
        ? t.t('source.noImages')
        : t.t('source.images', { count: String(imageCount) });
    status.textContent = `${sourceText} · ${imagesText}`;
    clear.disabled = imageCount === 0;
  };

  localizer.bind((t) => {
    open.button.textContent = t.t('source.open');
    images.button.textContent = t.t('source.addImages');
    folder.button.textContent = t.t('source.addFolder');
    clear.textContent = t.t('source.clearImages');
    refresh();
  });

  element.append(
    open.button,
    open.input,
    images.button,
    images.input,
    folder.button,
    folder.input,
    clear,
    status,
  );

  return {
    element,
    setSource(fileName) {
      source = fileName;
      refresh();
    },
    setImageCount(count) {
      imageCount = count;
      refresh();
    },
  };
};
