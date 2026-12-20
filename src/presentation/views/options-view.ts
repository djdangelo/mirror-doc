import {
  EXPORT_FORMATS,
  type ExportOptions,
  FONT_FAMILY_IDS,
  PAGE_SIZE_IDS,
  isExportFormat,
  isFontFamilyId,
  isPageSizeId,
} from '../../domain/models/export-options';
import { BODY_FONTS } from '../../shared/theme/font-catalog';
import type { Localizer } from '../i18n/localizer';
import type { MessageKey } from '../i18n/dictionary';
import { createElement, fillSelect } from '../dom/create-element';
import { UI } from './ui-classes';

export interface OptionsViewEvents {
  readonly onOptions: (options: ExportOptions) => void;
  readonly onDownload: () => void;
}

export interface OptionsView {
  readonly element: HTMLElement;
  setBusy(busy: boolean): void;
}

const labelled = (
  document: Document,
  localizer: Localizer,
  key: MessageKey,
  control: HTMLElement,
): HTMLLabelElement => {
  const label = createElement(document, 'label', { className: UI.label });
  const caption = createElement(document, 'span');
  localizer.bind((t) => {
    caption.textContent = t.t(key);
  });
  label.append(caption, control);
  return label;
};

export const optionsView = (
  document: Document,
  localizer: Localizer,
  initial: ExportOptions,
  events: OptionsViewEvents,
): OptionsView => {
  let options = initial;
  let busy = false;

  const format = createElement(document, 'select', { className: UI.select });
  const pageSize = createElement(document, 'select', { className: UI.select });
  const font = createElement(document, 'select', { className: UI.select });
  const download = createElement(document, 'button', {
    className: UI.primaryButton,
    attributes: { type: 'button' },
  });

  fillSelect(
    font,
    FONT_FAMILY_IDS.map((id) => ({
      value: id,
      label: BODY_FONTS[id].familyName,
    })),
    options.fontFamily,
  );

  const update = (changes: Partial<ExportOptions>): void => {
    options = { ...options, ...changes };
    events.onOptions(options);
  };
  format.addEventListener('change', () => {
    if (isExportFormat(format.value)) {
      update({ format: format.value });
    }
  });
  pageSize.addEventListener('change', () => {
    if (isPageSizeId(pageSize.value)) {
      update({ pageSize: pageSize.value });
    }
  });
  font.addEventListener('change', () => {
    if (isFontFamilyId(font.value)) {
      update({ fontFamily: font.value });
    }
  });
  download.addEventListener('click', events.onDownload);

  const refreshButton = (): void => {
    const t = localizer.translator;
    download.disabled = busy;
    download.textContent = busy
      ? t.t('export.working')
      : t.t('export.download');
  };

  localizer.bind((t) => {
    fillSelect(
      format,
      EXPORT_FORMATS.map((id) => ({ value: id, label: t.t(`format.${id}`) })),
      options.format,
    );
    fillSelect(
      pageSize,
      PAGE_SIZE_IDS.map((id) => ({ value: id, label: t.t(`pageSize.${id}`) })),
      options.pageSize,
    );
    refreshButton();
  });

  const element = createElement(document, 'div', {
    className: 'flex flex-wrap items-end gap-3',
  });
  element.append(
    labelled(document, localizer, 'options.format', format),
    labelled(document, localizer, 'options.pageSize', pageSize),
    labelled(document, localizer, 'options.font', font),
    download,
  );

  return {
    element,
    setBusy(value) {
      busy = value;
      refreshButton();
    },
  };
};
