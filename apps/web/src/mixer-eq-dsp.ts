// apps/web/src/mixer-eq-dsp.ts //

import type { EQBandConfig } from "./mixer-dsp-contracts";

const DEFAULT_BANDS: EQBandConfig[] = [
  { frequency: 80, gainDb: 0, q: 0.707, type: "lowshelf" },
  { frequency: 350, gainDb: 0, q: 1, type: "peaking" },
  { frequency: 3500, gainDb: 0, q: 1, type: "peaking" },
  { frequency: 12000, gainDb: 0, q: 0.707, type: "highshelf" },
];

export class MixerEQDSP {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly filters: BiquadFilterNode[];

  constructor(private readonly context: AudioContext) {
    this.input = context.createGain();
    this.output = context.createGain();

    this.filters = DEFAULT_BANDS.map((band) => {
      const filter = context.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.frequency;
      filter.Q.value = band.q ?? 1;
      filter.gain.value = band.gainDb;
      return filter;
    });

    this.rebuildConnections();
  }

  setBand(index: number, gainDb: number): void {
    const filter = this.filters[index];
    if (!filter) throw new Error(`Invalid EQ band: ${index}`);

    const safeGain = Math.max(-24, Math.min(24, gainDb));

    filter.gain.setTargetAtTime(
      safeGain,
      this.context.currentTime,
      0.02,
    );
  }

  setFrequency(index: number, frequency: number): void {
    const filter = this.filters[index];
    if (!filter) throw new Error(`Invalid EQ band: ${index}`);

    filter.frequency.setTargetAtTime(
      Math.max(20, Math.min(20000, frequency)),
      this.context.currentTime,
      0.02,
    );
  }

  setQ(index: number, q: number): void {
    const filter = this.filters[index];
    if (!filter) throw new Error(`Invalid EQ band: ${index}`);

    filter.Q.setTargetAtTime(
      Math.max(0.1, Math.min(18, q)),
      this.context.currentTime,
      0.02,
    );
  }

  dispose(): void {
    this.input.disconnect();
    this.filters.forEach((filter) => filter.disconnect());
    this.output.disconnect();
  }

  private rebuildConnections(): void {
    let previous: AudioNode = this.input;

    for (const filter of this.filters) {
      previous.connect(filter);
      previous = filter;
    }

    previous.connect(this.output);
  }
}
