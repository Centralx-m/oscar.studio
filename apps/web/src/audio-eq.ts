import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioEQ implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;

  readonly low: BiquadFilterNode;
  readonly lowMid: BiquadFilterNode;
  readonly highMid: BiquadFilterNode;
  readonly high: BiquadFilterNode;

  enabled = true;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();

    this.low = this.createFilter("lowshelf", 100);
    this.lowMid = this.createFilter("peaking", 400);
    this.highMid = this.createFilter("peaking", 2500);
    this.high = this.createFilter("highshelf", 10000);

    this.input.connect(this.low);
    this.low.connect(this.lowMid);
    this.lowMid.connect(this.highMid);
    this.highMid.connect(this.high);
    this.high.connect(this.output);
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("EQ parameters must be numeric.");
    }

    const settings: Record<string, BiquadFilterNode> = {
      lowFrequency: this.low,
      lowMidFrequency: this.lowMid,
      highMidFrequency: this.highMid,
      highFrequency: this.high,
    };

    if (settings[parameter]) {
      settings[parameter].frequency.setTargetAtTime(
        validateNumber(value, 20, 20000, parameter),
        this.context.currentTime,
        0.01,
      );
      return;
    }

    const gains: Record<string, BiquadFilterNode> = {
      lowGain: this.low,
      lowMidGain: this.lowMid,
      highMidGain: this.highMid,
      highGain: this.high,
    };

    if (gains[parameter]) {
      gains[parameter].gain.setTargetAtTime(
        validateNumber(value, -24, 24, parameter),
        this.context.currentTime,
        0.01,
      );
      return;
    }

    throw new Error(`Unknown EQ parameter: ${parameter}`);
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "lowFrequency", value: this.low.frequency.value, min: 20, max: 500 },
      { id: "lowGain", value: this.low.gain.value, min: -24, max: 24, unit: "dB" },
      { id: "lowMidFrequency", value: this.lowMid.frequency.value, min: 20, max: 20000 },
      { id: "lowMidGain", value: this.lowMid.gain.value, min: -24, max: 24, unit: "dB" },
      { id: "highMidFrequency", value: this.highMid.frequency.value, min: 20, max: 20000 },
      { id: "highMidGain", value: this.highMid.gain.value, min: -24, max: 24, unit: "dB" },
      { id: "highFrequency", value: this.high.frequency.value, min: 1000, max: 20000 },
      { id: "highGain", value: this.high.gain.value, min: -24, max: 24, unit: "dB" },
    ];
  }

  dispose(): void {
    this.input.disconnect();
    this.low.disconnect();
    this.lowMid.disconnect();
    this.highMid.disconnect();
    this.high.disconnect();
    this.output.disconnect();
  }

  private createFilter(
    type: BiquadFilterType,
    frequency: number,
  ): BiquadFilterNode {
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.707;
    return filter;
  }
}
