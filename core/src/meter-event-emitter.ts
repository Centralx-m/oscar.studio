
import type { MeterSnapshot } from "./meter-types";

export type MeterEvent =
  | {
      type: "meter:update";
      snapshot: MeterSnapshot;
    }
  | {
      type: "meter:remove";
      id: string;
    }
  | {
      type: "meter:reset";
      id?: string;
    };

export type MeterEventListener = (
  event: MeterEvent
) => void;

export class MeterEventEmitter {
  private readonly listeners =
    new Set<MeterEventListener>();

  subscribe(listener: MeterEventListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: MeterEvent): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch (error) {
        // One UI listener must not break audio processing.
        console.error("Meter listener failed:", error);
      }
    }
  }

  publish(snapshot: MeterSnapshot): void {
    this.emit({
      type: "meter:update",
      snapshot,
    });
  }

  remove(id: string): void {
    this.emit({
      type: "meter:remove",
      id,
    });
  }

  reset(id?: string): void {
    this.emit({
      type: "meter:reset",
      id,
    });
  }

  clear(): void {
    this.listeners.clear();
  }

  get listenerCount(): number {
    return this.listeners.size;
  }
        }
