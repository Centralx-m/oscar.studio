
export type MeterDisplayScale =
  | "linear"
  | "dbfs";

export interface MeterScaleOptions {
  minDbfs?: number;
  maxDbfs?: number;
}

export class MeterScaleMapper {
  private readonly minDbfs: number;
  private readonly maxDbfs: number;

  constructor(options: MeterScaleOptions = {}) {
    this.minDbfs = options.minDbfs ?? -60;
    this.maxDbfs = options.maxDbfs ?? 0;

    if (
      !Number.isFinite(this.minDbfs) ||
      !Number.isFinite(this.maxDbfs) ||
      this.minDbfs >= this.maxDbfs
    ) {
      throw new RangeError("Invalid meter scale range.");
    }
  }

  map(
    amplitude: number,
    scale: MeterDisplayScale = "dbfs"
  ): number {
    if (!Number.isFinite(amplitude) || amplitude < 0) {
      throw new RangeError("Invalid meter amplitude.");
    }

    if (scale === "linear") {
      return Math.min(1, amplitude);
    }

    const dbfs = amplitude === 0
      ? Number.NEGATIVE_INFINITY
      : 20 * Math.log10(amplitude);

    return this.mapDbfs(dbfs);
  }

  mapDbfs(dbfs: number): number {
    if (dbfs === Number.NEGATIVE_INFINITY) {
      return 0;
    }

    if (!Number.isFinite(dbfs)) {
      throw new RangeError("Invalid dBFS value.");
    }

    const normalized =
      (dbfs - this.minDbfs) /
      (this.maxDbfs - this.minDbfs);

    return Math.max(0, Math.min(1, normalized));
  }

  get range(): {
    minDbfs: number;
    maxDbfs: number;
  } {
    return {
      minDbfs: this.minDbfs,
      maxDbfs: this.maxDbfs,
    };
  }
    }
                           
