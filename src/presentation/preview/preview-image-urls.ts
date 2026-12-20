import type { ResolvedImage } from '../../domain/contracts/image-resolver';

export interface ObjectUrlFactory {
  create(blob: Blob): string;
  revoke(url: string): void;
}

export class PreviewImageUrls {
  private urls = new Map<ResolvedImage, string>();

  constructor(private readonly factory: ObjectUrlFactory) {}

  update(
    images: ReadonlyMap<string, ResolvedImage>,
  ): ReadonlyMap<string, string> {
    const previous = this.urls;
    const next = new Map<ResolvedImage, string>();
    const bySource = new Map<string, string>();
    for (const [source, image] of images) {
      const url =
        next.get(image) ??
        previous.get(image) ??
        this.factory.create(
          new Blob([new Uint8Array(image.data)], { type: image.mimeType }),
        );
      next.set(image, url);
      bySource.set(source, url);
    }
    for (const [image, url] of previous) {
      if (!next.has(image)) {
        this.factory.revoke(url);
      }
    }
    this.urls = next;
    return bySource;
  }
}
