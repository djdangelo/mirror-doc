import {
  DATA_URL_PREFIX,
  REMOTE_URL_PREFIX,
  PROTOCOL_RELATIVE_PREFIX,
  FILE_URL_PREFIX,
  QUERY_OR_FRAGMENT,
  WHITESPACE_RUN,
  BASE64_PARAMETER,
  DEFAULT_DATA_URL_MIME_TYPE,
  DATA_URL_SCHEME,
} from '@infrastructure/constants/images';

export type ImageLocation =
  | { readonly type: 'dataUrl'; readonly url: string }
  | { readonly type: 'remote'; readonly url: string }
  | { readonly type: 'local'; readonly path: string };

export interface EncodedImage {
  readonly mimeType: string;
  readonly data: Uint8Array;
}

const decodePercentEncoding = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const classifyImageSource = (source: string): ImageLocation => {
  const trimmed = source.trim();
  if (DATA_URL_PREFIX.test(trimmed)) {
    return { type: 'dataUrl', url: trimmed };
  }
  if (REMOTE_URL_PREFIX.test(trimmed)) {
    return { type: 'remote', url: trimmed };
  }
  if (trimmed.startsWith(PROTOCOL_RELATIVE_PREFIX)) {
    return { type: 'remote', url: `https:${trimmed}` };
  }
  return {
    type: 'local',
    path: decodePercentEncoding(
      trimmed.replace(FILE_URL_PREFIX, '').replace(QUERY_OR_FRAGMENT, ''),
    ),
  };
};

const decodeBase64 = (payload: string): Uint8Array =>
  Uint8Array.from(atob(payload.replace(WHITESPACE_RUN, '')), (character) =>
    character.charCodeAt(0),
  );

const decodePayload = (payload: string, isBase64: boolean): Uint8Array =>
  isBase64
    ? decodeBase64(decodeURIComponent(payload))
    : new TextEncoder().encode(decodeURIComponent(payload));

export const parseDataUrl = (url: string): EncodedImage | undefined => {
  const separator = url.indexOf(',');
  if (!DATA_URL_PREFIX.test(url) || separator < 0) {
    return undefined;
  }
  const parameters = url
    .slice(DATA_URL_SCHEME.length, separator)
    .split(';')
    .map((parameter) => parameter.trim().toLowerCase());
  const isBase64 = parameters.at(-1) === BASE64_PARAMETER;
  const declaredType = parameters[0] ?? '';
  const mimeType =
    declaredType === '' || declaredType === BASE64_PARAMETER
      ? DEFAULT_DATA_URL_MIME_TYPE
      : declaredType;
  try {
    return {
      mimeType,
      data: decodePayload(url.slice(separator + 1), isBase64),
    };
  } catch {
    return undefined;
  }
};
