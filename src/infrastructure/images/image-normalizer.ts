import type { ImageResolution } from '@domain/contracts/image-resolver';
import { decodableMimeType } from '@infrastructure/images/image-mime-type';
import type { ImageTranscoder } from '@infrastructure/images/image-transcoder';
import { readRasterInfo } from '@infrastructure/images/raster-info';
import { UNSUPPORTED_IMAGE } from '@infrastructure/constants/images';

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
      return UNSUPPORTED_IMAGE;
    }
    const png = await this.transcoder.toPng(data, mimeType);
    return (
      (png === undefined ? undefined : asResolution(png)) ?? UNSUPPORTED_IMAGE
    );
  }
}
