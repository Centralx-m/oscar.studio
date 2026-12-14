class OscarNoiseGateProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      {
        name: "threshold",
        defaultValue: 0.015,
        minValue: 0.00001,
        maxValue: 1,
        automationRate: "k-rate",
      },
      {
        name: "floor",
        defaultValue: 0.0001,
        minValue: 0,
        maxValue: 1,
        automationRate: "k-rate",
      },
      {
        name: "attack",
        defaultValue: 0.01,
        minValue: 0.001,
        maxValue: 1,
        automationRate: "k-rate",
      },
      {
        name: "release",
        defaultValue: 0.15,
        minValue: 0.001,
        maxValue: 2,
        automationRate: "k-rate",
      },
    ];
  }

  private envelope = 0;
  private gateGain = 0;

  process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>,
  ): boolean {
    const input = inputs[0];
    const output = outputs[0];

    if (!input || !output || input.length === 0) {
      for (const channel of output ?? []) {
        channel.fill(0);
      }
      return true;
    }

    const threshold = parameters.threshold[0];
    const floor = parameters.floor[0];
    const attack = parameters.attack[0];
    const release = parameters.release[0];

    const attackCoefficient = Math.exp(
      -1 / (sampleRate * attack),
    );

    const releaseCoefficient = Math.exp(
      -1 / (sampleRate * release),
    );

    for (let channelIndex = 0; channelIndex < output.length; channelIndex++) {
      const source = input[channelIndex] ?? input[0];
      const destination = output[channelIndex];

      for (let i = 0; i < destination.length; i++) {
        const sample = source[i] ?? 0;
        const magnitude = Math.abs(sample);

        const coefficient = magnitude > this.envelope
          ? attackCoefficient
          : releaseCoefficient;

        this.envelope =
          coefficient * this.envelope +
          (1 - coefficient) * magnitude;

        const targetGain = this.envelope >= threshold ? 1 : floor;

        const gainCoefficient = targetGain > this.gateGain
          ? attackCoefficient
          : releaseCoefficient;

        this.gateGain =
          gainCoefficient * this.gateGain +
          (1 - gainCoefficient) * targetGain;

        destination[i] = sample * this.gateGain;
      }
    }

    return true;
  }
}

registerProcessor(
  "oscar-noise-gate",
  OscarNoiseGateProcessor,
);
