import { LANGUAGES, type Language } from '../i18n/dictionary';
import type { Localizer } from '../i18n/localizer';
import { createElement, fillSelect } from '../dom/create-element';
import { UI } from './ui-classes';

const APP_NAME = 'mirror-doc';

export const headerView = (
  document: Document,
  localizer: Localizer,
  onLanguage: (language: Language) => void,
): HTMLElement => {
  const header = createElement(document, 'header', {
    className:
      'flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4',
  });
  const titles = createElement(document, 'div');
  const title = createElement(document, 'h1', {
    className: 'text-2xl font-bold text-slate-900',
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
