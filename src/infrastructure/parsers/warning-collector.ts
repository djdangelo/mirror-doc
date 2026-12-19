import type { FidelityWarning } from '../../domain/fidelity/fidelity-warnings';

export class WarningCollector {
  private readonly items: FidelityWarning[] = [];

  add(warning: FidelityWarning): void {
    this.items.push(warning);
  }

  list(): readonly FidelityWarning[] {
    return [...this.items];
  }
}
