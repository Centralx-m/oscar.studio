import { AudioEffect, EffectParameter, EffectParameterValue, validateNumber } from "./audio-effect-types";

/** Broadband de-esser using a dynamically compressed sibilance band. */
export class AudioDeEsser implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;
  private readonly body: BiquadFilterNode;
  private readonly sibilance: BiquadFilterNode;
  private readonly compressor: DynamicsCompressorNode;
  private readonly sibilanceGain: GainNode;
  enabled = true;
  private frequency = 6200;
  private threshold = -28;
  private amount = 0.65;

  constructor(private readonly context: AudioContext, readonly id: string) {
    this.input = context.createGain();
    this.output = context.createGain();
    this.body = context.createBiquadFilter();
    this.body.type = "lowpass";
    this.body.frequency.value = 4800;
    this.sibilance = context.createBiquadFilter();
    this.sibilance.type = "bandpass";
    this.sibilance.frequency.value = this.frequency;
    this.sibilance.Q.value = 0.8;
    this.compressor = context.createDynamicsCompressor();
    this.compressor.threshold.value = this.threshold;
    this.compressor.knee.value = 6;
    this.compressor.ratio.value = 5;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.08;
    this.sibilanceGain = context.createGain();
    this.sibilanceGain.gain.value = this.amount;
    this.input.connect(this.body);
    this.body.connect(this.output);
    this.input.connect(this.sibilance);
    this.sibilance.connect(this.compressor);
    this.compressor.connect(this.sibilanceGain);
    this.sibilanceGain.connect(this.output);
  }

  setParameter(parameter: string, value: EffectParameterValue): void {
    if (typeof value !== "number") throw new TypeError("De-esser parameters must be numeric.");
    switch (parameter) {
      case "frequency":
        this.frequency = validateNumber(value, 2000, 12000, parameter);
        this.sibilance.frequency.setTargetAtTime(this.frequency, this.context.currentTime, 0.01);
        break;
      case "threshold":
        this.threshold = validateNumber(value, -60, 0, parameter);
        this.compressor.threshold.setTargetAtTime(this.threshold, this.context.currentTime, 0.01);
        break;
      case "amount":
        this.amount = validateNumber(value, 0, 1, parameter);
        this.sibilanceGain.gain.setTargetAtTime(this.amount, this.context.currentTime, 0.01);
        break;
      default:
        throw new Error(`Unknown de-esser parameter: ${parameter}`);
    }
  }

  getParameters(): EffectParameter[] {
    return [
      { id: "frequency", value: this.frequency, min: 2000, max: 12000, unit: "Hz" },
      { id: "threshold", value: this.threshold, min: -60, max: 0, unit: "dB" },
      { id: "amount", value: this.amount, min: 0, max: 1 },
    ];
  }

  getReductionDb(): number { return this.compressor.reduction; }

  dispose(): void {
    this.input.disconnect(); this.body.disconnect(); this.sibilance.disconnect();
    this.compressor.disconnect(); this.sibilanceGain.disconnect(); this.output.disconnect();
  }
}
