
/**
 * Oscar Vibe Studio — Metering Tests
 *
 * Tests peak, RMS, dBFS, stereo processing,
 * clipping, peak hold and metering service.
 */

import { describe, it, expect } from "vitest";

import {
  amplitudeToDbfs,
  dbfsToAmplitude,
  measureMono,
  measureInterleavedStereo,
  PeakHold,
} from "./metering";

import {
  MonoMeterProcessor,
  StereoMeterProcessor,
  MeteringService,
} from "./metering-service";

describe("Audio Metering Utilities", () => {
  it("converts amplitude to dBFS", () => {
    expect(amplitudeToDbfs(1)).toBe(0);
    expect(amplitudeToDbfs(0.5)).toBeCloseTo(-6.0206, 3);
    expect(amplitudeToDbfs(0)).toBe(Number.NEGATIVE_INFINITY);
  });

  it("converts dBFS to amplitude", () => {
    expect(dbfsToAmplitude(0)).toBe(1);
    expect(dbfsToAmplitude(-6.0206)).toBeCloseTo(0.5, 3);
    expect(dbfsToAmplitude(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it("rejects invalid amplitude values", () => {
    expect(() => amplitudeToDbfs(-1)).toThrow();
    expect(() => amplitudeToDbfs(Number.NaN)).toThrow();
    expect(() => dbfsToAmplitude(Number.NaN)).toThrow();
  });

  it("measures mono peak and RMS", () => {
    const samples = new Float32Array([
      0.5,
      -0.5,
      0.5,
      -0.5,
    ]);

    const result = measureMono(samples);

    expect(result.peak).toBe(0.5);
    expect(result.rms).toBeCloseTo(0.5);
    expect(result.peakDbfs).toBeCloseTo(-6.0206, 3);
    expect(result.clipped).toBe(false);
  });

  it("detects clipping", () => {
    const samples = new Float32Array([
      0.2,
      1,
      -1.1,
    ]);

    const result = measureMono(samples);

    expect(result.clipped).toBe(true);
    expect(result.peak).toBeCloseTo(1.1);
  });

  it("handles empty audio buffers", () => {
    const result = measureMono(new Float32Array());

    expect(result.peak).toBe(0);
    expect(result.rms).toBe(0);
    expect(result.clipped).toBe(false);
    expect(result.peakDbfs).toBe(Number.NEGATIVE_INFINITY);
  });

  it("rejects non-finite audio samples", () => {
    const samples = new Float32Array([0.5, Number.NaN]);

    expect(() => measureMono(samples)).toThrow();
  });

  it("measures interleaved stereo samples", () => {
    const samples = new Float32Array([
      0.8, 0.4,
      0.6, 0.2,
    ]);

    const result = measureInterleavedStereo(samples);

    expect(result.left.peak).toBeCloseTo(0.8);
    expect(result.right.peak).toBeCloseTo(0.4);
  });

  it("rejects invalid stereo buffer lengths", () => {
    const samples = new Float32Array([0.5, 0.2, 0.1]);

    expect(() => measureInterleavedStereo(samples)).toThrow();
  });
});

describe("Peak Hold", () => {
  it("holds the highest peak during the hold period", () => {
    const meter = new PeakHold(1000);

    expect(meter.update(0.8, 1000)).toBe(0.8);
    expect(meter.update(0.4, 1500)).toBe(0.8);
  });

  it("allows a new peak after the hold period", () => {
    const meter = new PeakHold(1000);

    meter.update(0.8, 1000);

    expect(meter.update(0.3, 2100)).toBe(0.3);
  });

  it("resets the held peak", () => {
    const meter = new PeakHold(1000);

    meter.update(0.9, 1000);
    meter.reset();

    expect(meter.amplitude).toBe(0);
    expect(meter.dbfs).toBe(Number.NEGATIVE_INFINITY);
  });

  it("rejects invalid peak values", () => {
    const meter = new PeakHold();

    expect(() => meter.update(-1)).toThrow();
    expect(() => meter.update(Number.NaN)).toThrow();
  });
});

describe("Mono Meter Processor", () => {
  it("creates a mono meter snapshot", () => {
    const processor = new MonoMeterProcessor();

    const result = processor.process(
      new Float32Array([0.5, -0.5]),
      1000
    );

    expect(result.channel).toBe("mono");
    expect(result.peak.amplitude).toBe(0.5);
    expect(result.rms.amplitude).toBeCloseTo(0.5);
    expect(result.status).toBe("normal");
    expect(result.timestamp).toBe(1000);
  });

  it("reports clipping status", () => {
    const processor = new MonoMeterProcessor();

    const result = processor.process(
      new Float32Array([1]),
      1000
    );

    expect(result.status).toBe("clipping");
    expect(result.peak.clipped).toBe(true);
  });

  it("can reset peak hold", () => {
    const processor = new MonoMeterProcessor();

    processor.process(new Float32Array([0.9]), 1000);
    processor.reset();

    const result = processor.process(
      new Float32Array([0.2]),
      1100
    );

    expect(result.peakHold.amplitude).toBe(0.2);
  });
});

describe("Stereo Meter Processor", () => {
  it("creates separate left and right readings", () => {
    const processor = new StereoMeterProcessor();

    const result = processor.process(
      new Float32Array([
        0.8, 0.4,
        0.6, 0.2,
      ]),
      1000
    );

    expect(result.channel).toBe("stereo");
    expect(result.left.peak.amplitude).toBeCloseTo(0.8);
    expect(result.right.peak.amplitude).toBeCloseTo(0.4);
    expect(result.timestamp).toBe(1000);
  });
});

describe("Metering Service", () => {
  it("processes and identifies a mono channel", () => {
    const service = new MeteringService();

    const result = service.processMono(
      "channel-1",
      "Lead Vocal",
      new Float32Array([0.7, -0.7]),
      1000
    );

    expect(result.id).toBe("channel-1");
    expect(result.name).toBe("Lead Vocal");
    expect(result.channel).toBe("mono");
    expect(result.mono?.peak.amplitude).toBeCloseTo(0.7);
  });

  it("processes a stereo channel", () => {
    const service = new MeteringService();

    const result = service.processStereo(
      "master",
      "Master Output",
      new Float32Array([0.9, 0.8]),
      1000
    );

    expect(result.id).toBe("master");
    expect(result.channel).toBe("stereo");
    expect(result.stereo?.left.peak.amplitude).toBeCloseTo(0.9);
    expect(result.stereo?.right.peak.amplitude).toBeCloseTo(0.8);
  });

  it("removes a channel processor", () => {
    const service = new MeteringService();

    service.processMono(
      "channel-1",
      "Vocal",
      new Float32Array([0.5]),
      1000
    );

    service.remove("channel-1");

    const result = service.processMono(
      "channel-1",
      "Vocal",
      new Float32Array([0.2]),
      1100
    );

    expect(result.mono?.peak.amplitude).toBe(0.2);
  });

  it("disposes all processors", () => {
    const service = new MeteringService();

    service.processMono(
      "channel-1",
      "Vocal",
      new Float32Array([0.5]),
      1000
    );

    expect(() => service.dispose()).not.toThrow();
  });
});
