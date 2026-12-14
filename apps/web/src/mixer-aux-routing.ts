// apps/web/src/mixer-aux-routing.ts //

import type { MixerChannelDSP } from "./mixer-channel-dsp";

import {
  clampDb,
  dbToLinear,
} from "./mixer-dsp-contracts";

interface AuxSendRecord {
  channel: MixerChannelDSP;
  sendId: string;
}

export class MixerAuxBus {
  readonly input: GainNode;
  readonly output: GainNode;

  private sends = new Map<string, AuxSendRecord>();
  private disposed = false;

  constructor(
    private readonly context: AudioContext,
    readonly id: string,
    destination: AudioNode,
  ) {
    this.input = context.createGain();
    this.output = context.createGain();

    this.input.connect(this.output);
    this.output.connect(destination);
  }

  addChannelSend(
    channel: MixerChannelDSP,
    levelDb = -12,
    preFader = false,
  ): string {
    this.assertActive();

    const sendId = `${this.id}:${channel.id}`;

    if (this.sends.has(sendId)) {
      throw new Error(`Send already exists: ${sendId}`);
    }

    channel.addSend({
      id: sendId,
      destination: this.input,
      levelDb: clampDb(levelDb),
      enabled: true,
      preFader,
    });

    this.sends.set(sendId, {
      channel,
      sendId,
    });

    return sendId;
  }

  updateSend(
    channelId: string,
    levelDb: number,
    enabled: boolean,
  ): void {
    this.assertActive();

    const sendId = `${this.id}:${channelId}`;
    const record = this.sends.get(sendId);

    if (!record) {
      throw new Error(`Unknown auxiliary send: ${sendId}`);
    }

    record.channel.updateSend(
      record.sendId,
      clampDb(levelDb),
      enabled,
    );
  }

  removeChannelSend(channelId: string): void {
    const sendId = `${this.id}:${channelId}`;
    const record = this.sends.get(sendId);

    if (!record) return;

    record.channel.removeSend(record.sendId);
    this.sends.delete(sendId);
  }

  setReturnGainDb(value: number): void {
    this.assertActive();

    this.output.gain.setTargetAtTime(
      dbToLinear(clampDb(value)),
      this.context.currentTime,
      0.015,
    );
  }

  getSendChannelIds(): string[] {
    return [...this.sends.values()].map(
      (record) => record.channel.id,
    );
  }

  dispose(): void {
    if (this.disposed) return;

    for (const channelId of this.getSendChannelIds()) {
      this.removeChannelSend(channelId);
    }

    this.input.disconnect();
    this.output.disconnect();

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error(`Aux bus ${this.id} has been disposed`);
    }
  }
}
