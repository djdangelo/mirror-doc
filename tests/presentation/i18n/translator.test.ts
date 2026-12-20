import { describe, expect, it } from 'vitest';
import { fidelityWarning } from '../../../src/domain/fidelity/fidelity-warnings';
import { en } from '../../../src/presentation/i18n/en';
import { es } from '../../../src/presentation/i18n/es';
import { Translator } from '../../../src/presentation/i18n/translator';

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '').sort();

describe('dictionaries', () => {
  it('use the same placeholders in both languages and have no empty texts', () => {
    const english = new Map(Object.entries(en));
    expect([...english.keys()].sort()).toEqual(Object.keys(es).sort());
    for (const [key, spanish] of Object.entries(es)) {
      const translated = english.get(key) ?? '';
      expect(spanish, key).not.toBe('');
      expect(translated, key).not.toBe('');
      expect(placeholders(translated), key).toEqual(placeholders(spanish));
    }
  });
});

describe('Translator', () => {
  it('fills placeholders', () => {
    expect(new Translator('es').t('source.images', { count: '3' })).toBe(
      'Imágenes cargadas: 3',
    );
  });

  it('translates warnings with the name of the node', () => {
    const warning = fidelityWarning(
      'GLYPH_UNSUPPORTED',
      'warning',
      'codeBlock',
    );

    expect(new Translator('en').warning(warning)).toBe(
      'The chosen font lacks some characters (code block); they may show as empty boxes.',
    );
  });

  it('translates errors with their reference', () => {
    expect(
      new Translator('es').error({
        code: 'FONT_LOAD_FAILED',
        reference: 'lato',
      }),
    ).toBe('No se pudo cargar la fuente lato.');
  });
});
