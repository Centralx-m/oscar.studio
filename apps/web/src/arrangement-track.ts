// apps/web/src/arrangement-track.ts //

import type {
  ArrangementTrack,
  TrackId,
} from "./arrangement-types";

export interface CreateTrackOptions {
  id: TrackId;
  name: string;
  order: number;
  color?: string;
}

export class ArrangementTrackModel {
  private data: ArrangementTrack;

  constructor(options: CreateTrackOptions) {
    if (!options.id.trim()) {
      throw new Error("Track ID is required");
    }

    if (!options.name.trim()) {
      throw new Error("Track name is required");
    }

    this.data = {
      id: options.id,
      name: options.name.trim(),
      order: options.order,
      muted: false,
      solo: false,
      armed: false,
      volume: 1,
      pan: 0,
      color: options.color,
      collapsed: false,
    };
  }

  get value(): ArrangementTrack {
    return { ...this.data };
  }

  rename(name: string): void {
    const normalized = name.trim();
    if (!normalized) throw new Error("Track name cannot be empty");
    this.data.name = normalized;
  }

  setVolume(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 2) {
      throw new Error("Track volume must be between 0 and 2");
    }

    this.data.volume = value;
  }

  setPan(value: number): void {
    if (!Number.isFinite(value) || value < -1 || value > 1) {
      throw new Error("Track pan must be between -1 and 1");
    }

    this.data.pan = value;
  }

  setMuted(value: boolean): void {
    this.data.muted = value;
  }

  setSolo(value: boolean): void {
    this.data.solo = value;
  }

  setArmed(value: boolean): void {
    this.data.armed = value;
  }

  setCollapsed(value: boolean): void {
    this.data.collapsed = value;
  }

  setOrder(order: number): void {
    if (!Number.isInteger(order) || order < 0) {
      throw new Error("Track order must be a non-negative integer");
    }

    this.data.order = order;
  }
}
