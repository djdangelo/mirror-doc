export interface SessionFile {
  readonly path: string;
  readonly mimeType: string;
  readonly data: Uint8Array;
}

export type ResolvedImageMimeType = 'image/png' | 'image/jpeg';

export interface ResolvedImage {
  readonly mimeType: ResolvedImageMimeType;
  readonly data: Uint8Array;
  readonly widthPx: number;
  readonly heightPx: number;
}

export type ImageFailureCode =
  | 'LOCAL_IMAGE_PATH_UNRESOLVED'
  | 'REMOTE_IMAGE_FETCH_FAILED'
  | 'IMAGE_FORMAT_UNSUPPORTED';

export type ImageResolution =
  | { readonly status: 'resolved'; readonly image: ResolvedImage }
  | { readonly status: 'failed'; readonly code: ImageFailureCode };

export interface ImageResolver {
  resolve(
    source: string,
    sessionFiles: readonly SessionFile[],
  ): Promise<ImageResolution>;
}
