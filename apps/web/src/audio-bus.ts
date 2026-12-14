import { dbToLinear } from "./mixer-audio-types";

export class AudioBus {
  readonly input: GainNode;
  readonly output: GainNode;

  private readonly context: AudioContext;
  private readonly connections = new Set<AudioNode>();

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;
    this.input = context.createGain();
    this.output = context.createGain();

    this.input.gain.value = 1;
    this.output.gain.value = 1;

    this.input.connect(this.output);
  }

  connectInput(source: AudioNode): void {
    if (this.connections.has(source)) return;

    source.connect(this.input);
    this.connections.add(source);
  }

  disconnectInput(source: AudioNode): void {
    if (!this.connections.has(source)) return;

    source.disconnect(this.input);
    this.connections.delete(source);
  }

  setGainDb(db: number): void {
    this.output.gain.setTargetAtTime(
      dbToLinear(db),
      this.context.currentTime,
      0.01,
    );
  }

  setMuted(muted: boolean): void {
    this.output.gain.setTargetAtTime(
      muted ? 0 : 1,
      this.context.currentTime,
      0.005,
    );
  }

  connectOutput(destination: AudioNode): void {
    this.output.connect(destination);
  }

  disconnectOutput(destination: AudioNode): void {
    this.output.disconnect(destination);
  }

  dispose(): void {
    for (const source of this.connections) {
      source.disconnect(this.input);
    }

    this.connections.clear();
    this.input.disconnect();
    this.output.disconnect();
  }
  }
