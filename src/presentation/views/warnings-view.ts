import type { FidelityWarning } from '../../domain/fidelity/fidelity-warnings';
import type { Localizer } from '../i18n/localizer';
import { createElement } from '../dom/create-element';
import { UI } from './ui-classes';

export interface WarningsView {
  readonly element: HTMLElement;
  show(warnings: readonly FidelityWarning[]): void;
}

const SEVERITY_CLASSES = {
  info: 'bg-sky-100 text-sky-800',
  warning: 'bg-amber-100 text-amber-900',
} as const;

export const warningsView = (
  document: Document,
  localizer: Localizer,
): WarningsView => {
  let warnings: readonly FidelityWarning[] = [];
  const element = createElement(document, 'section', {
    className: 'flex flex-col gap-2',
    attributes: { 'aria-live': 'polite' },
  });
  const title = createElement(document, 'h2', { className: UI.panelTitle });
  const list = createElement(document, 'ul', {
    className: 'flex max-h-48 flex-col gap-1 overflow-auto',
  });

  const item = (warning: FidelityWarning): HTMLLIElement => {
    const t = localizer.translator;
    const row = createElement(document, 'li', {
      className: 'flex items-start gap-2 text-sm text-slate-700',
    });
    const badge = createElement(document, 'span', {
      className: `shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${SEVERITY_CLASSES[warning.severity]}`,
      text: t.t(`severity.${warning.severity}`),
    });
    const message = createElement(document, 'span', {
      text: t.warning(warning),
    });
    row.append(badge, message);
    if (warning.reference !== undefined) {
      const reference = createElement(document, 'code', {
        className: 'break-all rounded bg-slate-100 px-1 text-xs text-slate-600',
        text: warning.reference,
        attributes: { title: t.t('warnings.reference') },
      });
      row.append(reference);
    }
    return row;
  };

  const render = (): void => {
    const t = localizer.translator;
    title.textContent = t.t('warnings.title');
    list.replaceChildren(
      ...(warnings.length === 0
        ? [
            createElement(document, 'li', {
              className: UI.hint,
              text: t.t('warnings.none'),
            }),
          ]
        : warnings.map(item)),
    );
  };

  localizer.bind(render);
  element.append(title, list);
  return {
    element,
    show(next) {
      warnings = next;
      render();
    },
  };
};
