
import { MeterEventEmitter } from "../../../core/src/meter-event-emitter";
import { MeterStore } from "../../../core/src/meter-store";
import { MeterHistory } from "../../../core/src/meter-history";
import { MeterAlertDetector } from "../../../core/src/meter-alerts";

import type { MeterSnapshot } from "../../../core/src/meter-types";

import {
  MeterBridge,
} from "./meter-bridge";

import type {
  LiveMeterUpdate,
} from "./web-audio-engine";

export interface MeterControllerOptions {
  warningDbfs?: number;
  clippingDbfs?: number;
  historyEntries?: number;
}

export class MeterController {
  readonly events = new MeterEventEmitter();
  readonly store = new MeterStore();
  readonly history: MeterHistory;

  private readonly bridge: MeterBridge;
  private readonly alerts: MeterAlertDetector;

  private disposed = false;

  constructor(options: MeterControllerOptions = {}) {
    this.bridge = new MeterBridge({
      warningDbfs: options.warningDbfs,
      clippingDbfs: options.clippingDbfs,
    });

    this.alerts = new MeterAlertDetector({
      warningDbfs: options.warningDbfs,
      clippingDbfs: options.clippingDbfs,
    });

    this.history = new MeterHistory(
      options.historyEntries ?? 600
    );
  }

  /**
   * Receive a live update from WebAudioEngine.
   */
  receive(
    id: string,
    name: string,
    update: LiveMeterUpdate
  ): MeterSnapshot {
    this.assertActive();

    const snapshot = this.bridge.convert(
      id,
      name,
      update
    );

    this.store.update(snapshot);
    this.history.record(snapshot);
    this.events.publish(snapshot);

    const alerts = this.alerts.inspect(snapshot);

    for (const alert of alerts) {
      // Alert events can be added to the UI
      // without interrupting audio processing.
      this.onAlert?.(alert);
    }

    return snapshot;
  }

  /**
   * Optional application-level alert callback.
   */
  onAlert?: (
    alert: ReturnType<MeterAlertDetector["inspect"]>[number]
  ) => void;

  getMeter(id: string): MeterSnapshot | undefined {
    this.assertActive();
    return this.store.get(id);
  }

  getAllMeters(): ReadonlyMap<string, MeterSnapshot> {
    this.assertActive();
    return this.store.getAll();
  }

  subscribe(
    listener: Parameters<MeterStore["subscribe"]>[0]
  ): () => void {
    this.assertActive();
    return this.store.subscribe(listener);
  }

  remove(id: string): void {
    this.assertActive();

    this.store.remove(id);
    this.history.clear(id);
    this.events.remove(id);
  }

  resetHistory(id?: string): void {
    this.assertActive();
    this.history.clear(id);
    this.events.reset(id);
  }

  dispose(): void {
    if (this.disposed) return;

    this.store.clear();
    this.history.clear();
    this.events.clear();

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error(
        "MeterController has been disposed."
      );
    }
  }
}
