import type { SessionFile } from '@domain/contracts/image-resolver';
import {
  PATH_SEPARATORS,
  CURRENT_DIRECTORY,
  PARENT_DIRECTORY,
} from '@infrastructure/constants/images';

export const pathSegments = (path: string): readonly string[] => {
  const segments: string[] = [];
  for (const segment of path.split(PATH_SEPARATORS)) {
    if (segment === PARENT_DIRECTORY) {
      segments.pop();
    } else if (segment !== '' && segment !== CURRENT_DIRECTORY) {
      segments.push(segment);
    }
  }
  return segments;
};

const endsWith = (
  segments: readonly string[],
  suffix: readonly string[],
): boolean =>
  suffix.length > 0 &&
  suffix.length <= segments.length &&
  suffix.every(
    (segment, index) =>
      segments[segments.length - suffix.length + index] === segment,
  );

const single = <T>(candidates: readonly T[]): T | undefined =>
  candidates.length === 1 ? candidates[0] : undefined;

export const findSessionFile = (
  path: string,
  sessionFiles: readonly SessionFile[],
): SessionFile | undefined => {
  const wanted = pathSegments(path);
  const indexed = sessionFiles.map((file) => ({
    file,
    segments: pathSegments(file.path),
  }));
  const exact = indexed.find(
    ({ segments }) =>
      segments.length === wanted.length && endsWith(segments, wanted),
  );
  if (exact !== undefined) {
    return exact.file;
  }
  const bySuffix = single(
    indexed.filter(({ segments }) => endsWith(segments, wanted)),
  );
  if (bySuffix !== undefined) {
    return bySuffix.file;
  }
  return single(
    indexed.filter(({ segments }) => endsWith(segments, wanted.slice(-1))),
  )?.file;
};
