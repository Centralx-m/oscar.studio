import { MixerController } from "./mixer-controller";
import { MixerAudioGraph } from "./mixer-audio-graph";

export class MixerAudioAdapter {
  constructor(
    private readonly mixer: MixerController,
    private readonly graph: MixerAudioGraph,
  ) {}

  attachSource(
    channelId: string,
    source: AudioNode,
  ): void {
    const channel = this.graph.getChannel(channelId);

    if (!channel) {
      throw new Error(`Audio channel not found: ${channelId}`);
    }

    channel.attachSource(source);
  }

  syncChannel(
    channelId: string,
    settings: {
      gainDb?: number;
      pan?: number;
      muted?: boolean;
    },
  ): void {
    const channel = this.graph.getChannel(channelId);

    if (!channel) {
      throw new Error(`Audio channel not found: ${channelId}`);
    }

    if (settings.gainDb !== undefined) {
      channel.setFaderDb(settings.gainDb);
    }

    if (settings.pan !== undefined) {
      channel.setPan(settings.pan);
    }

    if (settings.muted !== undefined) {
      channel.setMuted(settings.muted);
    }
  }

  syncMaster(
    gainDb: number,
    muted: boolean,
  ): void {
    this.graph.master.setGainDb(gainDb);
    this.graph.master.setMuted(muted);
  }

  getControlModel(): MixerController {
    return this.mixer;
  }
}
