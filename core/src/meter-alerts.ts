
import type { MeterSnapshot } from "./meter-types";

export type MeterAlertLevel =
  | "warning"
  | "clipping";

export interface MeterAlert {
  channelId: string;
  channelName: string;
  level: MeterAlertLevel;
  peakDbfs: number;
  timestamp: number;
  message: string;
}

export interface MeterAlertOptions {
  warningDbfs?: number;
  clippingDbfs?: number;
}

export class MeterAlertDetector {
  private readonly warningDbfs: number;
  private readonly clippingDbfs: number;

  constructor(options: MeterAlertOptions = {}) {
    this.warningDbfs = options.warningDbfs ?? -6;
    this.clippingDbfs = options.clippingDbfs ?? 0;
  }

  inspect(snapshot: MeterSnapshot): MeterAlert[] {
    const readings = snapshot.channel === "mono"
      ? [snapshot.mono!]
      : [
          snapshot.stereo!.left,
          snapshot.stereo!.right,
        ];

    const peakDbfs = Math.max(
      ...readings.map((reading) => reading.peak.dbfs)
    );

    const clipped = readings.some(
      (reading) => reading.peak.clipped
    );

    if (
      clipped ||
      peakDbfs >= this.clippingDbfs
    ) {
      return [{
        channelId: snapshot.id,
        channelName: snapshot.name,
        level: "clipping",
        peakDbfs,
        timestamp: Date.now(),
        message: `${snapshot.name}: clipping detected`,
      }];
    }

    if (peakDbfs >= this.warningDbfs) {
      return [{
        channelId: snapshot.id,
        channelName: snapshot.name,
        level: "warning",
        peakDbfs,
        timestamp: Date.now(),
        message: `${snapshot.name}: signal is approaching 0 dBFS`,
      }];
    }

    return [];
  }
      }
      
