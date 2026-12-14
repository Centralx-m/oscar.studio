
/**
 * Oscar Vibe Studio — Meter Types
 *
 * Shared contracts for professional audio metering.
 * Used by the mixer, master bus, channel strips and UI.
 */

export type MeterScale =
  | "linear"
  | "dbfs"
  | "vu"
  | "peak"
  | "rms";

export type MeterChannel =
  | "mono"
  | "left"
  | "right"
  | "stereo";

export type MeterStatus =
  | "normal"
  | "warning"
  | "clipping";

export interface MeterLevel {
  /** Linear amplitude, normally between 0 and 1. */
  amplitude: number;

  /** Level expressed in dBFS. */
  dbfs: number;

  /** Whether the signal has reached or exceeded full scale. */
  clipped: boolean;
}

export interface MonoMeterSnapshot {
  channel: "mono";
  peak: MeterLevel;
  rms: MeterLevel;
  peakHold: MeterLevel;
  status: MeterStatus;
  timestamp: number;
}

export interface StereoMeterSnapshot {
  channel: "stereo";
  left: MonoMeterSnapshot;
  right: MonoMeterSnapshot;

  /** Difference between left and right peak levels in dB. */
  balanceDb: number;

  timestamp: number;
}

export interface MeterSnapshot {
  id: string;
  name: string;
  channel: MeterChannel;
  mono?: MonoMeterSnapshot;
  stereo?: StereoMeterSnapshot;
  muted: boolean;
  solo: boolean;
  bypassed: boolean;
}

export interface MeteringConfig {
  enabled: boolean;

  /** Peak-hold duration in milliseconds. */
  peakHoldMs: number;

  /** Clipping threshold in dBFS. */
  clippingThresholdDbfs: number;

  /** Warning threshold in dBFS. */
  warningThresholdDbfs: number;

  /** Update frequency in frames per second. */
  updateRate: number;

  /** Whether to calculate RMS values. */
  calculateRms: boolean;

  /** Whether to calculate stereo balance. */
  calculateStereoBalance: boolean;
}

export interface MeterBusSnapshot {
  busId: string;
  busName: string;
  input: MeterSnapshot;
  output: MeterSnapshot;
  gainReductionDb: number;
  timestamp: number;
}

export interface LoudnessSnapshot {
  /** Integrated loudness in LUFS. */
  integratedLufs: number;

  /** Short-term loudness in LUFS. */
  shortTermLufs: number;

  /** Momentary loudness in LUFS. */
  momentaryLufs: number;

  /** Loudness range in LU. */
  loudnessRange: number;

  /** True peak in dBTP. */
  truePeakDbtp: number;

  timestamp: number;
}

export const DEFAULT_METERING_CONFIG: MeteringConfig = {
  enabled: true,
  peakHoldMs: 1500,
  clippingThresholdDbfs: 0,
  warningThresholdDbfs: -6,
  updateRate: 30,
  calculateRms: true,
  calculateStereoBalance: true,
};
