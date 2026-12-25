import { AudioEffect, EffectParameter, EffectParameterValue, validateNumber } from "./audio-effect-types";

export class AudioSaturator implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly shaper: WaveShaperNode;
  readonly preGain: GainNode;
  readonly postGain: GainNode;
  readonly dryGain: GainNode;
  enabled = true;
  private drive = 4;
  private mix = 0.25;

  constructor(private readonly context: AudioContext, readonly id: string) {
    this.input = context.createGain();
    this.output = context.createGain();
    this.preGain = context.createGain();
    this.shaper = context.createWaveShaper();
    this.postGain = context.createGain();
    this.dryGain = context.createGain();
    this.shaper.oversample = "4x";
    this.input.connect(this.dryGain);
    this.dryGain.connect(this.output);
    this.input.connect(this.preGain);
    this.preGain.connect(this.shaper);
    this.shaper.connect(this.postGain);
    this.postGain.connect(this.output);
    this.applyCurve();
    this.updateMix();
  }

  setParameter(parameter: string, value: EffectParameterValue): void {
    if (typeof value !== "number") throw new TypeError("Saturator parameters must be numeric.");
    if (parameter === "drive") {
      this.drive = validateNumber(value, 0, 24, parameter);
      this.applyCurve();
      return;
    }
    if (parameter === "mix") {
      this.mix = validateNumber(value, 0, 1, parameter);
      this.updateMix();
      return;
    }
    throw new Error(`Unknown saturator parameter: ${parameter}`);
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "drive", value: this.drive, min: 0, max: 24, unit: "dB" },
      { id: "mix", value: this.mix, min: 0, max: 1, unit: "%" },
    ];
  }

  dispose(): void {
    this.input.disconnect(); this.preGain.disconnect(); this.shaper.disconnect();
    this.postGain.disconnect(); this.dryGain.disconnect(); this.output.disconnect();
  }

  private applyCurve(): void {
    const amount = Math.pow(10, this.drive / 20);
    const samples = 2048;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    this.shaper.curve = curve;
    this.preGain.gain.setTargetAtTime(amount, this.context.currentTime, 0.01);
  }

  private updateMix(): void {
    this.dryGain.gain.setTargetAtTime(1 - this.mix, this.context.currentTime, 0.01);
    this.postGain.gain.setTargetAtTime(this.mix, this.context.currentTime, 0.01);
  }
}
