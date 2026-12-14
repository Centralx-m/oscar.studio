// apps/web/src/arrangement-loop.ts //

import type { ArrangementLoop } from "./arrangement-types";

export class ArrangementLoopController {
  private loop: ArrangementLoop = {
    enabled: false,
    startTick: 0,
    endTick: 3840,
  };

  getState(): ArrangementLoop {
    return { ...this.loop };
  }

  setRange(startTick: number, endTick: number): void {
    if (
      !Number.isFinite(startTick) ||
      !Number.isFinite(endTick) ||
      startTick < 0 ||
      endTick <= startTick
    ) {
      throw new Error("Loop end must be after loop start");
    }

    this.loop = {
      ...this.loop,
      startTick,
      endTick,
    };
  }

  setEnabled(enabled: boolean): void {
    this.loop = { ...this.loop, enabled };
  }

  toggle(): void {
    this.setEnabled(!this.loop.enabled);
  }

  contains(tick: number): boolean {
    return (
      this.loop.enabled &&
      tick >= this.loop.startTick &&
      tick < this.loop.endTick
    );
  }

  wrap(tick: number): number {
    if (!this.loop.enabled || tick < this.loop.endTick) {
      return tick;
    }

    const length = this.loop.endTick - this.loop.startTick;

    if (length <= 0) return this.loop.startTick;

    return this.loop.startTick +
      ((tick - this.loop.startTick) % length);
  }
}
