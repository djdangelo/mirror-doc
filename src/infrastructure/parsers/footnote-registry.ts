export class FootnoteRegistry {
  private readonly indices = new Map<string, number>();

  constructor(private readonly definedIds: ReadonlySet<string>) {}

  reference(identifier: string): number | undefined {
    return this.definedIds.has(identifier)
      ? this.register(identifier)
      : undefined;
  }

  register(identifier: string): number {
    const existing = this.indices.get(identifier);
    if (existing !== undefined) {
      return existing;
    }
    const index = this.indices.size + 1;
    this.indices.set(identifier, index);
    return index;
  }

  has(identifier: string): boolean {
    return this.indices.has(identifier);
  }

  entries(): readonly (readonly [string, number])[] {
    return [...this.indices.entries()];
  }
}
