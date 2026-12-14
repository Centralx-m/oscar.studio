import {
  AudioEffect,
  EffectParameter,
  EffectParameterValue,
  validateNumber,
} from "./audio-effect-types";

export class AudioGate implements AudioEffect {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly processor: AudioWorkletNode;

  enabled = true;

  private readonly context: AudioContext;

  constructor(
    context: AudioContext,
    readonly id: string,
  ) {
    this.context = context;

    if (!context.audioWorklet) {
      throw new Error("AudioWorklet is not supported.");
    }

    this.input = context.createGain();
    this.output = context.createGain();

    this.processor = new AudioWorkletNode(
      context,
      "oscar-noise-gate",
      {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: "max",
      },
    );

    this.input.connect(this.processor);
    this.processor.connect(this.output);
  }

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void {
    if (typeof value !== "number") {
      throw new TypeError("Gate parameters must be numeric.");
    }

    const definitions: Record<string, {
      min: number;
      max: number;
    }> = {
      threshold: { min: 0.00001, max: 1 },
      floor: { min: 0, max: 1 },
      attack: { min: 0.001, max: 1 },
      release: { min: 0.001, max: 2 },
    };

    const definition = definitions[parameter];

    if (!definition) {
      throw new Error(`Unknown gate parameter: ${parameter}`);
    }

    this.processor.parameters
      .get(parameter)!
      .setTargetAtTime(
        validateNumber(
          value,
          definition.min,
          definition.max,
          parameter,
        ),
        this.context.currentTime,
        0.01,
      );
  }

  getParameters(): EffectParameter[] {
    return [...this.processor.parameters].map(([id, param]) => ({
      id,
      value: param.value,
    }));
  }

  dispose(): void {
    this.input.disconnect();
    this.processor.disconnect();
    this.output.disconnect();
  }
}
