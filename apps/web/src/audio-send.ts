import { dbToLinear } from "./mixer-audio-types";

export class AudioSend {
  readonly gainNode: GainNode;

  private readonly context: AudioContext;
  private source?: AudioNode;
  private destination?: AudioNode;
  private enabled = true;

  constructor(
    context: AudioContext,
    readonly id: string,
    readonly preFader = false,
  ) {
    this.context = context;
    this.gainNode = context.createGain();
    this.gainNode.gain.value = 1;
  }

  connect(
    source: AudioNode,
    destination: AudioNode,
  ): void {
    this.disconnect();

    this.source = source;
    this.destination = destination;

    source.connect(this.gainNode);
    this.gainNode.connect(destination);
  }

  setLevelDb(db: number): void {
    this.gainNode.gain.setTargetAtTime(
      this.enabled ? dbToLinear(db) : 0,
      this.context.currentTime,
      0.01,
    );
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    this.gainNode.gain.setTargetAtTime(
      enabled ? this.gainNode.gain.value || 1 : 0,
      this.context.currentTime,
      0.01,
    );
  }

  disconnect(): void {
    if (this.source) {
      this.source.disconnect(this.gainNode);
    }

    if (this.destination) {
      this.gainNode.disconnect(this.destination);
    }

    this.source = undefined;
    this.destination = undefined;
  }

  dispose(): void {
    this.disconnect();
    this.gainNode.disconnect();
  }
      }
