import type { ExportFormat } from '@domain/models/export-options';
import {
  DEFAULT_FILE_BASE_NAME,
  PATH_SEPARATOR,
  EXTENSION,
  COMBINING_MARKS,
  NON_ALPHANUMERIC_RUN,
  EDGE_HYPHENS,
  UNICODE_DECOMPOSITION,
  WORD_SEPARATOR,
} from '@application/constants/file-names';

const stripDirectoryAndExtension = (fileName: string): string =>
  (fileName.split(PATH_SEPARATOR).pop() ?? '').replace(EXTENSION, '').trim();

export const toKebabCase = (text: string): string =>
  text
    .normalize(UNICODE_DECOMPOSITION)
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_RUN, WORD_SEPARATOR)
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
