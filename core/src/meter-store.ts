
import type { MeterSnapshot } from "./meter-types";

export type MeterStoreListener = (
  meters: ReadonlyMap<string, MeterSnapshot>
) => void;

export class MeterStore {
  private readonly meters =
    new Map<string, MeterSnapshot>();

  private readonly listeners =
    new Set<MeterStoreListener>();

  update(snapshot: MeterSnapshot): void {
    this.meters.set(snapshot.id, snapshot);
    this.notify();
  }

  get(id: string): MeterSnapshot | undefined {
    return this.meters.get(id);
  }

  getAll(): ReadonlyMap<string, MeterSnapshot> {
    return new Map(this.meters);
  }

  remove(id: string): void {
    if (this.meters.delete(id)) {
      this.notify();
    }
  }

  clear(): void {
    if (this.meters.size === 0) return;

    this.meters.clear();
    this.notify();
  }

  subscribe(listener: MeterStoreListener): () => void {
    this.listeners.add(listener);
    listener(this.getAll());

    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snapshot = this.getAll();

    for (const listener of [...this.listeners]) {
      listener(snapshot);
    }
  }

  get size(): number {
    return this.meters.size;
  }
  }
