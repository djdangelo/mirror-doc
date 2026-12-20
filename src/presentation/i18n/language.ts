import type { PreferenceStore } from '@domain/contracts/preference-store';
import { type Language } from '@presentation/i18n/dictionary';
import { LANGUAGES, SPANISH_PREFIX } from '@presentation/constants/i18n';
import { LANGUAGE_PREFERENCE_KEY } from '@presentation/constants/preferences';

const isLanguage = (candidate: string): candidate is Language =>
  LANGUAGES.some((language) => language === candidate);

export const detectLanguage = (navigatorLanguage: string): Language =>
  navigatorLanguage.toLowerCase().startsWith(SPANISH_PREFIX) ? 'es' : 'en';

export const initialLanguage = (
  preferences: PreferenceStore,
  navigatorLanguage: string,
): Language => {
  const stored = preferences.read(LANGUAGE_PREFERENCE_KEY);
  return stored !== undefined && isLanguage(stored)
    ? stored
    : detectLanguage(navigatorLanguage);
};

export const saveLanguage = (
  preferences: PreferenceStore,
  language: Language,
): void => {
  preferences.write(LANGUAGE_PREFERENCE_KEY, language);
};
