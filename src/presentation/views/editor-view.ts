import type { Localizer } from '@presentation/i18n/localizer';
import { createElement } from '@presentation/dom/create-element';
import { UI } from '@presentation/constants/ui-classes';
import { EDITOR_ID } from '@presentation/constants/app';

export interface EditorView {
  readonly element: HTMLElement;
  readonly value: string;
  setValue(markdown: string): void;
}

export const editorView = (
  document: Document,
  localizer: Localizer,
  onInput: (markdown: string) => void,
): EditorView => {
  const element = createElement(document, 'section', {
    className: UI.panel,
  });
  const textarea = createElement(document, 'textarea', {
    className: UI.editor,
    attributes: { spellcheck: 'false', id: EDITOR_ID },
  });
  const label = createElement(document, 'label', {
    className: UI.panelTitle,
    attributes: { for: EDITOR_ID },
  });
  textarea.addEventListener('input', () => {
    onInput(textarea.value);
  });
  localizer.bind((t) => {
    label.textContent = t.t('editor.label');
    textarea.placeholder = t.t('editor.placeholder');
  });
  element.append(label, textarea);
  return {
    element,
    get value() {
      return textarea.value;
    },
    setValue(markdown) {
      textarea.value = markdown;
    },
  };
};
