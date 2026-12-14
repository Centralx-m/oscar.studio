import { dbToLinear } from "./mixer-audio-types";

export class AudioMasterBus {
  readonly input: GainNode;
  readonly masterGain: GainNode;
  readonly output: GainNode;

  private readonly context: AudioContext;
  private destination?: AudioNode;

  constructor(
    context: AudioContext,
    destination: AudioNode = context.destination,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.masterGain = context.createGain();
    this.output = context.createGain();

    this.input.connect(this.masterGain);
    this.masterGain.connect(this.output);

    this.connectDestination(destination);
  }

  connectInput(source: AudioNode): void {
    source.connect(this.input);
  }

  disconnectInput(source: AudioNode): void {
    source.disconnect(this.input);
  }

  setGainDb(db: number): void {
    this.masterGain.gain.setTargetAtTime(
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

  connectDestination(destination: AudioNode): void {
    if (this.destination) {
      this.output.disconnect(this.destination);
    }

    this.destination = destination;
    this.output.connect(destination);
  }

  dispose(): void {
    if (this.destination) {
      this.output.disconnect(this.destination);
    }

    this.input.disconnect();
    this.masterGain.disconnect();
    this.output.disconnect();
  }
      }
