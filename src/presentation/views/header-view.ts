import { type Language } from '@presentation/i18n/dictionary';
import { LANGUAGES } from '@presentation/constants/i18n';
import type { Localizer } from '@presentation/i18n/localizer';
import { createElement, fillSelect } from '@presentation/dom/create-element';
import { UI } from '@presentation/constants/ui-classes';
import { APP_NAME } from '@presentation/constants/app';

export const headerView = (
  document: Document,
  localizer: Localizer,
  onLanguage: (language: Language) => void,
): HTMLElement => {
  const header = createElement(document, 'header', {
    className: UI.header,
  });
  const titles = createElement(document, 'div');
  const title = createElement(document, 'h1', {
    className: UI.appTitle,
    text: APP_NAME,
  });
  const tagline = createElement(document, 'p', { className: UI.hint });
  titles.append(title, tagline);

  const label = createElement(document, 'label', { className: UI.label });
  const caption = createElement(document, 'span');
  const select = createElement(document, 'select', { className: UI.select });
  label.append(caption, select);
  select.addEventListener('change', () => {
    const chosen = LANGUAGES.find((language) => language === select.value);
    if (chosen !== undefined) {
      onLanguage(chosen);
    }
  });

  localizer.bind((t) => {
    document.documentElement.lang = t.language;
    tagline.textContent = `${t.t('app.tagline')} ${t.t('app.privacy')}`;
    caption.textContent = t.t('options.language');
    fillSelect(
      select,
      LANGUAGES.map((language) => ({
        value: language,
        label: t.t(`language.${language}`),
      })),
      t.language,
    );
  });

  header.append(titles, label);
  return header;
};
