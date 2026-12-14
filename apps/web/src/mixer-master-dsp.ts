// apps/web/src/mixer-master-dsp.ts //

import {
  clampDb,
  dbToLinear,
} from "./mixer-dsp-contracts";

import type { MasterDSPPort } from "./mixer-dsp-contracts";

export class MixerMasterDSP implements MasterDSPPort {
  readonly input: GainNode;
  readonly output: GainNode;

  private fader: GainNode;
  private mute: GainNode;
  private disposed = false;

  constructor(private readonly context: AudioContext) {
    this.input = context.createGain();
    this.fader = context.createGain();
    this.mute = context.createGain();
    this.output = context.createGain();

    this.input.connect(this.fader);
    this.fader.connect(this.mute);
    this.mute.connect(this.output);

    this.setFaderDb(0);
    this.setMuted(false);
  }

  setFaderDb(value: number): void {
    this.assertActive();
    this.fader.gain.setTargetAtTime(
      dbToLinear(clampDb(value)),
      this.context.currentTime,
      0.015,
    );
  }

  setMuted(value: boolean): void {
    this.assertActive();
    this.mute.gain.setTargetAtTime(
      value ? 0 : 1,
      this.context.currentTime,
      0.005,
    );
  }

  dispose(): void {
    if (this.disposed) return;

    this.input.disconnect();
    this.fader.disconnect();
    this.mute.disconnect();
    this.output.disconnect();

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Master DSP has been disposed");
    }
  }
}
