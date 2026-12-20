import type {
  ImageFailureCode,
  ImageResolution,
  ImageResolver,
  SessionFile,
} from '@domain/contracts/image-resolver';
import { type HttpFetch, fetchBytes } from '@infrastructure/http/fetch-bytes';
import type { ImageNormalizer } from '@infrastructure/images/image-normalizer';
import {
  classifyImageSource,
  parseDataUrl,
} from '@infrastructure/images/image-source';
import { findSessionFile } from '@infrastructure/images/session-file-lookup';
import { REMOTE_IMAGE_TIMEOUT_MS } from '@infrastructure/constants/images';

const failed = (code: ImageFailureCode): ImageResolution => ({
  status: 'failed',
  code,
});

export class BrowserImageResolver implements ImageResolver {
  constructor(
    private readonly fetcher: HttpFetch,
    private readonly normalizer: ImageNormalizer,
  ) {}

  async resolve(
    source: string,
    sessionFiles: readonly SessionFile[],
  ): Promise<ImageResolution> {
    const location = classifyImageSource(source);
    switch (location.type) {
      case 'dataUrl':
        return this.resolveDataUrl(location.url);
      case 'local':
        return this.resolveLocal(location.path, sessionFiles);
      case 'remote':
        return this.resolveRemote(location.url);
    }
  }

  private async resolveDataUrl(url: string): Promise<ImageResolution> {
    const encoded = parseDataUrl(url);
    return encoded === undefined
      ? failed('IMAGE_FORMAT_UNSUPPORTED')
      : this.normalizer.normalize(encoded.data, encoded.mimeType);
  }

  private async resolveLocal(
    path: string,
    sessionFiles: readonly SessionFile[],
  ): Promise<ImageResolution> {
    const file = findSessionFile(path, sessionFiles);
    return file === undefined
      ? failed('LOCAL_IMAGE_PATH_UNRESOLVED')
      : this.normalizer.normalize(file.data, file.mimeType);
  }

  private async resolveRemote(url: string): Promise<ImageResolution> {
    const fetched = await fetchBytes(
      this.fetcher,
      url,
      REMOTE_IMAGE_TIMEOUT_MS,
    );
    return fetched === undefined
      ? failed('REMOTE_IMAGE_FETCH_FAILED')
      : this.normalizer.normalize(fetched.data, fetched.mimeType);
  }
}
