import {
  clampPan,
  dbToLinear,
} from "./mixer-audio-types";

export class AudioChannelStrip {
  readonly input: GainNode;
  readonly preFaderSendTap: GainNode;
  readonly fader: GainNode;
  readonly panner: StereoPannerNode;
  readonly output: GainNode;

  private readonly context: AudioContext;
  private source?: AudioNode;
  private connected = false;

  constructor(
    context: AudioContext,
    id: string,
  ) {
    this.context = context;

    this.input = context.createGain();
    this.preFaderSendTap = context.createGain();
    this.fader = context.createGain();
    this.panner = context.createStereoPanner();
    this.output = context.createGain();

    this.input.gain.value = 1;
    this.preFaderSendTap.gain.value = 1;
    this.fader.gain.value = 1;
    this.panner.pan.value = 0;
    this.output.gain.value = 1;

    this.input.connect(this.preFaderSendTap);
    this.input.connect(this.fader);
    this.fader.connect(this.panner);
    this.panner.connect(this.output);

    void id;
  }

  attachSource(source: AudioNode): void {
    if (this.source) {
      this.detachSource();
    }

    this.source = source;
    source.connect(this.input);
    this.connected = true;
  }

  detachSource(): void {
    if (!this.source || !this.connected) return;

    this.source.disconnect(this.input);
    this.source = undefined;
    this.connected = false;
  }

  setTrimDb(db: number): void {
    this.input.gain.setTargetAtTime(
      dbToLinear(db),
      this.context.currentTime,
      0.01,
    );
  }

  setFaderDb(db: number): void {
    this.fader.gain.setTargetAtTime(
      dbToLinear(db),
      this.context.currentTime,
      0.01,
    );
  }

  setPan(value: number): void {
    this.panner.pan.setTargetAtTime(
      clampPan(value),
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
    this.detachSource();

    this.input.disconnect();
    this.preFaderSendTap.disconnect();
    this.fader.disconnect();
    this.panner.disconnect();
    this.output.disconnect();
  }
  }
