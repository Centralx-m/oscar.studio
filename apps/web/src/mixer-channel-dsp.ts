// apps/web/src/mixer-channel-dsp.ts //

import {
  clampDb,
  clampPan,
  dbToLinear,
} from "./mixer-dsp-contracts";

import type {
  ChannelDSPConfig,
  ChannelDSPPort,
  SendDSPConfig,
} from "./mixer-dsp-contracts";

interface SendNodes {
  source: AudioNode;
  gain: GainNode;
  destination: AudioNode;
  levelDb: number;
  enabled: boolean;
}

export class MixerChannelDSP implements ChannelDSPPort {
  readonly input: GainNode;
  readonly output: GainNode;

  private trim: GainNode;
  private fader: GainNode;
  private panner: StereoPannerNode;
  private mute: GainNode;

  private insertNodes: AudioNode[] = [];
  private sends = new Map<string, SendNodes>();
  private disposed = false;

  constructor(
    private readonly context: AudioContext,
    readonly id: string,
    config: ChannelDSPConfig = { id },
  ) {
    this.input = context.createGain();
    this.trim = context.createGain();
    this.fader = context.createGain();
    this.panner = context.createStereoPanner();
    this.mute = context.createGain();
    this.output = context.createGain();

    this.input.connect(this.trim);
    this.trim.connect(this.fader);
    this.fader.connect(this.panner);
    this.panner.connect(this.mute);
    this.mute.connect(this.output);

    this.setInputTrimDb(config.inputTrimDb ?? 0);
    this.setFaderDb(config.faderDb ?? 0);
    this.setPan(config.pan ?? 0);
    this.setMuted(config.muted ?? false);
  }

  setInputTrimDb(value: number): void {
    this.assertActive();
    this.trim.gain.setTargetAtTime(
      dbToLinear(clampDb(value)),
      this.context.currentTime,
      0.015,
    );
  }

  setFaderDb(value: number): void {
    this.assertActive();
    this.fader.gain.setTargetAtTime(
      dbToLinear(clampDb(value)),
      this.context.currentTime,
      0.015,
    );
  }

  setPan(value: number): void {
    this.assertActive();
    this.panner.pan.setTargetAtTime(
      clampPan(value),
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

  connectInsert(node: AudioNode): void {
    this.assertActive();

    const previous = this.insertNodes.at(-1) ?? this.fader;
    const next = this.insertNodes.length
      ? this.insertNodes[this.insertNodes.length - 1]
      : this.fader;

    previous.disconnect();
    previous.connect(node);

    if (this.insertNodes.length) {
      this.insertNodes[this.insertNodes.length - 1].connect(node);
    }

    node.connect(this.panner);
    this.insertNodes.push(node);
  }

  clearInserts(): void {
    this.assertActive();

    for (const node of this.insertNodes) {
      node.disconnect();
    }

    this.fader.disconnect();
    this.fader.connect(this.panner);
    this.insertNodes = [];
  }

  addSend(config: SendDSPConfig): void {
    this.assertActive();

    if (this.sends.has(config.id)) {
      throw new Error(`Send already exists: ${config.id}`);
    }

    const source = config.preFader
      ? this.trim
      : this.panner;

    const gain = this.context.createGain();
    gain.gain.value = config.enabled
      ? dbToLinear(clampDb(config.levelDb))
      : 0;

    source.connect(gain);
    gain.connect(config.destination);

    this.sends.set(config.id, {
      source,
      gain,
      destination: config.destination,
      levelDb: config.levelDb,
      enabled: config.enabled,
    });
  }

  updateSend(
    sendId: string,
    levelDb: number,
    enabled: boolean,
  ): void {
    const send = this.sends.get(sendId);
    if (!send) throw new Error(`Unknown send: ${sendId}`);

    send.levelDb = clampDb(levelDb);
    send.enabled = enabled;

    send.gain.gain.setTargetAtTime(
      enabled ? dbToLinear(send.levelDb) : 0,
      this.context.currentTime,
      0.015,
    );
  }

  removeSend(sendId: string): void {
    const send = this.sends.get(sendId);
    if (!send) return;

    send.source.disconnect(send.gain);
    send.gain.disconnect(send.destination);
    this.sends.delete(sendId);
  }

  dispose(): void {
    if (this.disposed) return;

    for (const id of this.sends.keys()) {
      this.removeSend(id);
    }

    this.clearInserts();

    this.input.disconnect();
    this.trim.disconnect();
    this.fader.disconnect();
    this.panner.disconnect();
    this.mute.disconnect();
    this.output.disconnect();

    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error(`Channel ${this.id} has been disposed`);
    }
  }
}
