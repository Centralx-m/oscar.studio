
/**
 * Oscar Vibe Studio — AudioWorklet Meter Processor
 *
 * Runs on the browser audio rendering thread.
 * Measures live audio levels without blocking the UI.
 *
 * Output:
 * - Peak level
 * - RMS level
 * - Peak hold
 * - dBFS
 * - Clipping detection
 * - Per-channel measurements
 */

declare abstract class AudioWorkletProcessor {
  readonly port: MessagePort;

  constructor(options?: AudioWorkletNodeOptions);

  abstract process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>
  ): boolean;
}

declare function registerProcessor(
  name: string,
  processorCtor: typeof AudioWorkletProcessor
): void;

declare const sampleRate: number;
declare const currentFrame: number;

interface ChannelMeasurement {
  channel: number;
  peak: number;
  rms: number;
  peakDbfs: number;
  rmsDbfs: number;
  peakHold: number;
  peakHoldDbfs: number;
  clipped: boolean;
}

interface MeterWorkletMessage {
  type: "meter-update";
  sequence: number;
  sampleFrame: number;
  sampleRate: number;
  channels: ChannelMeasurement[];
}

class OscarMeterProcessor extends AudioWorkletProcessor {
  private readonly updateIntervalFrames: number;
  private readonly peakHoldFrames: number;

  private sequence = 0;
  private lastUpdateFrame = 0;

  private heldPeaks: number[] = [];
  private holdExpiryFrames: number[] = [];

  constructor(options?: AudioWorkletNodeOptions) {
    super(options);

    const processorOptions =
      options?.processorOptions ?? {};

    const updateRate =
      Number(processorOptions.updateRate ?? 30);

    const peakHoldMs =
      Number(processorOptions.peakHoldMs ?? 1500);

    if (
      !Number.isFinite(updateRate) ||
      updateRate <= 0
    ) {
      throw new RangeError("Invalid meter update rate.");
    }

    if (
      !Number.isFinite(peakHoldMs) ||
      peakHoldMs < 0
    ) {
      throw new RangeError("Invalid peak hold duration.");
    }

    this.updateIntervalFrames = Math.max(
      1,
      Math.floor(sampleRate / updateRate)
    );

    this.peakHoldFrames = Math.floor(
      sampleRate * peakHoldMs / 1000
    );
  }

  process(
    inputs: Float32Array[][],
    _outputs: Float32Array[][],
    _parameters: Record<string, Float32Array>
  ): boolean {
    const input = inputs[0];

    if (!input || input.length === 0) {
      return true;
    }

    const frame = currentFrame;

    const measurements: ChannelMeasurement[] = [];

    for (let channel = 0; channel < input.length; channel++) {
      const samples = input[channel];

      let peak = 0;
      let sumSquares = 0;
      let clipped = false;

      for (let i = 0; i < samples.length; i++) {
        const value = samples[i];

        const absolute = Math.abs(value);

        peak = Math.max(peak, absolute);
        sumSquares += value * value;

        if (absolute >= 1) {
          clipped = true;
        }
      }

      const rms = samples.length > 0
        ? Math.sqrt(sumSquares / samples.length)
        : 0;

      if (this.heldPeaks[channel] === undefined) {
        this.heldPeaks[channel] = 0;
        this.holdExpiryFrames[channel] = 0;
      }

      if (
        peak >= this.heldPeaks[channel] ||
        frame >= this.holdExpiryFrames[channel]
      ) {
        this.heldPeaks[channel] = peak;

        this.holdExpiryFrames[channel] =
          frame + this.peakHoldFrames;
      }

      measurements.push({
        channel,
        peak,
        rms,
        peakDbfs: this.toDbfs(peak),
        rmsDbfs: this.toDbfs(rms),
        peakHold: this.heldPeaks[channel],
        peakHoldDbfs: this.toDbfs(
          this.heldPeaks[channel]
        ),
        clipped,
      });
    }

    if (
      frame - this.lastUpdateFrame >=
      this.updateIntervalFrames
    ) {
      this.sequence++;

      const message: MeterWorkletMessage = {
        type: "meter-update",
        sequence: this.sequence,
        sampleFrame: frame,
        sampleRate,
        channels: measurements,
      };

      this.port.postMessage(message);

      this.lastUpdateFrame = frame;
    }

    return true;
  }

  private toDbfs(amplitude: number): number {
    if (amplitude <= 0) {
      return Number.NEGATIVE_INFINITY;
    }

    return 20 * Math.log10(amplitude);
  }
}

registerProcessor(
  "oscar-meter-processor",
  OscarMeterProcessor
);
