import type { ImageTranscoder } from '@infrastructure/images/image-transcoder';
import {
  PNG_MIME_TYPE,
  CANVAS_CONTEXT,
} from '@infrastructure/constants/images';

const loadImage = (
  image: HTMLImageElement,
  url: string,
): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    image.onload = () => {
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error(url));
    };
    image.src = url;
  });

const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, PNG_MIME_TYPE);
  });

export class CanvasImageTranscoder implements ImageTranscoder {
  constructor(private readonly document: Document) {}

  async toPng(
    data: Uint8Array,
    mimeType: string,
  ): Promise<Uint8Array | undefined> {
    const url = URL.createObjectURL(
      new Blob([data.slice()], { type: mimeType }),
    );
    try {
      const image = await loadImage(this.document.createElement('img'), url);
      return await this.draw(image);
    } catch {
      return undefined;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async draw(image: HTMLImageElement): Promise<Uint8Array | undefined> {
    const canvas = this.document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext(CANVAS_CONTEXT);
    if (context === null || canvas.width === 0 || canvas.height === 0) {
      return undefined;
    }
    context.drawImage(image, 0, 0);
    const blob = await canvasToBlob(canvas);
    return blob === null ? undefined : new Uint8Array(await blob.arrayBuffer());
  }
}
