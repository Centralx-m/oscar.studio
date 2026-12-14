// apps/web/src/mixer-channel-output-bridge.ts //

import { MixerInsertRack } from "./mixer-insert-rack";

export class MixerChannelOutputBridge {
  readonly rack: MixerInsertRack;
  readonly soloGate: GainNode;

  private disposed = false;

  constructor(
    context: AudioContext,
    private readonly channelOutput: AudioNode,
    private readonly masterInput: AudioNode,
  ) {
    this.rack = new MixerInsertRack(context);
    this.soloGate = context.createGain();

    // Replace the registry's direct channel-to-master connection.
    this.channelOutput.disconnect(this.masterInput);

    this.channelOutput.connect(this.rack.input);
    this.rack.output.connect(this.soloGate);
    this.soloGate.connect(this.masterInput);

    this.soloGate.gain.value = 1;
  }

  setSoloAudible(audible: boolean): void {
    this.assertActive();

    this.soloGate.gain.setTargetAtTime(
      audible ? 1 : 0,
      this.soloGate.context.currentTime,
      0.005,
    );
  }

  dispose(): void {
    if (this.disposed) return;

    this.channelOutput.disconnect(this.rack.input);
    this.rack.output.disconnect(this.soloGate);
    this.soloGate.disconnect(this.masterInput);

    this.rack.dispose();
    this.soloGate.disconnect();

    // Restore the original direct routing.
    this.channelOutput.connect(this.masterInput);

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Channel output bridge has been disposed");
    }
  }
}
