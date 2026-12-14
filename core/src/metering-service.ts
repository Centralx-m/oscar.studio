
/**
 * Oscar Vibe Studio — Metering Service
 *
 * Connects raw audio measurements to professional
 * mixer and master-bus meter snapshots.
 */

import {
  measureMono,
  measureInterleavedStereo,
  PeakHold,
} from "./metering";

import type {
  MeterLevel,
  MeterStatus,
  MonoMeterSnapshot,
  StereoMeterSnapshot,
  MeterSnapshot,
  MeteringConfig,
} from "./meter-types";

import { DEFAULT_METERING_CONFIG } from "./meter-types";

function createMeterLevel(
  amplitude: number,
  dbfs: number,
  clipped: boolean
): MeterLevel {
  return {
    amplitude,
    dbfs,
    clipped,
  };
}

function getMeterStatus(
  peakDbfs: number,
  clipped: boolean,
  config: MeteringConfig
): MeterStatus {
  if (clipped || peakDbfs >= config.clippingThresholdDbfs) {
    return "clipping";
  }

  if (peakDbfs >= config.warningThresholdDbfs) {
    return "warning";
  }

  return "normal";
}

export class MonoMeterProcessor {
  private readonly peakHold: PeakHold;

  constructor(
    private readonly config: MeteringConfig =
      DEFAULT_METERING_CONFIG
  ) {
    this.peakHold = new PeakHold(config.peakHoldMs);
  }

  process(
    samples: Float32Array,
    now = Date.now()
  ): MonoMeterSnapshot {
    const reading = measureMono(samples);

    const heldPeak = this.peakHold.update(
      reading.peak,
      now
    );

    return {
      channel: "mono",

      peak: createMeterLevel(
        reading.peak,
        reading.peakDbfs,
        reading.clipped
      ),

      rms: createMeterLevel(
        this.config.calculateRms ? reading.rms : 0,
        this.config.calculateRms
          ? reading.rmsDbfs
          : Number.NEGATIVE_INFINITY,
        false
      ),

      peakHold: createMeterLevel(
        heldPeak,
        heldPeak === 0
          ? Number.NEGATIVE_INFINITY
          : 20 * Math.log10(heldPeak),
        heldPeak >= 1
      ),

      status: getMeterStatus(
        reading.peakDbfs,
        reading.clipped,
        this.config
      ),

      timestamp: now,
    };
  }

  reset(): void {
    this.peakHold.reset();
  }
}

export class StereoMeterProcessor {
  private readonly leftProcessor: MonoMeterProcessor;
  private readonly rightProcessor: MonoMeterProcessor;

  constructor(
    private readonly config: MeteringConfig =
      DEFAULT_METERING_CONFIG
  ) {
    this.leftProcessor = new MonoMeterProcessor(config);
    this.rightProcessor = new MonoMeterProcessor(config);
  }

  process(
    samples: Float32Array,
    now = Date.now()
  ): StereoMeterSnapshot {
    const reading = measureInterleavedStereo(samples);

    const left = this.leftProcessor.process(
      this.extractChannel(samples, 0),
      now
    );

    const right = this.rightProcessor.process(
      this.extractChannel(samples, 1),
      now
    );

    const balanceDb =
      reading.left.peakDbfs === Number.NEGATIVE_INFINITY &&
      reading.right.peakDbfs === Number.NEGATIVE_INFINITY
        ? 0
        : reading.left.peakDbfs -
          reading.right.peakDbfs;

    return {
      channel: "stereo",
      left,
      right,
      balanceDb,
      timestamp: now,
    };
  }

  private extractChannel(
    samples: Float32Array,
    channel: 0 | 1
  ): Float32Array {
    const result = new Float32Array(samples.length / 2);

    for (let i = channel; i < samples.length; i += 2) {
      result[(i - channel) / 2] = samples[i];
    }

    return result;
  }

  reset(): void {
    this.leftProcessor.reset();
    this.rightProcessor.reset();
  }
}

export class MeteringService {
  private readonly monoMeters =
    new Map<string, MonoMeterProcessor>();

  private readonly stereoMeters =
    new Map<string, StereoMeterProcessor>();

  constructor(
    private readonly config: MeteringConfig =
      DEFAULT_METERING_CONFIG
  ) {}

  processMono(
    id: string,
    name: string,
    samples: Float32Array,
    now = Date.now()
  ): MeterSnapshot {
    let processor = this.monoMeters.get(id);

    if (!processor) {
      processor = new MonoMeterProcessor(this.config);
      this.monoMeters.set(id, processor);
    }

    const mono = processor.process(samples, now);

    return {
      id,
      name,
      channel: "mono",
      mono,
      muted: false,
      solo: false,
      bypassed: false,
    };
  }

  processStereo(
    id: string,
    name: string,
    samples: Float32Array,
    now = Date.now()
  ): MeterSnapshot {
    let processor = this.stereoMeters.get(id);

    if (!processor) {
      processor = new StereoMeterProcessor(this.config);
      this.stereoMeters.set(id, processor);
    }

    const stereo = processor.process(samples, now);

    return {
      id,
      name,
      channel: "stereo",
      stereo,
      muted: false,
      solo: false,
      bypassed: false,
    };
  }

  reset(id?: string): void {
    if (id) {
      this.monoMeters.get(id)?.reset();
      this.stereoMeters.get(id)?.reset();
      return;
    }

    for (const meter of this.monoMeters.values()) {
      meter.reset();
    }

    for (const meter of this.stereoMeters.values()) {
      meter.reset();
    }
  }

  remove(id: string): void {
    this.monoMeters.delete(id);
    this.stereoMeters.delete(id);
  }

  dispose(): void {
    this.monoMeters.clear();
    this.stereoMeters.clear();
  }
}
