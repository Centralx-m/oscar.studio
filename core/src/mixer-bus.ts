
import type { MixerBusConfig } from "./mixer-types";
import { MixerFader } from "./mixer-fader";

export class MixerBus {
  readonly id: string;

  private name: string;
  private channelIds: string[];
  private output: MixerBusConfig["output"];
  private readonly fader = new MixerFader();

  private muted: boolean;
  private solo: boolean;

  constructor(config: MixerBusConfig) {
    if (!config.id.trim()) {
      throw new Error("Bus ID is required.");
    }

    this.id = config.id;
    this.name = config.name;
    this.channelIds = [...new Set(config.channelIds)];
    this.output = { ...config.output };

    this.fader.setGain(config.gain);

    this.muted = config.muted;
    this.solo = config.solo;
  }

  setName(name: string): void {
    if (!name.trim()) {
      throw new Error("Bus name cannot be empty.");
    }

    this.name = name;
  }

  setGain(gain: number): void {
    this.fader.setGain(gain);
  }

  setGainDb(db: number): void {
    this.fader.setDb(db);
  }

  setMute(muted: boolean): void {
    this.muted = muted;
  }

  setSolo(solo: boolean): void {
    this.solo = solo;
  }

  setOutput(output: MixerBusConfig["output"]): void {
    this.output = { ...output };
  }

  addChannel(channelId: string): void {
    if (!this.channelIds.includes(channelId)) {
      this.channelIds.push(channelId);
    }
  }

  removeChannel(channelId: string): void {
    this.channelIds = this.channelIds.filter(
      (id) => id !== channelId
    );
  }

  getConfig(): MixerBusConfig {
    return {
      id: this.id,
      name: this.name,
      channelIds: [...this.channelIds],
      output: { ...this.output },
      gain: this.fader.getGain(),
      muted: this.muted,
      solo: this.solo,
    };
  }
}
