import type { Localizer } from '../i18n/localizer';
import { createElement } from '../dom/create-element';
import { UI } from './ui-classes';

const EDITOR_ID = 'markdown-editor';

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
    className: 'flex min-h-0 flex-col gap-2',
  });
  const textarea = createElement(document, 'textarea', {
    className:
      'min-h-80 flex-1 resize-none rounded-md border border-slate-300 bg-white p-3 font-mono text-sm text-slate-800 shadow-inner focus:border-blue-500 focus:outline-none',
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
