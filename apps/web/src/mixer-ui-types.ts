// apps/web/src/mixer-ui-types.ts //

import type { ReactNode } from "react";

export interface MixerUIMeter {
  left: number;
  right: number;
  peakLeft?: number;
  peakRight?: number;
  clipping?: boolean;
}

export interface MixerUISend {
  id: string;
  name: string;
  levelDb: number;
  enabled: boolean;
  preFader?: boolean;
}

export interface MixerUIInsert {
  id: string;
  name: string;
  enabled: boolean;
}

export interface MixerUIChannel {
  id: string;
  name: string;
  color?: string;
  faderDb: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  meter: MixerUIMeter;
  inserts: MixerUIInsert[];
  sends: MixerUISend[];
}

export interface MixerUIMaster {
  faderDb: number;
  muted: boolean;
  meter: MixerUIMeter;
  gainReductionDb?: number;
}

export interface MixerChannelCallbacks {
  onFaderChange: (channelId: string, value: number) => void;
  onPanChange: (channelId: string, value: number) => void;
  onMuteChange: (channelId: string, muted: boolean) => void;
  onSoloChange: (channelId: string, solo: boolean) => void;
  onInsertToggle: (
    channelId: string,
    insertId: string,
    enabled: boolean,
  ) => void;
  onSendChange: (
    channelId: string,
    sendId: string,
    levelDb: number,
  ) => void;
  onSendToggle: (
    channelId: string,
    sendId: string,
    enabled: boolean,
  ) => void;
}

export type MixerIcon = ReactNode;
