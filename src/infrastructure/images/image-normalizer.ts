import type { ImageResolution } from '../../domain/contracts/image-resolver';
import { decodableMimeType } from './image-mime-type';
import type { ImageTranscoder } from './image-transcoder';
import { readRasterInfo } from './raster-info';

const UNSUPPORTED: ImageResolution = {
  status: 'failed',
  code: 'IMAGE_FORMAT_UNSUPPORTED',
};

const asResolution = (data: Uint8Array): ImageResolution | undefined => {
  const info = readRasterInfo(data);
  return info === undefined
    ? undefined
    : { status: 'resolved', image: { ...info, data } };
};

export class ImageNormalizer {
  constructor(private readonly transcoder: ImageTranscoder) {}

  async normalize(
    data: Uint8Array,
    declaredMimeType: string,
  ): Promise<ImageResolution> {
    const direct = asResolution(data);
    if (direct !== undefined) {
      return direct;
    }
    const mimeType = decodableMimeType(data, declaredMimeType);
    if (mimeType === undefined) {
      return UNSUPPORTED;
    }
    const png = await this.transcoder.toPng(data, mimeType);
    return (png === undefined ? undefined : asResolution(png)) ?? UNSUPPORTED;
  }
}
