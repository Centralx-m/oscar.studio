// apps/web/src/mixer-stereo-meter-coordinator.ts //

import { StereoMeterTap } from "./stereo-meter-tap";
import type { StereoMeterReading } from "./stereo-meter-tap";
import type { MixerConsoleStore } from "./mixer-console-store";

export class MixerStereoMeterCoordinator {
  private channelTaps = new Map<string, StereoMeterTap>();
  private masterTap?: StereoMeterTap;
  private frameId: number | null = null;
  private running = false;

  constructor(
    private readonly context: AudioContext,
    private readonly store: MixerConsoleStore,
    private readonly updateIntervalMs = 40,
  ) {}

  attachChannel(channelId: string, source: AudioNode): void {
    this.detachChannel(channelId);

    const tap = new StereoMeterTap(this.context);
    tap.attach(source);

    this.channelTaps.set(channelId, tap);
  }

  attachMaster(source: AudioNode): void {
    this.masterTap?.dispose();

    this.masterTap = new StereoMeterTap(this.context);
    this.masterTap.attach(source);
  }

  detachChannel(channelId: string): void {
    const tap = this.channelTaps.get(channelId);
    if (!tap) return;

    tap.dispose();
    this.channelTaps.delete(channelId);
  }

  start(): void {
    if (this.running) return;

    this.running = true;
    this.tick();
  }

  stop(): void {
    this.running = false;

    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  resetPeakHold(): void {
    for (const tap of this.channelTaps.values()) {
      tap.resetPeakHold();
    }

    this.masterTap?.resetPeakHold();
  }

  dispose(): void {
    this.stop();

    for (const id of this.channelTaps.keys()) {
      this.detachChannel(id);
    }

    this.masterTap?.dispose();
    this.masterTap = undefined;
  }

  private lastUpdate = 0;

  private tick = (): void => {
    if (!this.running) return;

    const now = performance.now();

    if (now - this.lastUpdate >= this.updateIntervalMs) {
      this.lastUpdate = now;

      for (const [id, tap] of this.channelTaps) {
        const reading = tap.read();
        this.store.updateMeter(id, this.toUIMeter(reading));
      }

      if (this.masterTap) {
        const reading = this.masterTap.read();

        this.store.updateMaster({
          meter: this.toUIMeter(reading),
        });
      }
    }

    this.frameId = requestAnimationFrame(this.tick);
  };

  private toUIMeter(reading: StereoMeterReading) {
    return {
      left: reading.leftPeakDb,
      right: reading.rightPeakDb,
      peakLeft: reading.leftPeakHoldDb,
      peakRight: reading.rightPeakHoldDb,
      clipping: reading.clipping,
    };
  }
}
