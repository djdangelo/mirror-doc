import {
  CONTENT_TYPE_HEADER,
  MEDIA_TYPE_PARAMETER_SEPARATOR,
} from '@infrastructure/constants/http';
export type HttpFetch = (url: string, init: RequestInit) => Promise<Response>;

export interface FetchedBytes {
  readonly data: Uint8Array;
  readonly mimeType: string;
}

const mediaType = (contentType: string | null): string =>
  contentType?.split(MEDIA_TYPE_PARAMETER_SEPARATOR)[0]?.trim().toLowerCase() ??
  '';

const requestInit = (timeoutMs: number | undefined): RequestInit =>
  timeoutMs === undefined ? {} : { signal: AbortSignal.timeout(timeoutMs) };

export const fetchBytes = async (
  fetcher: HttpFetch,
  url: string,
  timeoutMs?: number,
): Promise<FetchedBytes | undefined> => {
  try {
    const response = await fetcher(url, requestInit(timeoutMs));
    if (!response.ok) {
      return undefined;
    }
    return {
      data: new Uint8Array(await response.arrayBuffer()),
      mimeType: mediaType(response.headers.get(CONTENT_TYPE_HEADER)),
    };
  } catch {
    return undefined;
  }
};
