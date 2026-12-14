// apps/web/src/timeline-viewport.ts //

import type { ArrangementViewport } from "./arrangement-view-types";

export class TimelineViewport {
  private state: ArrangementViewport;

  constructor(initial: Partial<ArrangementViewport> = {}) {
    this.state = {
      scrollX: Math.max(0, initial.scrollX ?? 0),
      scrollY: Math.max(0, initial.scrollY ?? 0),
      pixelsPerTick: this.clampZoom(initial.pixelsPerTick ?? 0.08),
      trackHeight: Math.max(48, initial.trackHeight ?? 104),
      ticksPerBeat: Math.max(1, initial.ticksPerBeat ?? 960),
      beatsPerBar: Math.max(1, initial.beatsPerBar ?? 4),
    };
  }

  private clampZoom(value: number): number {
    return Math.min(2, Math.max(0.005, value));
  }

  getSnapshot(): ArrangementViewport {
    return { ...this.state };
  }

  tickToX(tick: number): number {
    return tick * this.state.pixelsPerTick - this.state.scrollX;
  }

  xToTick(x: number): number {
    return Math.max(
      0,
      (x + this.state.scrollX) / this.state.pixelsPerTick,
    );
  }

  getBarWidth(): number {
    return (
      this.state.ticksPerBeat *
      this.state.beatsPerBar *
      this.state.pixelsPerTick
    );
  }

  setZoom(value: number, anchorX = 0): void {
    const oldZoom = this.state.pixelsPerTick;
    const tickAtAnchor = (anchorX + this.state.scrollX) / oldZoom;
    const nextZoom = this.clampZoom(value);

    this.state.pixelsPerTick = nextZoom;
    this.state.scrollX = Math.max(
      0,
      tickAtAnchor * nextZoom - anchorX,
    );
  }

  zoomBy(factor: number, anchorX = 0): void {
    this.setZoom(this.state.pixelsPerTick * factor, anchorX);
  }

  setScroll(x: number, y = this.state.scrollY): void {
    this.state.scrollX = Math.max(0, x);
    this.state.scrollY = Math.max(0, y);
  }

  setTrackHeight(height: number): void {
    this.state.trackHeight = Math.max(48, Math.min(240, height));
  }

  setMusicalGrid(ticksPerBeat: number, beatsPerBar: number): void {
    this.state.ticksPerBeat = Math.max(1, ticksPerBeat);
    this.state.beatsPerBar = Math.max(1, beatsPerBar);
  }

  fitToContent(
    totalTicks: number,
    availableWidth: number,
    padding = 80,
  ): void {
    if (totalTicks <= 0 || availableWidth <= padding) return;

    this.state.pixelsPerTick = this.clampZoom(
      (availableWidth - padding) / totalTicks,
    );
    this.state.scrollX = 0;
  }

  clampScroll(
    contentWidth: number,
    viewportWidth: number,
    contentHeight: number,
    viewportHeight: number,
  ): void {
    this.state.scrollX = Math.min(
      Math.max(0, this.state.scrollX),
      Math.max(0, contentWidth - viewportWidth),
    );

    this.state.scrollY = Math.min(
      Math.max(0, this.state.scrollY),
      Math.max(0, contentHeight - viewportHeight),
    );
  }
}
