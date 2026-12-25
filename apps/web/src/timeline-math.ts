// apps/web/src/timeline-math.ts //

import type {
  MusicalPosition,
  TimelineRange,
  TimeSignatureChange,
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
      !Number.isInteger(bar) || bar < 1 ||
      !Number.isInteger(beat) || beat < 1 ||
      !Number.isFinite(tick) || tick < 0
    ) {
      throw new Error("Invalid musical position");
    }

    const ppq = this.tempoMap.getPPQ();
    const signatures = this.tempoMap.getTimeSignatures();
    let segmentStartTick = 0;
    let segmentStartBar = 1;

    for (let index = 0; index < signatures.length; index++) {
      const signature = signatures[index];
      const next = signatures[index + 1];
      const beatTicks = ppq * (4 / signature.denominator);
      const barTicks = signature.numerator * beatTicks;
      const segmentEndTick = next?.tick ?? Number.POSITIVE_INFINITY;
      const segmentBars = Number.isFinite(segmentEndTick)
        ? (segmentEndTick - segmentStartTick) / barTicks
        : Number.POSITIVE_INFINITY;

      if (bar < segmentStartBar + segmentBars) {
        if (beat > signature.numerator || tick >= beatTicks) {
          throw new Error("Musical position exceeds the active time signature");
        }

        return segmentStartTick +
          (bar - segmentStartBar) * barTicks +
          (beat - 1) * beatTicks +
          tick;
      }

      segmentStartBar += segmentBars;
      segmentStartTick = segmentEndTick;
    }

    throw new Error("Musical position is outside the tempo map");
  }

  tickToPosition(tick: number): MusicalPosition {
    if (!Number.isFinite(tick) || tick < 0) {
      throw new Error("Tick must be non-negative");
    }

    const ppq = this.tempoMap.getPPQ();
    const signatures = this.tempoMap.getTimeSignatures();
    let segmentStartTick = 0;
    let segmentStartBar = 1;

    for (let index = 0; index < signatures.length; index++) {
      const signature = signatures[index];
      const next = signatures[index + 1];
      const beatTicks = ppq * (4 / signature.denominator);
      const barTicks = signature.numerator * beatTicks;
      const segmentEndTick = next?.tick ?? Number.POSITIVE_INFINITY;

      if (tick < segmentEndTick) {
        const offset = tick - segmentStartTick;
        const barOffset = Math.floor(offset / barTicks);
        const withinBar = offset - barOffset * barTicks;
        const beatOffset = Math.floor(withinBar / beatTicks);

        return {
          bar: segmentStartBar + barOffset,
          beat: beatOffset + 1,
          tick: withinBar - beatOffset * beatTicks,
        };
      }

      segmentStartBar += (segmentEndTick - segmentStartTick) / barTicks;
      segmentStartTick = segmentEndTick;
    }

    throw new Error("Tick is outside the tempo map");
  }

  ticksToBars(ticks: number): number {
    if (!Number.isFinite(ticks) || ticks < 0) {
      throw new Error("Ticks must be non-negative");
    }

    const position = this.tickToPosition(ticks);
    return position.bar - 1 +
      (position.beat - 1) / this.tempoMap.getSignatureAt(ticks).numerator +
      position.tick / (
        this.tempoMap.getPPQ() *
        (4 / this.tempoMap.getSignatureAt(ticks).denominator) *
        this.tempoMap.getSignatureAt(ticks).numerator
      );
  }

  barsToTicks(bars: number): number {
    if (!Number.isFinite(bars) || bars < 0) {
      throw new Error("Bars must be non-negative");
    }

    const wholeBar = Math.floor(bars);
    const fraction = bars - wholeBar;
    const signatures = this.tempoMap.getTimeSignatures();
    const ppq = this.tempoMap.getPPQ();
    let remainingBars = wholeBar;
    let segmentStartTick = 0;
    let segmentStartBar = 0;

    for (let index = 0; index < signatures.length; index++) {
      const signature = signatures[index];
      const next = signatures[index + 1];
      const barTicks = signature.numerator * ppq * (4 / signature.denominator);
      const segmentEndTick = next?.tick ?? Number.POSITIVE_INFINITY;
      const segmentBars = Number.isFinite(segmentEndTick)
        ? (segmentEndTick - segmentStartTick) / barTicks
        : Number.POSITIVE_INFINITY;

      if (remainingBars < segmentStartBar + segmentBars) {
        return segmentStartTick +
          (remainingBars - segmentStartBar + fraction) * barTicks;
      }

      segmentStartBar += segmentBars;
      segmentStartTick = segmentEndTick;
    }

    return segmentStartTick;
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
    if (!Number.isFinite(tick) || !Number.isFinite(minimum)) {
      throw new Error("Tick and minimum must be finite");
    }
    return Math.max(minimum, tick);
  }
}
