import { dbToLinear } from "./mixer-audio-types";

export class AudioReturn {
  readonly input: GainNode;
  readonly returnGain: GainNode;
  readonly output: GainNode;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.returnGain = context.createGain();
    this.output = context.createGain();

    this.input.connect(this.returnGain);
    this.returnGain.connect(this.output);
  }

  setInputGainDb(db: number): void {
    this.input.gain.setTargetAtTime(
      dbToLinear(db),
      this.context.currentTime,
      0.01,
    );
  }

  setReturnLevelDb(db: number): void {
    this.returnGain.gain.setTargetAtTime(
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
    this.input.disconnect();
    this.returnGain.disconnect();
    this.output.disconnect();
  }
      }
