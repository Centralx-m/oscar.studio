
import { MixerEngine } from "../../../core/src/mixer-engine";

import type {
  MixerChannelConfig,
  MixerBusConfig,
  MixerSnapshot,
} from "../../../core/src/mixer-types";

export type MixerUpdateListener = (
  snapshot: MixerSnapshot
) => void;

export class MixerController {
  readonly engine = new MixerEngine();

  private readonly listeners =
    new Set<MixerUpdateListener>();

  private disposed = false;

  addChannel(config: MixerChannelConfig): void {
    this.assertActive();

    this.engine.addChannel(config);
    this.notify();
  }

  removeChannel(id: string): void {
    this.assertActive();

    this.engine.removeChannel(id);
    this.notify();
  }

  addBus(config: MixerBusConfig): void {
    this.assertActive();

    this.engine.addBus(config);
    this.notify();
  }

  removeBus(id: string): void {
    this.assertActive();

    this.engine.removeBus(id);
    this.notify();
  }

  setFader(id: string, gain: number): void {
    this.assertActive();

    this.engine.setChannelGain(id, gain);
    this.notify();
  }

  setPan(id: string, pan: number): void {
    this.assertActive();

    this.engine.setChannelPan(id, pan);
    this.notify();
  }

  setMute(id: string, muted: boolean): void {
    this.assertActive();

    this.engine.setChannelMute(id, muted);
    this.notify();
  }

  setSolo(id: string, solo: boolean): void {
    this.assertActive();

    this.engine.setChannelSolo(id, solo);
    this.notify();
  }

  setMasterGain(gain: number): void {
    this.assertActive();

    this.engine.setMasterGain(gain);
    this.notify();
  }

  setMasterMute(muted: boolean): void {
    this.assertActive();

    this.engine.setMasterMute(muted);
    this.notify();
  }

  route(sourceId: string, targetId: string): void {
    this.assertActive();

    this.engine.connect(sourceId, targetId);
    this.notify();
  }

  updateMeter(
    id: string,
    peakDbfs: number,
    rmsDbfs: number
  ): void {
    this.assertActive();

    this.engine.setMeter(id, peakDbfs, rmsDbfs);
    this.notify();
  }

  getSnapshot(): MixerSnapshot {
    this.assertActive();

    return this.engine.getSnapshot();
  }

  subscribe(
    listener: MixerUpdateListener
  ): () => void {
    this.assertActive();

    this.listeners.add(listener);
    listener(this.engine.getSnapshot());

    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    if (this.disposed) return;

    this.engine.dispose();
    this.listeners.clear();
    this.disposed = true;
  }

  private notify(): void {
    const snapshot = this.engine.getSnapshot();

    for (const listener of [...this.listeners]) {
      try {
        listener(snapshot);
      } catch (error) {
        console.error("Mixer listener failed:", error);
      }
    }
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("MixerController has been disposed.");
    }
  }
}
