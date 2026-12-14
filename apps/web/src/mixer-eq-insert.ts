// apps/web/src/mixer-eq-insert.ts //

import { MixerEQDSP } from "./mixer-eq-dsp";
import type { MixerInsertRack } from "./mixer-insert-rack";

export class MixerEQInsert {
  readonly processor: MixerEQDSP;

  constructor(
    context: AudioContext,
    private readonly rack: MixerInsertRack,
    readonly id: string,
  ) {
    this.processor = new MixerEQDSP(context);

    rack.add({
      id,
      input: this.processor.input,
      output: this.processor.output,
      enabled: true,
    });
  }

  setBandGain(index: number, gainDb: number): void {
    this.processor.setBand(index, gainDb);
  }

  setBandFrequency(index: number, frequency: number): void {
    this.processor.setFrequency(index, frequency);
  }

  setBandQ(index: number, q: number): void {
    this.processor.setQ(index, q);
  }

  setEnabled(enabled: boolean): void {
    this.rack.setEnabled(this.id, enabled);
  }

  dispose(): void {
    this.rack.remove(this.id);
    this.processor.dispose();
  }
}
