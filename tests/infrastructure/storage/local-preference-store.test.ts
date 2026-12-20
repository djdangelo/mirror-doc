// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { LocalPreferenceStore } from '../../../src/infrastructure/storage/local-preference-store';

describe('LocalPreferenceStore', () => {
  it('reads back what it writes and undefined for missing keys', () => {
    localStorage.clear();
    const store = new LocalPreferenceStore(localStorage);

    store.write('k', 'v');

    expect(store.read('k')).toBe('v');
    expect(store.read('missing')).toBeUndefined();
  });

  it('ignores storage errors, as in private browsing', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    const store = new LocalPreferenceStore(broken);

    expect(() => {
      store.write('k', 'v');
    }).not.toThrow();
    expect(store.read('k')).toBeUndefined();
  });
});
