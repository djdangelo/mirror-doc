import type { PreferenceStore } from '../../domain/contracts/preference-store';

export class LocalPreferenceStore implements PreferenceStore {
  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {}

  read(key: string): string | undefined {
    try {
      return this.storage.getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  }

  write(key: string, value: string): void {
    try {
      this.storage.setItem(key, value);
    } catch {
      return;
    }
  }
}
