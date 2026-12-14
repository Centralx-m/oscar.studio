// apps/web/src/mixer-dsp-registry.ts //

import { MixerChannelDSP } from "./mixer-channel-dsp";
import { MixerMasterDSP } from "./mixer-master-dsp";

import type { ChannelDSPConfig } from "./mixer-dsp-contracts";

export class MixerDSPRegistry {
  readonly master: MixerMasterDSP;

  private channels = new Map<string, MixerChannelDSP>();
  private context: AudioContext;
  private disposed = false;

  constructor(context: AudioContext) {
    this.context = context;
    this.master = new MixerMasterDSP(context);
    this.master.output.connect(context.destination);
  }

  createChannel(config: ChannelDSPConfig): MixerChannelDSP {
    this.assertActive();

    if (this.channels.has(config.id)) {
      throw new Error(`Channel already exists: ${config.id}`);
    }

    const channel = new MixerChannelDSP(
      this.context,
      config.id,
      config,
    );

    channel.output.connect(this.master.input);
    this.channels.set(config.id, channel);

    return channel;
  }

  getChannel(id: string): MixerChannelDSP | undefined {
    return this.channels.get(id);
  }

  removeChannel(id: string): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    channel.output.disconnect(this.master.input);
    channel.dispose();
    this.channels.delete(id);
  }

  getChannelIds(): string[] {
    return [...this.channels.keys()];
  }

  dispose(): void {
    if (this.disposed) return;

    for (const id of this.channels.keys()) {
      this.removeChannel(id);
    }

    this.master.output.disconnect(this.context.destination);
    this.master.dispose();

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Mixer DSP registry has been disposed");
    }
  }
}
