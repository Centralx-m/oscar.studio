
export interface MeterSmoothingOptions {
  attackMs?: number;
  releaseMs?: number;
}

export class MeterSmoother {
  private value = 0;

  private readonly attackMs: number;
  private readonly releaseMs: number;

  constructor(options: MeterSmoothingOptions = {}) {
    this.attackMs = options.attackMs ?? 10;
    this.releaseMs = options.releaseMs ?? 250;

    if (
      this.attackMs < 0 ||
      this.releaseMs < 0 ||
      !Number.isFinite(this.attackMs) ||
      !Number.isFinite(this.releaseMs)
    ) {
      throw new RangeError(
        "Smoothing times must be finite and non-negative."
      );
    }
  }

  update(
    target: number,
    deltaMs: number
  ): number {
    if (
      !Number.isFinite(target) ||
      target < 0 ||
      !Number.isFinite(deltaMs) ||
      deltaMs < 0
    ) {
      throw new RangeError("Invalid smoothing input.");
    }

    const rising = target > this.value;
    const timeConstant = rising
      ? this.attackMs
      : this.releaseMs;

    if (timeConstant === 0) {
      this.value = target;
      return this.value;
    }

    const coefficient =
      Math.exp(-deltaMs / timeConstant);

    this.value =
      target + (this.value - target) * coefficient;

    return this.value;
  }

  reset(value = 0): void {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError("Invalid reset value.");
    }

    this.value = value;
  }

  get current(): number {
    return this.value;
  }
}
