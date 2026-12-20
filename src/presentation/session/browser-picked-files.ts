import type { PickedFile } from './picked-files';

const pathOf = (file: File): string =>
  file.webkitRelativePath === '' ? file.name : file.webkitRelativePath;

export const pickedFromList = (files: FileList | null): readonly PickedFile[] =>
  Array.from(files ?? [], (file) => ({ file, path: pathOf(file) }));
