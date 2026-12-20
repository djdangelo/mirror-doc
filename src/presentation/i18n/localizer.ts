import type { Language } from '@presentation/i18n/dictionary';
import { Translator } from '@presentation/i18n/translator';

export type LocalizedUpdate = (translator: Translator) => void;

export class Localizer {
  private current: Translator;
  private readonly updates: LocalizedUpdate[] = [];

  constructor(language: Language) {
    this.current = new Translator(language);
  }

  get translator(): Translator {
    return this.current;
  }

  bind(update: LocalizedUpdate): void {
    this.updates.push(update);
    update(this.current);
  }

  setLanguage(language: Language): void {
    this.current = new Translator(language);
    for (const update of this.updates) {
      update(this.current);
    }
  }
}
