import type {
  ImageResolver,
  ResolvedImage,
  SessionFile,
} from '../domain/contracts/image-resolver';
import {
  type FidelityWarning,
  fidelityWarning,
} from '../domain/fidelity/fidelity-warnings';

export interface ResolvedImages {
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly warnings: readonly FidelityWarning[];
}

export const resolveImages = async (
  resolver: ImageResolver,
  sources: readonly string[],
  sessionFiles: readonly SessionFile[],
): Promise<ResolvedImages> => {
  const resolutions = await Promise.all(
    sources.map(
      async (source) =>
        [source, await resolver.resolve(source, sessionFiles)] as const,
    ),
  );
  const images = new Map<string, ResolvedImage>();
  const warnings: FidelityWarning[] = [];
  for (const [source, resolution] of resolutions) {
    if (resolution.status === 'resolved') {
      images.set(source, resolution.image);
    } else {
      warnings.push(
        fidelityWarning(resolution.code, 'warning', 'image', source),
      );
    }
  }
  return { images, warnings };
};
