import type { FidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type { Localizer } from '@presentation/i18n/localizer';
import { createElement } from '@presentation/dom/create-element';
import { UI, SEVERITY_CLASSES } from '@presentation/constants/ui-classes';

export interface WarningsView {
  readonly element: HTMLElement;
  show(warnings: readonly FidelityWarning[]): void;
}

export const warningsView = (
  document: Document,
  localizer: Localizer,
): WarningsView => {
  let warnings: readonly FidelityWarning[] = [];
  const element = createElement(document, 'section', {
    className: UI.warningsPanel,
    attributes: { 'aria-live': 'polite' },
  });
  const title = createElement(document, 'h2', { className: UI.panelTitle });
  const list = createElement(document, 'ul', {
    className: UI.warningsList,
  });

  const item = (warning: FidelityWarning): HTMLLIElement => {
    const t = localizer.translator;
    const row = createElement(document, 'li', {
      className: UI.warningRow,
    });
    const badge = createElement(document, 'span', {
      className: `${UI.severityBadge} ${SEVERITY_CLASSES[warning.severity]}`,
      text: t.t(`severity.${warning.severity}`),
    });
    const message = createElement(document, 'span', {
      text: t.warning(warning),
    });
    row.append(badge, message);
    if (warning.reference !== undefined) {
      const reference = createElement(document, 'code', {
        className: UI.warningReference,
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
