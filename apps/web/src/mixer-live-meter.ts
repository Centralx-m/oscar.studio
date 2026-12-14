// apps/web/src/mixer-live-meter.ts //

import type { MixerConsoleStore } from "./mixer-console-store";

interface MeterTap {
  analyser: AnalyserNode;
  buffer: Float32Array;
  peakHold: number;
}

function amplitudeToDb(value: number): number {
  if (value <= 0.000001) return -120;
  return 20 * Math.log10(value);
}

export class MixerLiveMeter {
  private taps = new Map<string, MeterTap>();
  private frameId: number | null = null;
  private running = false;

  constructor(
    private readonly context: AudioContext,
    private readonly store: MixerConsoleStore,
    private readonly updateIntervalMs = 40,
  ) {}

  attach(channelId: string, source: AudioNode): void {
    this.detach(channelId);

    const analyser = this.context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;

    source.connect(analyser);

    this.taps.set(channelId, {
      analyser,
      buffer: new Float32Array(analyser.fftSize),
      peakHold: -120,
    });
  }

  detach(channelId: string): void {
    const tap = this.taps.get(channelId);
    if (!tap) return;

    tap.analyser.disconnect();
    this.taps.delete(channelId);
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

  resetPeak(channelId?: string): void {
    if (channelId) {
      const tap = this.taps.get(channelId);
      if (tap) tap.peakHold = -120;
      return;
    }

    for (const tap of this.taps.values()) {
      tap.peakHold = -120;
    }
  }

  dispose(): void {
    this.stop();

    for (const id of this.taps.keys()) {
      this.detach(id);
    }
  }

  private lastUpdate = 0;

  private tick = (): void => {
    if (!this.running) return;

    const now = performance.now();

    if (now - this.lastUpdate >= this.updateIntervalMs) {
      this.lastUpdate = now;

      for (const [id, tap] of this.taps) {
        tap.analyser.getFloatTimeDomainData(tap.buffer);

        let peak = 0;
        let sumSquares = 0;

        for (const sample of tap.buffer) {
          const absolute = Math.abs(sample);
          peak = Math.max(peak, absolute);
          sumSquares += sample * sample;
        }

        const rms = Math.sqrt(
          sumSquares / tap.buffer.length,
        );

        const peakDb = amplitudeToDb(peak);
        const rmsDb = amplitudeToDb(rms);

        tap.peakHold = Math.max(tap.peakHold, peakDb);

        this.store.updateMeter(id, {
          left: peakDb,
          right: peakDb,
          peakLeft: tap.peakHold,
          peakRight: tap.peakHold,
          clipping: peak >= 1,
        });

        tap.peakHold = Math.max(
          -120,
          tap.peakHold - 0.15,
        );
      }
    }

    this.frameId = requestAnimationFrame(this.tick);
  };
}
