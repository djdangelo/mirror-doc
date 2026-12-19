import type { ExportFormat } from '../domain/models/export-options';

export const DEFAULT_FILE_BASE_NAME = 'mirror-doc';

const PATH_SEPARATOR = /[\\/]/;
const EXTENSION = /\.[^.]*$/;
const COMBINING_MARKS = /\p{M}/gu;
const NON_ALPHANUMERIC_RUN = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;

const stripDirectoryAndExtension = (fileName: string): string =>
  (fileName.split(PATH_SEPARATOR).pop() ?? '').replace(EXTENSION, '').trim();

export const toKebabCase = (text: string): string =>
  text
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_RUN, '-')
    .replace(EDGE_HYPHENS, '');

const baseName = (
  sourceFileName: string | undefined,
  title: string | undefined,
): string => {
  const fromFile =
    sourceFileName === undefined
      ? ''
      : stripDirectoryAndExtension(sourceFileName);
  if (fromFile !== '') {
    return fromFile;
  }
  const fromTitle = title === undefined ? '' : toKebabCase(title);
  return fromTitle === '' ? DEFAULT_FILE_BASE_NAME : fromTitle;
};

export const exportFileName = (
  sourceFileName: string | undefined,
  title: string | undefined,
  format: ExportFormat,
): string => `${baseName(sourceFileName, title)}.${format}`;
