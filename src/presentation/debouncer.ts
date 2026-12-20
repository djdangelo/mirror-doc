export interface Timers {
  set(task: () => void, delayMs: number): number;
  clear(handle: number): void;
}

export class Debouncer {
  private pending: number | undefined;

  constructor(
    private readonly timers: Timers,
    private readonly delayMs: number,
  ) {}

  schedule(task: () => void): void {
    this.cancel();
    this.pending = this.timers.set(() => {
      this.pending = undefined;
      task();
    }, this.delayMs);
  }

  cancel(): void {
    if (this.pending !== undefined) {
      this.timers.clear(this.pending);
      this.pending = undefined;
    }
  }
}
