// apps/web/src/timeline-math.ts //

import type {
  MusicalPosition,
  TimelineRange,
} from "./arrangement-types";

import { TempoMap } from "./tempo-map";

export class TimelineMath {
  constructor(
    readonly tempoMap: TempoMap,
  ) {}

  ticksPerQuarter(): number {
    return this.tempoMap.getPPQ();
  }

  ticksToSeconds(ticks: number): number {
    return this.tempoMap.tickToSeconds(ticks);
  }

  secondsToTicks(seconds: number): number {
    return this.tempoMap.secondsToTick(seconds);
  }

  positionToTick(position: MusicalPosition): number {
    const { bar, beat, tick } = position;

    if (
      !Number.isInteger(bar) ||
      bar < 1 ||
      !Number.isInteger(beat) ||
      beat < 1 ||
      !Number.isFinite(tick) ||
      tick < 0
    ) {
      throw new Error("Invalid musical position");
    }

    const ppq = this.tempoMap.getPPQ();
    const barTicks = ppq * 4;
    const beatTicks = ppq;

    return (bar - 1) * barTicks + (beat - 1) * beatTicks + tick;
  }

  tickToPosition(tick: number): MusicalPosition {
    if (!Number.isFinite(tick) || tick < 0) {
      throw new Error("Tick must be non-negative");
    }

    const ppq = this.tempoMap.getPPQ();
    const ticksPerBar = ppq * 4;

    const bar = Math.floor(tick / ticksPerBar);
    const withinBar = tick - bar * ticksPerBar;
    const beat = Math.floor(withinBar / ppq);

    return {
      bar: bar + 1,
      beat: beat + 1,
      tick: withinBar - beat * ppq,
    };
  }

  ticksToBars(ticks: number): number {
    return ticks / (this.tempoMap.getPPQ() * 4);
  }

  barsToTicks(bars: number): number {
    if (!Number.isFinite(bars) || bars < 0) {
      throw new Error("Bars must be non-negative");
    }

    return bars * this.tempoMap.getPPQ() * 4;
  }

  range(startTick: number, endTick: number): TimelineRange {
    if (
      !Number.isFinite(startTick) ||
      !Number.isFinite(endTick) ||
      startTick < 0 ||
      endTick < startTick
    ) {
      throw new Error("Invalid timeline range");
    }

    return { startTick, endTick };
  }

  intersects(a: TimelineRange, b: TimelineRange): boolean {
    return a.startTick < b.endTick &&
      b.startTick < a.endTick;
  }

  clampTick(tick: number, minimum = 0): number {
    return Math.max(minimum, tick);
  }
}
