import type { ConversionError } from '../../domain/models/result';
import type { Localizer } from '../i18n/localizer';
import { createElement } from '../dom/create-element';
import { UI } from './ui-classes';

type Status =
  | { readonly type: 'idle' }
  | { readonly type: 'done'; readonly fileName: string }
  | { readonly type: 'failed'; readonly errors: readonly ConversionError[] };

export interface StatusView {
  readonly element: HTMLElement;
  clear(): void;
  done(fileName: string): void;
  failed(errors: readonly ConversionError[]): void;
}

export const statusView = (
  document: Document,
  localizer: Localizer,
): StatusView => {
  let status: Status = { type: 'idle' };
  const element = createElement(document, 'div', {
    attributes: { role: 'status', 'aria-live': 'polite' },
  });

  const errorBox = (errors: readonly ConversionError[]): HTMLElement => {
    const t = localizer.translator;
    const box = createElement(document, 'div', {
      className:
        'flex items-start justify-between gap-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800',
      attributes: { role: 'alert' },
    });
    const text = createElement(document, 'div');
    text.append(
      createElement(document, 'p', {
        className: 'font-semibold',
        text: t.t('error.title'),
      }),
      ...errors.map((error) =>
        createElement(document, 'p', { text: t.error(error) }),
      ),
    );
    const dismiss = createElement(document, 'button', {
      className: UI.button,
      text: t.t('error.dismiss'),
      attributes: { type: 'button' },
    });
    dismiss.addEventListener('click', () => {
      update({ type: 'idle' });
    });
    box.append(text, dismiss);
    return box;
  };

  const render = (): void => {
    switch (status.type) {
      case 'idle':
        element.replaceChildren();
        return;
      case 'done':
        element.replaceChildren(
          createElement(document, 'p', {
            className:
              'rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800',
            text: localizer.translator.t('export.done', {
              name: status.fileName,
            }),
          }),
        );
        return;
      case 'failed':
        element.replaceChildren(errorBox(status.errors));
    }
  };

  const update = (next: Status): void => {
    status = next;
    render();
  };

  localizer.bind(render);
  return {
    element,
    clear() {
      update({ type: 'idle' });
    },
    done(fileName) {
      update({ type: 'done', fileName });
    },
    failed(errors) {
      if (errors.length > 0) {
        update({ type: 'failed', errors });
      }
    },
  };
};
