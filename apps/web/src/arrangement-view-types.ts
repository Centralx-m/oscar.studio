// apps/web/src/arrangement-view-types.ts //

export type ArrangementToolMode = "select" | "draw" | "trim";

export type ArrangementSnap =
  | "none"
  | "1/1"
  | "1/2"
  | "1/4"
  | "1/8"
  | "1/16"
  | "1/32";

export interface ArrangementViewClip {
  id: string;
  trackId: string;
  name: string;
  startTick: number;
  durationTicks: number;
  color?: string;
  muted?: boolean;
  selected?: boolean;
  kind?: "audio" | "midi";
}

export interface ArrangementViewTrack {
  id: string;
  name: string;
  volumeDb: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  armed: boolean;
  collapsed: boolean;
  color?: string;
  clips: ArrangementViewClip[];
}

export interface ArrangementViewport {
  scrollX: number;
  scrollY: number;
  pixelsPerTick: number;
  trackHeight: number;
  ticksPerBeat: number;
  beatsPerBar: number;
}

export interface ArrangementViewProps {
  tracks: ArrangementViewTrack[];
  tempo: number;
  timeSignature: { numerator: number; denominator: number };
  playheadTick: number;
  loopStartTick?: number;
  loopEndTick?: number;
  selectedClipIds: string[];
  viewport?: Partial<ArrangementViewport>;
  onPlayheadChange?: (tick: number) => void;
  onClipSelect?: (clipId: string, additive: boolean) => void;
  onClipMove?: (clipId: string, deltaTicks: number) => void;
  onClipResize?: (
    clipId: string,
    edge: "start" | "end",
    deltaTicks: number,
  ) => void;
  onTrackMute?: (trackId: string, muted: boolean) => void;
  onTrackSolo?: (trackId: string, solo: boolean) => void;
  onTrackArm?: (trackId: string, armed: boolean) => void;
  onTrackCollapse?: (trackId: string, collapsed: boolean) => void;
  onTrackVolumeChange?: (trackId: string, volumeDb: number) => void;
  onTrackPanChange?: (trackId: string, pan: number) => void;
  onAddTrack?: () => void;
  onAddClip?: (trackId: string, startTick: number) => void;
  onZoomChange?: (pixelsPerTick: number) => void;
  onSnapChange?: (snap: ArrangementSnap) => void;
  onToolChange?: (tool: ArrangementToolMode) => void;
  onLoopChange?: (startTick: number, endTick: number) => void;
  onTempoChange?: (tempo: number) => void;
  onDeleteSelected?: () => void;
}

export const DEFAULT_ARRANGEMENT_VIEWPORT: ArrangementViewport = {
  scrollX: 0,
  scrollY: 0,
  pixelsPerTick: 0.08,
  trackHeight: 104,
  ticksPerBeat:  PPQ_PLACEHOLDER,
  beatsPerBar: 4,
};
