// apps/web/src/tempo-map.ts //

import type {
  TempoChange,
  TimeSignatureChange,
} from "./arrangement-types";

export class TempoMap {
  private tempos: TempoChange[];
  private signatures: TimeSignatureChange[];

  constructor(
    private readonly ppq = 960,
    tempos: TempoChange[] = [{ tick: 0, bpm: 120 }],
    signatures: TimeSignatureChange[] = [
      { tick: 0, numerator: 4, denominator: 4 },
    ],
  ) {
    if (!Number.isInteger(ppq) || ppq <= 0) {
      throw new Error("PPQ must be a positive integer");
    }

    this.tempos = this.normalizeTempos(tempos);
    this.signatures = this.normalizeSignatures(signatures);
  }

  getPPQ(): number {
    return this.ppq;
  }

  getTempoChanges(): TempoChange[] {
    return this.tempos.map((item) => ({ ...item }));
  }

  getTimeSignatures(): TimeSignatureChange[] {
    return this.signatures.map((item) => ({ ...item }));
  }

  setTempo(tick: number, bpm: number): void {
    if (!Number.isFinite(tick) || tick < 0) {
      throw new Error("Tempo position must be non-negative");
    }

    if (!Number.isFinite(bpm) || bpm < 1 || bpm > 999) {
      throw new Error("Tempo must be between 1 and 999 BPM");
    }

    this.tempos = this.normalizeTempos([
      ...this.tempos.filter((item) => item.tick !== tick),
      { tick, bpm },
    ]);
  }

  setTimeSignature(
    tick: number,
    numerator: number,
    denominator: number,
  ): void {
    if (!Number.isFinite(tick) || tick < 0) {
      throw new Error("Signature position must be non-negative");
    }

    if (
      !Number.isInteger(numerator) ||
      numerator < 1 ||
      numerator > 32
    ) {
      throw new Error("Invalid time-signature numerator");
    }

    if (
      ![1, 2, 4, 8, 16, 32].includes(denominator)
    ) {
      throw new Error("Unsupported time-signature denominator");
    }

    this.signatures = this.normalizeSignatures([
      ...this.signatures.filter((item) => item.tick !== tick),
      { tick, numerator, denominator },
    ]);
  }

  getBpmAt(tick: number): number {
    return this.findAt(this.tempos, tick).bpm;
  }

  getSignatureAt(tick: number): TimeSignatureChange {
    return { ...this.findAt(this.signatures, tick) };
  }

  ticksPerBeatAt(tick: number): number {
    const signature = this.getSignatureAt(tick);
    return this.ppq * (4 / signature.denominator);
  }

  ticksPerBarAt(tick: number): number {
    const signature = this.getSignatureAt(tick);

    return (
      signature.numerator *
      this.ppq *
      (4 / signature.denominator)
    );
  }

  tickToSeconds(targetTick: number): number {
    if (!Number.isFinite(targetTick) || targetTick < 0) {
      throw new Error("Tick must be non-negative");
    }

    let seconds = 0;

    for (let i = 0; i < this.tempos.length; i++) {
      const current = this.tempos[i];
      const next = this.tempos[i + 1];

      if (targetTick <= current.tick) break;

      const segmentEnd = Math.min(
        targetTick,
        next?.tick ?? targetTick,
      );

      const ticks = segmentEnd - current.tick;
      seconds += ticks * (60 / (current.bpm * this.ppq));

      if (segmentEnd === targetTick) break;
    }

    return seconds;
  }

  secondsToTick(seconds: number): number {
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new Error("Seconds must be non-negative");
    }

    let remaining = seconds;

    for (let i = 0; i < this.tempos.length; i++) {
      const current = this.tempos[i];
      const next = this.tempos[i + 1];
      const secondsPerTick = 60 / (current.bpm * this.ppq);

      if (!next) {
        return current.tick + remaining / secondsPerTick;
      }

      const segmentTicks = next.tick - current.tick;
      const segmentSeconds = segmentTicks * secondsPerTick;

      if (remaining <= segmentSeconds) {
        return current.tick + remaining / secondsPerTick;
      }

      remaining -= segmentSeconds;
    }

    return 0;
  }

  private normalizeTempos(items: TempoChange[]): TempoChange[] {
    const sorted = [...items]
      .map((item) => ({ ...item }))
      .sort((a, b) => a.tick - b.tick);

    if (!sorted.length || sorted[0].tick !== 0) {
      throw new Error("A tempo event at tick zero is required");
    }

    for (const item of sorted) {
      if (
        !Number.isFinite(item.tick) ||
        item.tick < 0 ||
        !Number.isFinite(item.bpm) ||
        item.bpm < 1 ||
        item.bpm > 999
      ) {
        throw new Error("Invalid tempo event");
      }
    }

    return sorted;
  }

  private normalizeSignatures(
    items: TimeSignatureChange[],
  ): TimeSignatureChange[] {
    const sorted = [...items]
      .map((item) => ({ ...item }))
      .sort((a, b) => a.tick - b.tick);

    if (!sorted.length || sorted[0].tick !== 0) {
      throw new Error("A time signature at tick zero is required");
    }

    for (let index = 0; index < sorted.length; index++) {
      const item = sorted[index];

      if (
        !Number.isFinite(item.tick) ||
        item.tick < 0 ||
        !Number.isInteger(item.numerator) ||
        item.numerator < 1 ||
        ![1, 2, 4, 8, 16, 32].includes(item.denominator)
      ) {
        throw new Error("Invalid time signature");
      }

      if (index > 0) {
        const previous = sorted[index - 1];
        const previousBarTicks =
          previous.numerator *
          this.ppq *
          (4 / previous.denominator);

        if (item.tick === previous.tick) {
          throw new Error("Duplicate time-signature position");
        }

        if ((item.tick - previous.tick) % previousBarTicks !== 0) {
          throw new Error("Time-signature changes must occur at a bar boundary");
        }
      }
    }

    return sorted;
  }

  private findAt<T extends { tick: number }>(
    events: T[],
    tick: number,
  ): T {
    let result = events[0];

    for (const event of events) {
      if (event.tick > tick) break;
      result = event;
    }

    return result;
  }
}
