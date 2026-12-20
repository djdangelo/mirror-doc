import { pickedFromList } from './browser-picked-files';
import type { PickedFile } from './picked-files';

const FILES_TYPE = 'Files';

const carriesFiles = (event: DragEvent): boolean =>
  event.dataTransfer?.types.includes(FILES_TYPE) ?? false;

export const listenForDroppedFiles = (
  target: EventTarget,
  onFiles: (files: readonly PickedFile[]) => void,
): void => {
  target.addEventListener('dragover', (event) => {
    if (event instanceof DragEvent && carriesFiles(event)) {
      event.preventDefault();
    }
  });
  target.addEventListener('drop', (event) => {
    if (event instanceof DragEvent && carriesFiles(event)) {
      event.preventDefault();
      onFiles(pickedFromList(event.dataTransfer?.files ?? null));
    }
  });
};
