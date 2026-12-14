import { dbToLinear } from "./mixer-audio-types";

export class AudioSend {
  readonly gainNode: GainNode;

  private readonly context: AudioContext;
  private source?: AudioNode;
  private destination?: AudioNode;
  private enabled = true;
  private levelDb = 0;

  constructor(
    context: AudioContext,
    readonly id: string,
    readonly preFader = false,
  ) {
    this.context = context;
    this.gainNode = context.createGain();
    this.applyLevel();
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
    if (!Number.isFinite(db)) {
      throw new RangeError("Send level must be finite.");
    }

    this.levelDb = db;
    this.applyLevel();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyLevel();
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

  private applyLevel(): void {
    const target = this.enabled
      ? dbToLinear(this.levelDb)
      : 0;

    this.gainNode.gain.setTargetAtTime(
      target,
      this.context.currentTime,
      0.01,
    );
  }
}
