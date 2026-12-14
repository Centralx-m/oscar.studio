// apps/web/src/timeline-snap.ts //

export type SnapDivision =
  | "bar"
  | "half"
  | "quarter"
  | "eighth"
  | "sixteenth"
  | "thirty-second"
  | "triplet-eighth"
  | "triplet-sixteenth"
  | "off";

export interface SnapOptions {
  division: SnapDivision;
  swing?: number;
  enabled?: boolean;
}

export class TimelineSnap {
  constructor(private readonly ppq = 960) {
    if (!Number.isFinite(ppq) || ppq <= 0) {
      throw new Error("PPQ must be positive");
    }
  }

  getGridTicks(division: SnapDivision): number {
    const beat = this.ppq;

    const values: Record<SnapDivision, number> = {
      bar: beat * 4,
      half: beat * 2,
      quarter: beat,
      eighth: beat / 2,
      sixteenth: beat / 4,
      "thirty-second": beat / 8,
      "triplet-eighth": beat / 3,
      "triplet-sixteenth": beat / 6,
      off: 1,
    };

    return values[division];
  }

  snap(tick: number, options: SnapOptions): number {
    if (!Number.isFinite(tick) || tick < 0) {
      throw new Error("Invalid tick");
    }

    if (options.enabled === false || options.division === "off") {
      return tick;
    }

    const grid = this.getGridTicks(options.division);
    const swing = Math.max(-0.49, Math.min(0.49, options.swing ?? 0));

    const index = Math.round(tick / grid);
    const isOffbeat = index % 2 !== 0;

    const swingOffset = isOffbeat
      ? grid * swing
      : 0;

    return Math.max(
      0,
      Math.round(index * grid + swingOffset),
    );
  }

  floor(tick: number, division: SnapDivision): number {
    const grid = this.getGridTicks(division);
    return Math.floor(tick / grid) * grid;
  }

  ceil(tick: number, division: SnapDivision): number {
    const grid = this.getGridTicks(division);
    return Math.ceil(tick / grid) * grid;
  }

  quantizeDuration(
    durationTicks: number,
    division: SnapDivision,
  ): number {
    return Math.max(
      this.getGridTicks(division),
      this.snap(durationTicks, {
        division,
        enabled: true,
      }),
    );
  }
}
