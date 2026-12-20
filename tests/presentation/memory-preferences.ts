import type { PreferenceStore } from '../../src/domain/contracts/preference-store';

export class MemoryPreferences implements PreferenceStore {
  readonly values = new Map<string, string>();

  read(key: string): string | undefined {
    return this.values.get(key);
  }

  write(key: string, value: string): void {
    this.values.set(key, value);
  }
}
