import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioReverb implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;

  readonly convolver: ConvolverNode;
  readonly dry: GainNode;
  readonly wet: GainNode;

  enabled = true;

  private readonly context: AudioContext;
  private decaySeconds = 2.5;
  private damping = 2;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();
    this.convolver = context.createConvolver();

    this.dry = context.createGain();
    this.wet = context.createGain();

    this.dry.gain.value = 0.7;
    this.wet.gain.value = 0.3;

    this.input.connect(this.dry);
    this.dry.connect(this.output);

    this.input.connect(this.convolver);
    this.convolver.connect(this.wet);
    this.wet.connect(this.output);

    this.generateImpulse();
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("Reverb parameters must be numeric.");
    }

    switch (parameter) {
      case "wet":
        this.wet.gain.setTargetAtTime(
          validateNumber(value, 0, 1, parameter),
          this.context.currentTime,
          0.01,
        );
        break;

      case "dry":
        this.dry.gain.setTargetAtTime(
          validateNumber(value, 0, 1, parameter),
          this.context.currentTime,
          0.01,
        );
        break;

      case "decay":
        this.decaySeconds = validateNumber(value, 0.1, 10, parameter);
        this.generateImpulse();
        break;

      case "damping":
        this.damping = validateNumber(value, 0, 10, parameter);
        this.generateImpulse();
        break;

      default:
        throw new Error(`Unknown reverb parameter: ${parameter}`);
    }
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "wet", value: this.wet.gain.value, min: 0, max: 1 },
      { id: "dry", value: this.dry.gain.value, min: 0, max: 1 },
      { id: "decay", value: this.decaySeconds, min: 0.1, max: 10, unit: "s" },
      { id: "damping", value: this.damping, min: 0, max: 10 },
    ];
  }

  dispose(): void {
    this.input.disconnect();
    this.convolver.disconnect();
    this.dry.disconnect();
    this.wet.disconnect();
    this.output.disconnect();
  }

  private generateImpulse(): void {
    const sampleRate = this.context.sampleRate;
    const length = Math.floor(sampleRate * this.decaySeconds);

    const impulse = this.context.createBuffer(
      2,
      length,
      sampleRate,
    );

    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);

      for (let i = 0; i < length; i++) {
        const time = i / length;
        const decay = Math.pow(1 - time, this.damping);

        data[i] = (
          Math.random() * 2 - 1
        ) * decay;
      }
    }

    this.convolver.buffer = impulse;
  }
    }
