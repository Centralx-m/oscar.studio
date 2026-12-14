// apps/web/src/mixer-compressor-insert.ts //

import { MixerCompressorDSP } from "./mixer-compressor-dsp";
import type { CompressorDSPConfig } from "./mixer-dsp-contracts";
import type { MixerInsertRack } from "./mixer-insert-rack";

export class MixerCompressorInsert {
  readonly processor: MixerCompressorDSP;

  constructor(
    context: AudioContext,
    private readonly rack: MixerInsertRack,
    readonly id: string,
  ) {
    this.processor = new MixerCompressorDSP(context);

    rack.add({
      id,
      input: this.processor.input,
      output: this.processor.output,
      enabled: true,
    });
  }

  update(config: Partial<CompressorDSPConfig>): void {
    this.processor.update(config);
  }

  getGainReductionDb(): number {
    return this.processor.getGainReductionDb();
  }

  setEnabled(enabled: boolean): void {
    this.rack.setEnabled(this.id, enabled);
  }

  dispose(): void {
    this.rack.remove(this.id);
    this.processor.dispose();
  }
}
