import type { SessionFile } from '../../domain/contracts/image-resolver';
import type { SourceFileReader } from '../../domain/contracts/source-file-reader';
import type { ConversionError } from '../../domain/models/result';

export interface PickedFile {
  readonly file: Blob;
  readonly path: string;
}

export interface MarkdownSource {
  readonly name: string;
  readonly text: string;
}

export interface PickedFilesContent {
  readonly markdown?: MarkdownSource;
  readonly sessionFiles: readonly SessionFile[];
  readonly errors: readonly ConversionError[];
}

const MARKDOWN_EXTENSION = /\.(md|markdown|mdown|mkd)$/i;
const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|bmp|avif|svg)$/i;
const IMAGE_MIME_PREFIX = 'image/';
const PATH_SEPARATOR = '/';

export const isMarkdownPath = (path: string): boolean =>
  MARKDOWN_EXTENSION.test(path);

const isImage = (picked: PickedFile): boolean =>
  picked.file.type.startsWith(IMAGE_MIME_PREFIX) ||
  IMAGE_EXTENSION.test(picked.path);

const depth = (path: string): number => path.split(PATH_SEPARATOR).length;

const byDepthThenPath = (a: PickedFile, b: PickedFile): number =>
  depth(a.path) - depth(b.path) || a.path.localeCompare(b.path);

const baseName = (path: string): string =>
  path.split(PATH_SEPARATOR).pop() ?? path;

const readMarkdown = async (
  reader: SourceFileReader,
  picked: readonly PickedFile[],
): Promise<
  Pick<PickedFilesContent, 'markdown'> & { errors: ConversionError[] }
> => {
  const [first] = picked
    .filter((file) => isMarkdownPath(file.path))
    .sort(byDepthThenPath);
  if (first === undefined) {
    return { errors: [] };
  }
  const name = baseName(first.path);
  const text = await reader.readText(first.file, name);
  return text.ok
    ? { markdown: { name, text: text.value }, errors: [] }
    : { errors: [text.error] };
};

export const readPickedFiles = async (
  reader: SourceFileReader,
  picked: readonly PickedFile[],
): Promise<PickedFilesContent> => {
  const markdown = await readMarkdown(reader, picked);
  const images = await Promise.all(
    picked.filter(isImage).map(async (image) => ({
      image,
      bytes: await reader.readBytes(image.file, image.path),
    })),
  );
  const sessionFiles: SessionFile[] = [];
  const errors = [...markdown.errors];
  for (const { image, bytes } of images) {
    if (bytes.ok) {
      sessionFiles.push({
        path: image.path,
        mimeType: image.file.type,
        data: bytes.value,
      });
    } else {
      errors.push(bytes.error);
    }
  }
  return {
    ...(markdown.markdown === undefined ? {} : { markdown: markdown.markdown }),
    sessionFiles,
    errors,
  };
};

export const mergeSessionFiles = (
  current: readonly SessionFile[],
  added: readonly SessionFile[],
): readonly SessionFile[] => {
  const addedPaths = new Set(added.map((file) => file.path));
  return [...current.filter((file) => !addedPaths.has(file.path)), ...added];
};
