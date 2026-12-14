// apps/web/src/arrangement-clip.ts //

import type {
  ArrangementClip,
  ClipKind,
} from "./arrangement-types";

export interface CreateClipOptions {
  id: string;
  trackId: string;
  kind: ClipKind;
  name?: string;
  startTick: number;
  durationTicks: number;
  sourceOffsetTicks?: number;
  color?: string;
}

export class ArrangementClipModel {
  private data: ArrangementClip;

  constructor(options: CreateClipOptions) {
    this.validatePosition(
      options.startTick,
      options.durationTicks,
    );

    this.data = {
      id: options.id,
      trackId: options.trackId,
      kind: options.kind,
      name: options.name ?? "Untitled Clip",
      startTick: options.startTick,
      durationTicks: options.durationTicks,
      sourceOffsetTicks: options.sourceOffsetTicks ?? 0,
      muted: false,
      color: options.color,
    };

    if (this.data.sourceOffsetTicks < 0) {
      throw new Error("Source offset cannot be negative");
    }
  }

  get value(): ArrangementClip {
    return { ...this.data };
  }

  get endTick(): number {
    return this.data.startTick + this.data.durationTicks;
  }

  moveTo(startTick: number): void {
    if (!Number.isFinite(startTick) || startTick < 0) {
      throw new Error("Clip position must be non-negative");
    }

    this.data.startTick = startTick;
  }

  moveBy(deltaTicks: number): void {
    this.moveTo(
      Math.max(0, this.data.startTick + deltaTicks),
    );
  }

  resize(durationTicks: number): void {
    this.validatePosition(this.data.startTick, durationTicks);
    this.data.durationTicks = durationTicks;
  }

  trimLeft(deltaTicks: number): void {
    if (!Number.isFinite(deltaTicks)) {
      throw new Error("Invalid trim amount");
    }

    const nextDuration = this.data.durationTicks - deltaTicks;
    const nextStart = this.data.startTick + deltaTicks;
    const nextOffset = this.data.sourceOffsetTicks + deltaTicks;

    if (
      nextDuration <= 0 ||
      nextStart < 0 ||
      nextOffset < 0
    ) {
      throw new Error("Trim would create an invalid clip");
    }

    this.data.startTick = nextStart;
    this.data.durationTicks = nextDuration;
    this.data.sourceOffsetTicks = nextOffset;
  }

  trimRight(endTick: number): void {
    if (!Number.isFinite(endTick)) {
      throw new Error("Invalid clip end");
    }

    this.resize(endTick - this.data.startTick);
  }

  setMuted(muted: boolean): void {
    this.data.muted = muted;
  }

  rename(name: string): void {
    const normalized = name.trim();

    if (!normalized) {
      throw new Error("Clip name cannot be empty");
    }

    this.data.name = normalized;
  }

  clone(newId: string, startTick = this.data.startTick): ArrangementClip {
    if (!newId.trim()) {
      throw new Error("New clip ID is required");
    }

    return {
      ...this.data,
      id: newId,
      startTick,
      groupId: undefined,
    };
  }

  private validatePosition(
    startTick: number,
    durationTicks: number,
  ): void {
    if (
      !Number.isFinite(startTick) ||
      startTick < 0 ||
      !Number.isFinite(durationTicks) ||
      durationTicks <= 0
    ) {
      throw new Error("Invalid clip position or duration");
    }
  }
}
