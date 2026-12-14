import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioCompressor implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly compressor: DynamicsCompressorNode;

  enabled = true;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();
    this.compressor = context.createDynamicsCompressor();

    this.input.connect(this.compressor);
    this.compressor.connect(this.output);

    this.compressor.threshold.value = -18;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.01;
    this.compressor.release.value = 0.2;
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("Compressor parameters must be numeric.");
    }

    const parameters: Record<
      string,
      { param: AudioParam; min: number; max: number }
    > = {
      threshold: { param: this.compressor.threshold, min: -100, max: 0 },
      knee: { param: this.compressor.knee, min: 0, max: 40 },
      ratio: { param: this.compressor.ratio, min: 1, max: 20 },
      attack: { param: this.compressor.attack, min: 0, max: 1 },
      release: { param: this.compressor.release, min: 0, max: 1 },
    };

    const setting = parameters[parameter];

    if (!setting) {
      throw new Error(`Unknown compressor parameter: ${parameter}`);
    }

    setting.param.setTargetAtTime(
      validateNumber(value, setting.min, setting.max, parameter),
      this.context.currentTime,
      0.01,
    );
  }

  getReductionDb(): number {
    return this.compressor.reduction;
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "threshold", value: this.compressor.threshold.value, min: -100, max: 0, unit: "dB" },
      { id: "knee", value: this.compressor.knee.value, min: 0, max: 40, unit: "dB" },
      { id: "ratio", value: this.compressor.ratio.value, min: 1, max: 20 },
      { id: "attack", value: this.compressor.attack.value, min: 0, max: 1, unit: "s" },
      { id: "release", value: this.compressor.release.value, min: 0, max: 1, unit: "s" },
    ];
  }

  dispose(): void {
    this.input.disconnect();
    this.compressor.disconnect();
    this.output.disconnect();
  }
}
