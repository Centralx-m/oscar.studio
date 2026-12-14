
/**
 * Oscar Vibe Studio — Metering Adapter
 *
 * Connects audio-engine sample buffers to the
 * metering service and publishes meter snapshots.
 *
 * This adapter is platform-independent.
 * It does not depend on Web Audio or the DOM.
 */

import { MeteringService } from "./metering-service";

import type { MeterSnapshot } from "./meter-types";

export type MeterUpdateListener = (
  snapshot: MeterSnapshot
) => void;

export interface MeteringAdapterOptions {
  /** Maximum UI update frequency in frames per second. */
  updateRate?: number;

  /** Optional callback for every published snapshot. */
  onMeterUpdate?: MeterUpdateListener;

  /** Optional clock for testing. */
  now?: () => number;
}

export class MeteringAdapter {
  private readonly service: MeteringService;
  private readonly updateRate: number;
  private readonly onMeterUpdate?: MeterUpdateListener;
  private readonly now: () => number;

  private readonly lastUpdate = new Map<string, number>();
  private enabled = true;
  private disposed = false;

  constructor(
    service = new MeteringService(),
    options: MeteringAdapterOptions = {}
  ) {
    this.service = service;
    this.updateRate = options.updateRate ?? 30;
    this.onMeterUpdate = options.onMeterUpdate;
    this.now = options.now ?? Date.now;

    if (
      !Number.isFinite(this.updateRate) ||
      this.updateRate <= 0
    ) {
      throw new RangeError(
        "Meter update rate must be greater than zero."
      );
    }
  }

  /**
   * Process a mono audio buffer.
   */
  processMono(
    id: string,
    name: string,
    samples: Float32Array
  ): MeterSnapshot | null {
    this.assertActive();

    if (!this.enabled) return null;
    if (!this.shouldPublish(id)) return null;

    const timestamp = this.now();

    const snapshot = this.service.processMono(
      id,
      name,
      samples,
      timestamp
    );

    this.publish(snapshot);

    return snapshot;
  }

  /**
   * Process interleaved stereo samples.
   * Buffer layout: L, R, L, R...
   */
  processStereo(
    id: string,
    name: string,
    samples: Float32Array
  ): MeterSnapshot | null {
    this.assertActive();

    if (!this.enabled) return null;
    if (!this.shouldPublish(id)) return null;

    const timestamp = this.now();

    const snapshot = this.service.processStereo(
      id,
      name,
      samples,
      timestamp
    );

    this.publish(snapshot);

    return snapshot;
  }

  /**
   * Enable or disable meter processing.
   */
  setEnabled(enabled: boolean): void {
    this.assertActive();
    this.enabled = enabled;
  }

  /**
   * Read the current enabled state.
   */
  get isEnabled(): boolean {
    return this.enabled && !this.disposed;
  }

  /**
   * Reset peak holds for one channel or all channels.
   */
  reset(id?: string): void {
    this.assertActive();

    this.service.reset(id);

    if (id) {
      this.lastUpdate.delete(id);
    } else {
      this.lastUpdate.clear();
    }
  }

  /**
   * Remove a channel's meter processor.
   */
  remove(id: string): void {
    this.assertActive();

    this.service.remove(id);
    this.lastUpdate.delete(id);
  }

  /**
   * Dispose of all meter resources.
   */
  dispose(): void {
    if (this.disposed) return;

    this.service.dispose();
    this.lastUpdate.clear();

    this.enabled = false;
    this.disposed = true;
  }

  private shouldPublish(id: string): boolean {
    const timestamp = this.now();
    const interval = 1000 / this.updateRate;
    const previous = this.lastUpdate.get(id);

    if (
      previous !== undefined &&
      timestamp - previous < interval
    ) {
      return false;
    }

    this.lastUpdate.set(id, timestamp);

    return true;
  }

  private publish(snapshot: MeterSnapshot): void {
    this.onMeterUpdate?.(snapshot);
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error(
        "MeteringAdapter has been disposed."
      );
    }
  }
}
