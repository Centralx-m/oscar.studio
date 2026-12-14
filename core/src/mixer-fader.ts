
export interface FaderRange {
  minDb: number;
  maxDb: number;
}

export const DEFAULT_FADER_RANGE: FaderRange = {
  minDb: -60,
  maxDb: 12,
};

export function dbToGain(db: number): number {
  if (!Number.isFinite(db)) {
    throw new RangeError("Fader dB must be finite.");
  }

  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number): number {
  if (!Number.isFinite(gain) || gain < 0) {
    throw new RangeError("Gain must be non-negative.");
  }

  if (gain === 0) {
    return Number.NEGATIVE_INFINITY;
  }

  return 20 * Math.log10(gain);
}

export class MixerFader {
  private gain = 1;

  constructor(
    private readonly range: FaderRange =
      DEFAULT_FADER_RANGE
  ) {
    if (
      range.minDb >= range.maxDb ||
      !Number.isFinite(range.minDb) ||
      !Number.isFinite(range.maxDb)
    ) {
      throw new RangeError("Invalid fader range.");
    }
  }

  setGain(gain: number): number {
    if (!Number.isFinite(gain) || gain < 0) {
      throw new RangeError("Invalid fader gain.");
    }

    this.gain = gain;
    return this.gain;
  }

  setDb(db: number): number {
    const clamped = Math.max(
      this.range.minDb,
      Math.min(this.range.maxDb, db)
    );

    this.gain = dbToGain(clamped);
    return this.gain;
  }

  setPosition(position: number): number {
    if (!Number.isFinite(position)) {
      throw new RangeError("Invalid fader position.");
    }

    const normalized = Math.max(
      0,
      Math.min(1, position)
    );

    const db =
      this.range.minDb +
      normalized * (this.range.maxDb - this.range.minDb);

    return this.setDb(db);
  }

  getGain(): number {
    return this.gain;
  }

  getDb(): number {
    return gainToDb(this.gain);
  }

  getPosition(): number {
    const db = this.getDb();

    if (db === Number.NEGATIVE_INFINITY) return 0;

    return Math.max(
      0,
      Math.min(
        1,
        (db - this.range.minDb) /
          (this.range.maxDb - this.range.minDb)
      )
    );
  }

  reset(): void {
    this.gain = 1;
  }
}
