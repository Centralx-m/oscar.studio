
export type MixerChannelKind =
  | "audio"
  | "instrument"
  | "midi"
  | "bus"
  | "return"
  | "master";

export type MixerOutputType =
  | "master"
  | "bus"
  | "hardware";

export interface MixerOutput {
  type: MixerOutputType;
  targetId: string;
}

export interface MixerSendConfig {
  id: string;
  targetId: string;
  level: number;
  preFader: boolean;
  enabled: boolean;
}

export interface MixerChannelConfig {
  id: string;
  name: string;
  kind: MixerChannelKind;
  gain: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  soloSafe: boolean;
  bypassed: boolean;
  output: MixerOutput;
  sends: MixerSendConfig[];
}

export interface MixerChannelState extends MixerChannelConfig {
  effectiveGain: number;
  audible: boolean;
  peakDbfs: number;
  rmsDbfs: number;
}

export interface MixerBusConfig {
  id: string;
  name: string;
  channelIds: string[];
  output: MixerOutput;
  gain: number;
  muted: boolean;
  solo: boolean;
}

export interface MixerRoutingConnection {
  sourceId: string;
  targetId: string;
}

export interface MixerMasterState {
  gain: number;
  muted: boolean;
  peakDbfs: number;
  rmsDbfs: number;
}

export interface MixerSnapshot {
  channels: MixerChannelState[];
  buses: MixerBusConfig[];
  master: MixerMasterState;
  timestamp: number;
}
