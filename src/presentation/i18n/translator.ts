import type { FidelityWarning } from '@domain/fidelity/fidelity-warnings';
import type { ConversionError } from '@domain/models/result';
import type {
  Language,
  MessageKey,
  MessageParams,
} from '@presentation/i18n/dictionary';
import { DICTIONARIES, PLACEHOLDER } from '@presentation/constants/i18n';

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
