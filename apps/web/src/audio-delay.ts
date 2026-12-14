import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioDelay implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;

  readonly delay: DelayNode;
  readonly feedback: GainNode;
  readonly wet: GainNode;
  readonly dry: GainNode;

  enabled = true;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();

    this.delay = context.createDelay(5);
    this.feedback = context.createGain();
    this.wet = context.createGain();
    this.dry = context.createGain();

    this.delay.delayTime.value = 0.35;
    this.feedback.gain.value = 0.3;
    this.wet.gain.value = 0.3;
    this.dry.gain.value = 0.7;

    this.input.connect(this.dry);
    this.dry.connect(this.output);

    this.input.connect(this.delay);
    this.delay.connect(this.feedback);
    this.feedback.connect(this.delay);

    this.delay.connect(this.wet);
    this.wet.connect(this.output);
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("Delay parameters must be numeric.");
    }

    const settings: Record<string, {
      param: AudioParam;
      min: number;
      max: number;
    }> = {
      time: {
        param: this.delay.delayTime,
        min: 0,
        max: 5,
      },
      feedback: {
        param: this.feedback.gain,
        min: 0,
        max: 0.95,
      },
      wet: {
        param: this.wet.gain,
        min: 0,
        max: 1,
      },
      dry: {
        param: this.dry.gain,
        min: 0,
        max: 1,
      },
    };

    const setting = settings[parameter];

    if (!setting) {
      throw new Error(`Unknown delay parameter: ${parameter}`);
    }

    setting.param.setTargetAtTime(
      validateNumber(value, setting.min, setting.max, parameter),
      this.context.currentTime,
      0.01,
    );
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "time", value: this.delay.delayTime.value, min: 0, max: 5, unit: "s" },
      { id: "feedback", value: this.feedback.gain.value, min: 0, max: 0.95 },
      { id: "wet", value: this.wet.gain.value, min: 0, max: 1 },
      { id: "dry", value: this.dry.gain.value, min: 0, max: 1 },
    ];
  }

  dispose(): void {
    this.input.disconnect();
    this.delay.disconnect();
    this.feedback.disconnect();
    this.wet.disconnect();
    this.dry.disconnect();
    this.output.disconnect();
  }
      }
