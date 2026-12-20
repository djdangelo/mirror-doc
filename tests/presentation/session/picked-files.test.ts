import { describe, expect, it } from 'vitest';
import type { SourceFileReader } from '../../../src/domain/contracts/source-file-reader';
import { conversionError, err, ok } from '../../../src/domain/models/result';
import {
  mergeSessionFiles,
  readPickedFiles,
} from '../../../src/presentation/session/picked-files';

const reader: SourceFileReader = {
  readText: async (file) => ok(await file.text()),
  readBytes: async (file, name) =>
    name.includes('broken')
      ? err(conversionError('FILE_READ_FAILED', name))
      : ok(new Uint8Array(await file.arrayBuffer())),
};

const picked = (path: string, content = '', type = '') => ({
  file: new Blob([content], { type }),
  path,
});

describe('readPickedFiles', () => {
  it('loads the shallowest Markdown file and keeps the images as session files', async () => {
    const content = await readPickedFiles(reader, [
      picked('docs/sub/otro.md', '# otro'),
      picked('docs/README.md', '# raíz'),
      picked('docs/img/a.png', 'png', 'image/png'),
      picked('docs/b.svg', '<svg/>'),
      picked('docs/notas.txt', 'texto'),
    ]);

    expect(content.markdown).toEqual({ name: 'README.md', text: '# raíz' });
    expect(content.sessionFiles.map((file) => file.path)).toEqual([
      'docs/img/a.png',
      'docs/b.svg',
    ]);
    expect(content.sessionFiles[0]?.mimeType).toBe('image/png');
    expect(content.errors).toEqual([]);
  });

  it('reports files that cannot be read', async () => {
    const content = await readPickedFiles(reader, [
      picked('broken.png', '', 'image/png'),
    ]);

    expect(content.markdown).toBeUndefined();
    expect(content.sessionFiles).toEqual([]);
    expect(content.errors).toEqual([
      { code: 'FILE_READ_FAILED', reference: 'broken.png' },
    ]);
  });
});

describe('mergeSessionFiles', () => {
  it('replaces files with the same path and keeps the rest', () => {
    const file = (path: string, byte: number) => ({
      path,
      mimeType: 'image/png',
      data: new Uint8Array([byte]),
    });

    const merged = mergeSessionFiles(
      [file('a.png', 1), file('b.png', 1)],
      [file('a.png', 2)],
    );

    expect(merged.map((f) => [f.path, f.data[0]])).toEqual([
      ['b.png', 1],
      ['a.png', 2],
    ]);
  });
});
