import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioLimiter implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly limiter: DynamicsCompressorNode;

  enabled = true;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();
    this.limiter = context.createDynamicsCompressor();

    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.001;
    this.limiter.release.value = 0.08;

    this.input.connect(this.limiter);
    this.limiter.connect(this.output);
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("Limiter parameters must be numeric.");
    }

    const params: Record<string, AudioParam> = {
      threshold: this.limiter.threshold,
      release: this.limiter.release,
      attack: this.limiter.attack,
    };

    const param = params[parameter];

    if (!param) {
      throw new Error(`Unknown limiter parameter: ${parameter}`);
    }

    const limits = parameter === "threshold"
      ? [-24, 0]
      : parameter === "attack"
        ? [0.0001, 0.1]
        : [0.01, 1];

    param.setTargetAtTime(
      validateNumber(value, limits[0], limits[1], parameter),
      this.context.currentTime,
      0.01,
    );
  }

  getReductionDb(): number {
    return this.limiter.reduction;
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "threshold", value: this.limiter.threshold.value, min: -24, max: 0, unit: "dB" },
      { id: "attack", value: this.limiter.attack.value, min: 0.0001, max: 0.1, unit: "s" },
      { id: "release", value: this.limiter.release.value, min: 0.01, max: 1, unit: "s" },
    ];
  }

  dispose(): void {
    this.input.disconnect();
    this.limiter.disconnect();
    this.output.disconnect();
  }
    }
