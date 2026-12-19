export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export type ConversionErrorCode =
  'FILE_READ_FAILED' | 'FONT_LOAD_FAILED' | 'EXPORT_FAILED';

export interface ConversionError {
  readonly code: ConversionErrorCode;
  readonly reference?: string;
}

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export const conversionError = (
  code: ConversionErrorCode,
  reference?: string,
): ConversionError =>
  reference === undefined ? { code } : { code, reference };
