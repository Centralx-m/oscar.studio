export type EffectId = string;

export type EffectParameterValue = number | boolean;

export interface EffectParameter {
  id: string;
  value: EffectParameterValue;
  min?: number;
  max?: number;
  unit?: string;
}

export interface AudioEffect {
  readonly id: EffectId;
  readonly input: AudioNode;
  readonly output: AudioNode;
  enabled: boolean;

  setParameter(
    parameter: string,
    value: EffectParameterValue,
  ): void;

  getParameters(): EffectParameter[];

  dispose(): void;
}

export interface EffectDescriptor {
  id: EffectId;
  name: string;
  category:
    | "equalizer"
    | "dynamics"
    | "reverb"
    | "delay"
    | "modulation"
    | "other";
  enabled: boolean;
}

export function validateNumber(
  value: number,
  min: number,
  max: number,
  name: string,
): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite.`);
  }

  return Math.max(min, Math.min(max, value));
  }
