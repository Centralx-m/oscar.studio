
import type {
  MixerChannelConfig,
  MixerChannelState,
  MixerSendConfig,
} from "./mixer-types";

import { MixerFader } from "./mixer-fader";
import { MixerPan } from "./mixer-pan";

export class MixerChannel {
  readonly id: string;

  private name: string;
  private readonly kind: MixerChannelConfig["kind"];
  private readonly fader = new MixerFader();
  private readonly panControl = new MixerPan();

  private muted = false;
  private solo = false;
  private soloSafe = false;
  private bypassed = false;

  private output: MixerChannelConfig["output"];
  private sends: MixerSendConfig[] = [];

  private peakDbfs = Number.NEGATIVE_INFINITY;
  private rmsDbfs = Number.NEGATIVE_INFINITY;

  constructor(config: MixerChannelConfig) {
    if (!config.id.trim()) {
      throw new Error("Channel ID is required.");
    }

    this.id = config.id;
    this.name = config.name;
    this.kind = config.kind;

    this.fader.setGain(config.gain);
    this.panControl.setPosition(config.pan);

    this.muted = config.muted;
    this.solo = config.solo;
    this.soloSafe = config.soloSafe;
    this.bypassed = config.bypassed;

    this.output = { ...config.output };
    this.sends = config.sends.map((send) => ({ ...send }));
  }

  setName(name: string): void {
    if (!name.trim()) {
      throw new Error("Channel name cannot be empty.");
    }

    this.name = name;
  }

  setGain(gain: number): void {
    this.fader.setGain(gain);
  }

  setGainDb(db: number): void {
    this.fader.setDb(db);
  }

  setPan(position: number): void {
    this.panControl.setPosition(position);
  }

  setMute(muted: boolean): void {
    this.muted = muted;
  }

  setSolo(solo: boolean): void {
    this.solo = solo;
  }

  setSoloSafe(soloSafe: boolean): void {
    this.soloSafe = soloSafe;
  }

  setBypassed(bypassed: boolean): void {
    this.bypassed = bypassed;
  }

  setOutput(output: MixerChannelConfig["output"]): void {
    this.output = { ...output };
  }

  addSend(send: MixerSendConfig): void {
    if (this.sends.some((item) => item.id === send.id)) {
      throw new Error(`Send "${send.id}" already exists.`);
    }

    this.sends.push({ ...send });
  }

  updateSend(
    sendId: string,
    changes: Partial<Omit<MixerSendConfig, "id">>
  ): void {
    const send = this.sends.find((item) => item.id === sendId);

    if (!send) {
      throw new Error(`Send "${sendId}" not found.`);
    }

    Object.assign(send, changes);
  }

  removeSend(sendId: string): void {
    this.sends = this.sends.filter(
      (send) => send.id !== sendId
    );
  }

  updateMeter(peakDbfs: number, rmsDbfs: number): void {
    if (
      Number.isNaN(peakDbfs) ||
      Number.isNaN(rmsDbfs)
    ) {
      throw new RangeError("Invalid meter readings.");
    }

    this.peakDbfs = peakDbfs;
    this.rmsDbfs = rmsDbfs;
  }

  getConfig(): MixerChannelConfig {
    return {
      id: this.id,
      name: this.name,
      kind: this.kind,
      gain: this.fader.getGain(),
      pan: this.panControl.getPosition(),
      muted: this.muted,
      solo: this.solo,
      soloSafe: this.soloSafe,
      bypassed: this.bypassed,
      output: { ...this.output },
      sends: this.sends.map((send) => ({ ...send })),
    };
  }

  getState(
    audible: boolean
  ): MixerChannelState {
    const config = this.getConfig();

    return {
      ...config,
      effectiveGain: audible ? config.gain : 0,
      audible,
      peakDbfs: this.peakDbfs,
      rmsDbfs: this.rmsDbfs,
    };
  }
}
