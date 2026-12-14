// apps/web/src/mixer-dsp-contracts.ts //

export interface ChannelDSPConfig {
  id: string;
  inputTrimDb?: number;
  faderDb?: number;
  pan?: number;
  muted?: boolean;
}

export interface SendDSPConfig {
  id: string;
  destination: AudioNode;
  levelDb: number;
  enabled: boolean;
  preFader: boolean;
}

export interface EQBandConfig {
  frequency: number;
  gainDb: number;
  q?: number;
  type: BiquadFilterType;
}

export interface CompressorDSPConfig {
  thresholdDb: number;
  ratio: number;
  attackSeconds: number;
  releaseSeconds: number;
  kneeDb: number;
}

export interface ChannelDSPReading {
  id: string;
  peakDb: number;
  rmsDb: number;
  clipping: boolean;
}

export interface ChannelDSPPort {
  readonly id: string;
  readonly input: AudioNode;
  readonly output: AudioNode;
  setFaderDb(value: number): void;
  setPan(value: number): void;
  setMuted(value: boolean): void;
  setInputTrimDb(value: number): void;
  connectInsert(node: AudioNode): void;
  clearInserts(): void;
  addSend(config: SendDSPConfig): void;
  updateSend(
    sendId: string,
    levelDb: number,
    enabled: boolean,
  ): void;
  removeSend(sendId: string): void;
  dispose(): void;
}

export interface MasterDSPPort {
  readonly input: AudioNode;
  readonly output: AudioNode;
  setFaderDb(value: number): void;
  setMuted(value: boolean): void;
  dispose(): void;
}

export function clampDb(value: number): number {
  if (!Number.isFinite(value)) return -60;
  return Math.max(-60, Math.min(12, value));
}

export function dbToLinear(db: number): number {
  if (db <= -60) return 0;
  return Math.pow(10, db / 20);
}

export function clampPan(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-1, Math.min(1, value));
}
