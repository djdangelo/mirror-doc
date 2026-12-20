import { describe, expect, it } from 'vitest';
import { Debouncer, type Timers } from '../../src/presentation/debouncer';

class ManualTimers implements Timers {
  private next = 1;
  readonly tasks = new Map<number, () => void>();

  set(task: () => void): number {
    const handle = this.next;
    this.next += 1;
    this.tasks.set(handle, task);
    return handle;
  }

  clear(handle: number): void {
    this.tasks.delete(handle);
  }

  flush(): void {
    const tasks = [...this.tasks.values()];
    this.tasks.clear();
    for (const task of tasks) {
      task();
    }
  }
}

describe('Debouncer', () => {
  it('runs only the last scheduled task', () => {
    const timers = new ManualTimers();
    const debouncer = new Debouncer(timers, 100);
    const runs: string[] = [];

    debouncer.schedule(() => runs.push('a'));
    debouncer.schedule(() => runs.push('b'));
    timers.flush();

    expect(runs).toEqual(['b']);
  });

  it('can cancel the pending task', () => {
    const timers = new ManualTimers();
    const debouncer = new Debouncer(timers, 100);
    const runs: string[] = [];

    debouncer.schedule(() => runs.push('a'));
    debouncer.cancel();
    timers.flush();

    expect(runs).toEqual([]);
  });
});
