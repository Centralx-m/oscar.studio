// apps/web/src/stereo-meter-tap.ts //

export interface StereoMeterReading {
  leftPeakDb: number;
  rightPeakDb: number;
  leftRmsDb: number;
  rightRmsDb: number;
  leftPeakHoldDb: number;
  rightPeakHoldDb: number;
  clipping: boolean;
}

export interface StereoMeterOptions {
  fftSize?: 256 | 512 | 1024 | 2048 | 4096;
  peakHoldDecayDbPerSecond?: number;
  clippingThreshold?: number;
}

interface MeterChannel {
  analyser: AnalyserNode;
  buffer: Float32Array;
  peakHold: number;
}

function amplitudeToDb(value: number): number {
  if (value <= 0.000001) return -120;
  return 20 * Math.log10(value);
}

function measureChannel(buffer: Float32Array) {
  let peak = 0;
  let sumSquares = 0;

  for (const sample of buffer) {
    const absolute = Math.abs(sample);
    peak = Math.max(peak, absolute);
    sumSquares += sample * sample;
  }

  return {
    peak,
    rms: Math.sqrt(sumSquares / buffer.length),
  };
}

export class StereoMeterTap {
  private splitter: ChannelSplitterNode;
  private left: MeterChannel;
  private right: MeterChannel;
  private connectedSource?: AudioNode;
  private lastTime = 0;
  private disposed = false;

  private readonly decay: number;
  private readonly clippingThreshold: number;

  constructor(
    private readonly context: AudioContext,
    options: StereoMeterOptions = {},
    private readonly onReading?: (
      reading: StereoMeterReading,
    ) => void,
  ) {
    const fftSize = options.fftSize ?? 2048;

    this.decay = options.peakHoldDecayDbPerSecond ?? 18;
    this.clippingThreshold = options.clippingThreshold ?? 0.999;

    this.splitter = context.createChannelSplitter(2);

    this.left = this.createChannel(fftSize);
    this.right = this.createChannel(fftSize);
  }

  attach(source: AudioNode): void {
    this.assertActive();
    this.detach();

    source.connect(this.splitter);
    this.splitter.connect(this.left.analyser, 0, 0);
    this.splitter.connect(this.right.analyser, 1, 0);

    this.connectedSource = source;
    this.lastTime = this.context.currentTime;
  }

  read(): StereoMeterReading {
    this.assertActive();

    this.left.analyser.getFloatTimeDomainData(
      this.left.buffer,
    );

    this.right.analyser.getFloatTimeDomainData(
      this.right.buffer,
    );

    const left = measureChannel(this.left.buffer);
    const right = measureChannel(this.right.buffer);

    const now = this.context.currentTime;
    const delta = Math.max(0, now - this.lastTime);
    this.lastTime = now;

    const leftDb = amplitudeToDb(left.peak);
    const rightDb = amplitudeToDb(right.peak);

    this.left.peakHold = Math.max(
      leftDb,
      this.left.peakHold - this.decay * delta,
    );

    this.right.peakHold = Math.max(
      rightDb,
      this.right.peakHold - this.decay * delta,
    );

    return {
      leftPeakDb: leftDb,
      rightPeakDb: rightDb,
      leftRmsDb: amplitudeToDb(left.rms),
      rightRmsDb: amplitudeToDb(right.rms),
      leftPeakHoldDb: this.left.peakHold,
      rightPeakHoldDb: this.right.peakHold,
      clipping:
        left.peak >= this.clippingThreshold ||
        right.peak >= this.clippingThreshold,
    };
  }

  resetPeakHold(): void {
    this.left.peakHold = -120;
    this.right.peakHold = -120;
  }

  detach(): void {
    if (!this.connectedSource) return;

    this.connectedSource.disconnect(this.splitter);
    this.splitter.disconnect();

    this.connectedSource = undefined;
  }

  dispose(): void {
    if (this.disposed) return;

    this.detach();
    this.left.analyser.disconnect();
    this.right.analyser.disconnect();

    this.disposed = true;
  }

  private createChannel(fftSize: number): MeterChannel {
    const analyser = this.context.createAnalyser();

    analyser.fftSize = fftSize;
    analyser.smoothingTimeConstant = 0;

    return {
      analyser,
      buffer: new Float32Array(analyser.fftSize),
      peakHold: -120,
    };
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Stereo meter has been disposed");
    }
  }
}
