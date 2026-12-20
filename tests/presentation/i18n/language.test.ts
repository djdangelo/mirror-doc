import { describe, expect, it } from 'vitest';
import {
  detectLanguage,
  initialLanguage,
  saveLanguage,
} from '@presentation/i18n/language';
import { LANGUAGE_PREFERENCE_KEY } from '@presentation/constants/preferences';
import { MemoryPreferences } from '@tests/presentation/memory-preferences';

describe('language', () => {
  it('uses Spanish for any es-* browser language and English otherwise', () => {
    expect(detectLanguage('es')).toBe('es');
    expect(detectLanguage('es-MX')).toBe('es');
    expect(detectLanguage('ES-es')).toBe('es');
    expect(detectLanguage('en-US')).toBe('en');
    expect(detectLanguage('pt-BR')).toBe('en');
  });

  it('prefers the saved choice and ignores invalid saved values', () => {
    const preferences = new MemoryPreferences();
    saveLanguage(preferences, 'en');
    expect(initialLanguage(preferences, 'es-ES')).toBe('en');

    preferences.write(LANGUAGE_PREFERENCE_KEY, 'fr');
    expect(initialLanguage(preferences, 'es-ES')).toBe('es');
  });
});
