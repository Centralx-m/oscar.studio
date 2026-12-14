// apps/web/src/arrangement-types.ts //

export type ArrangementId = string;
export type TrackId = string;
export type ClipId = string;
export type MarkerId = string;
export type GroupId = string;

export type ClipKind = "audio" | "midi" | "pattern";

export interface MusicalPosition {
  bar: number;
  beat: number;
  tick: number;
}

export interface TimelineRange {
  startTick: number;
  endTick: number;
}

export interface ArrangementClip {
  id: ClipId;
  trackId: TrackId;
  kind: ClipKind;
  name: string;
  startTick: number;
  durationTicks: number;
  sourceOffsetTicks: number;
  muted: boolean;
  color?: string;
  groupId?: GroupId;
}

export interface ArrangementTrack {
  id: TrackId;
  name: string;
  order: number;
  muted: boolean;
  solo: boolean;
  armed: boolean;
  volume: number;
  pan: number;
  color?: string;
  collapsed: boolean;
}

export interface TempoChange {
  tick: number;
  bpm: number;
}

export interface TimeSignatureChange {
  tick: number;
  numerator: number;
  denominator: number;
}

export interface ArrangementMarker {
  id: MarkerId;
  name: string;
  tick: number;
  color?: string;
}

export interface ArrangementLoop {
  enabled: boolean;
  startTick: number;
  endTick: number;
}

export interface ArrangementSnapshot {
  id: ArrangementId;
  name: string;
  ppq: number;
  tempoChanges: TempoChange[];
  timeSignatures: TimeSignatureChange[];
  tracks: ArrangementTrack[];
  clips: ArrangementClip[];
  markers: ArrangementMarker[];
  loop: ArrangementLoop;
  revision: number;
}
