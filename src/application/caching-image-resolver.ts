import type {
  ImageResolution,
  ImageResolver,
  SessionFile,
} from '../domain/contracts/image-resolver';

export class CachingImageResolver implements ImageResolver {
  private cache = new Map<string, Promise<ImageResolution>>();
  private cachedFiles: readonly SessionFile[] | undefined;

  constructor(private readonly resolver: ImageResolver) {}

  resolve(
    source: string,
    sessionFiles: readonly SessionFile[],
  ): Promise<ImageResolution> {
    if (sessionFiles !== this.cachedFiles) {
      this.cache = new Map();
      this.cachedFiles = sessionFiles;
    }
    const cached = this.cache.get(source);
    if (cached !== undefined) {
      return cached;
    }
    const resolving = this.resolver.resolve(source, sessionFiles);
    this.cache.set(source, resolving);
    return resolving;
  }
}
