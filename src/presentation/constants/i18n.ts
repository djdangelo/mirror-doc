import type { Dictionary, Language } from '@presentation/i18n/dictionary';
import { en } from '@presentation/i18n/en';
import { es } from '@presentation/i18n/es';

export const LANGUAGES = ['es', 'en'] as const;

export const SPANISH_PREFIX = 'es';

export const DICTIONARIES: Readonly<Record<Language, Dictionary>> = { es, en };

export const PLACEHOLDER = /\{(\w+)\}/g;
