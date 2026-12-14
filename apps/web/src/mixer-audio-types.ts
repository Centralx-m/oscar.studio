export type AudioRouteId = string;

export interface AudioNodePair {
  source: AudioNode;
  destination: AudioNode;
}

export interface AudioChannelAudioConfig {
  id: string;
  gainDb?: number;
  pan?: number;
  muted?: boolean;
}

export interface AudioBusConfig {
  id: string;
  gainDb?: number;
  muted?: boolean;
}

export interface AudioSendConfig {
  id: string;
  sourceId: string;
  targetId: string;
  gainDb?: number;
  preFader?: boolean;
  enabled?: boolean;
}

export interface AudioGraphSnapshot {
  channels: string[];
  buses: string[];
  returns: string[];
  masterConnected: boolean;
}

export interface AudioGraphOptions {
  context: AudioContext;
  destination?: AudioNode;
  masterGainDb?: number;
}

export function dbToLinear(db: number): number {
  if (!Number.isFinite(db)) {
    throw new RangeError("Gain must be finite.");
  }

  return Math.pow(10, db / 20);
}

export function clampPan(pan: number): number {
  if (!Number.isFinite(pan)) {
    throw new RangeError("Pan must be finite.");
  }

  return Math.max(-1, Math.min(1, pan));
  }
