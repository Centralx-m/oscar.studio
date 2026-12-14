
/**
 * Oscar Vibe Studio — Audio Metering Core
 *
 * Platform-independent audio measurement utilities.
 * Measures peak, RMS, stereo levels and clipping.
 */

export interface MonoMeterReading {
  peak: number;
  rms: number;
  peakDbfs: number;
  rmsDbfs: number;
  clipped: boolean;
}

export interface StereoMeterReading {
  left: MonoMeterReading;
  right: MonoMeterReading;
}

const SILENCE_DBFS = -Infinity;

/** Convert linear amplitude to dBFS. */
export function amplitudeToDbfs(amplitude: number): number {
  if (!Number.isFinite(amplitude) || amplitude < 0) {
    throw new RangeError("Amplitude must be a finite, non-negative number.");
  }

  if (amplitude === 0) return SILENCE_DBFS;

  return 20 * Math.log10(amplitude);
}

/** Convert dBFS to linear amplitude. */
export function dbfsToAmplitude(dbfs: number): number {
  if (dbfs === SILENCE_DBFS) return 0;

  if (!Number.isFinite(dbfs)) {
    throw new RangeError("dBFS must be finite or negative infinity.");
  }

  return Math.pow(10, dbfs / 20);
}

/** Measure peak and RMS levels from mono audio samples. */
export function measureMono(
  samples: Float32Array
): MonoMeterReading {
  if (samples.length === 0) {
    return {
      peak: 0,
      rms: 0,
      peakDbfs: SILENCE_DBFS,
      rmsDbfs: SILENCE_DBFS,
      clipped: false,
    };
  }

  let peak = 0;
  let sumSquares = 0;
  let clipped = false;

  for (const sample of samples) {
    if (!Number.isFinite(sample)) {
      throw new RangeError("Audio samples must be finite.");
    }

    const absolute = Math.abs(sample);

    peak = Math.max(peak, absolute);
    sumSquares += sample * sample;

    if (absolute >= 1) {
      clipped = true;
    }
  }

  const rms = Math.sqrt(sumSquares / samples.length);

  return {
    peak,
    rms,
    peakDbfs: amplitudeToDbfs(peak),
    rmsDbfs: amplitudeToDbfs(rms),
    clipped,
  };
}

/**
 * Measure interleaved stereo audio.
 * Sample order: L, R, L, R...
 */
export function measureInterleavedStereo(
  samples: Float32Array
): StereoMeterReading {
  if (samples.length % 2 !== 0) {
    throw new RangeError(
      "Interleaved stereo samples must contain an even number of values."
    );
  }

  const left = new Float32Array(samples.length / 2);
  const right = new Float32Array(samples.length / 2);

  for (let i = 0; i < samples.length; i += 2) {
    left[i / 2] = samples[i];
    right[i / 2] = samples[i + 1];
  }

  return {
    left: measureMono(left),
    right: measureMono(right),
  };
}

/** Peak-hold meter with configurable hold duration. */
export class PeakHold {
  private currentPeak = 0;
  private holdUntil = 0;

  constructor(private readonly holdMs = 1000) {
    if (!Number.isFinite(holdMs) || holdMs < 0) {
      throw new RangeError("Peak hold duration must be non-negative.");
    }
  }

  update(amplitude: number, now = Date.now()): number {
    if (!Number.isFinite(amplitude) || amplitude < 0) {
      throw new RangeError("Amplitude must be finite and non-negative.");
    }

    if (!Number.isFinite(now)) {
      throw new RangeError("Time must be finite.");
    }

    if (amplitude >= this.currentPeak || now >= this.holdUntil) {
      this.currentPeak = amplitude;
      this.holdUntil = now + this.holdMs;
    }

    return this.currentPeak;
  }

  reset(): void {
    this.currentPeak = 0;
    this.holdUntil = 0;
  }

  get amplitude(): number {
    return this.currentPeak;
  }

  get dbfs(): number {
    return amplitudeToDbfs(this.currentPeak);
  }
}
