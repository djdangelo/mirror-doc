import type { FidelityWarning } from '../../domain/fidelity/fidelity-warnings';
import type { ConversionError } from '../../domain/models/result';
import type {
  Dictionary,
  Language,
  MessageKey,
  MessageParams,
} from './dictionary';
import { en } from './en';
import { es } from './es';

const DICTIONARIES: Readonly<Record<Language, Dictionary>> = { es, en };

const PLACEHOLDER = /\{(\w+)\}/g;

export class Translator {
  constructor(readonly language: Language) {}

  t(key: MessageKey, params: MessageParams = {}): string {
    return DICTIONARIES[this.language][key].replace(
      PLACEHOLDER,
      (match, name: string) => params[name] ?? match,
    );
  }

  warning(warning: FidelityWarning): string {
    return this.t(`warning.${warning.code}`, {
      node: this.t(`node.${warning.nodeType}`),
    });
  }

  error(error: ConversionError): string {
    return this.t(`error.${error.code}`, {
      reference: error.reference ?? '',
    });
  }
}
