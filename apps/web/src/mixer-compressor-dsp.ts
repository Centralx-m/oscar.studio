// apps/web/src/mixer-compressor-dsp.ts //

import type {
  CompressorDSPConfig,
} from "./mixer-dsp-contracts";

const DEFAULT_CONFIG: CompressorDSPConfig = {
  thresholdDb: -18,
  ratio: 3,
  attackSeconds: 0.01,
  releaseSeconds: 0.15,
  kneeDb: 6,
};

export class MixerCompressorDSP {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly compressor: DynamicsCompressorNode;

  constructor(private readonly context: AudioContext) {
    this.input = context.createGain();
    this.compressor = context.createDynamicsCompressor();
    this.output = context.createGain();

    this.input.connect(this.compressor);
    this.compressor.connect(this.output);

    this.update(DEFAULT_CONFIG);
  }

  update(config: Partial<CompressorDSPConfig>): void {
    const threshold = config.thresholdDb ?? DEFAULT_CONFIG.thresholdDb;
    const ratio = config.ratio ?? DEFAULT_CONFIG.ratio;
    const attack = config.attackSeconds ?? DEFAULT_CONFIG.attackSeconds;
    const release = config.releaseSeconds ?? DEFAULT_CONFIG.releaseSeconds;
    const knee = config.kneeDb ?? DEFAULT_CONFIG.kneeDb;

    const now = this.context.currentTime;

    this.compressor.threshold.setTargetAtTime(
      Math.max(-100, Math.min(0, threshold)),
      now,
      0.015,
    );

    this.compressor.ratio.setTargetAtTime(
      Math.max(1, Math.min(20, ratio)),
      now,
      0.015,
    );

    this.compressor.attack.setTargetAtTime(
      Math.max(0, Math.min(1, attack)),
      now,
      0.015,
    );

    this.compressor.release.setTargetAtTime(
      Math.max(0, Math.min(1, release)),
      now,
      0.015,
    );

    this.compressor.knee.setTargetAtTime(
      Math.max(0, Math.min(40, knee)),
      now,
      0.015,
    );
  }

  getGainReductionDb(): number {
    return this.compressor.reduction;
  }

  dispose(): void {
    this.input.disconnect();
    this.compressor.disconnect();
    this.output.disconnect();
  }
}
