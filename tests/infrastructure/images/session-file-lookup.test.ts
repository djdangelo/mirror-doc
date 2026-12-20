import { describe, expect, it } from 'vitest';
import type { SessionFile } from '../../../src/domain/contracts/image-resolver';
import {
  findSessionFile,
  pathSegments,
} from '../../../src/infrastructure/images/session-file-lookup';

const file = (path: string): SessionFile => ({
  path,
  mimeType: 'image/png',
  data: new Uint8Array(),
});

describe('pathSegments', () => {
  it('normalizes separators, current and parent directories', () => {
    expect(pathSegments('.\\docs//img/../assets/./a.png')).toEqual([
      'docs',
      'assets',
      'a.png',
    ]);
    expect(pathSegments('../../a.png')).toEqual(['a.png']);
  });
});

describe('findSessionFile', () => {
  it('prefers the file with the exact relative path', () => {
    const files = [file('other/img/a.png'), file('img/a.png')];

    expect(findSessionFile('./img/a.png', files)?.path).toBe('img/a.png');
  });

  it('matches a file uploaded inside a parent folder', () => {
    const files = [file('project/img/a.png'), file('project/b.png')];

    expect(findSessionFile('img/a.png', files)?.path).toBe('project/img/a.png');
  });

  it('falls back to a unique file name', () => {
    const files = [file('a.png'), file('b.png')];

    expect(findSessionFile('../assets/img/a.png', files)?.path).toBe('a.png');
  });

  it('does not guess between files with the same name', () => {
    const files = [file('one/a.png'), file('two/a.png')];

    expect(findSessionFile('img/a.png', files)).toBeUndefined();
  });

  it('does not match partial segment names', () => {
    expect(findSessionFile('a.png', [file('xa.png')])).toBeUndefined();
  });

  it('finds nothing for an empty path', () => {
    expect(findSessionFile('./', [file('a.png')])).toBeUndefined();
  });
});
