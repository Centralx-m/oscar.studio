
import type {
  MeterSnapshot,
  MonoMeterSnapshot,
  MeterLevel,
  MeterStatus,
} from "../../../core/src/meter-types";

import type {
  LiveMeterUpdate,
} from "./web-audio-engine";

export interface MeterBridgeOptions {
  warningDbfs?: number;
  clippingDbfs?: number;
}

export class MeterBridge {
  private readonly warningDbfs: number;
  private readonly clippingDbfs: number;

  constructor(options: MeterBridgeOptions = {}) {
    this.warningDbfs = options.warningDbfs ?? -6;
    this.clippingDbfs = options.clippingDbfs ?? 0;
  }

  convert(
    id: string,
    name: string,
    update: LiveMeterUpdate
  ): MeterSnapshot {
    if (update.channels.length === 0) {
      throw new Error("Meter update contains no channels.");
    }

    const timestamp = Date.now();

    const channels = update.channels.map((channel) =>
      this.convertChannel(channel, timestamp)
    );

    if (channels.length === 1) {
      return {
        id,
        name,
        channel: "mono",
        mono: channels[0],
        muted: false,
        solo: false,
        bypassed: false,
      };
    }

    const left = channels[0];
    const right = channels[1];

    const balanceDb =
      left.peak.dbfs === Number.NEGATIVE_INFINITY &&
      right.peak.dbfs === Number.NEGATIVE_INFINITY
        ? 0
        : left.peak.dbfs - right.peak.dbfs;

    return {
      id,
      name,
      channel: "stereo",
      stereo: {
        channel: "stereo",
        left,
        right,
        balanceDb,
        timestamp,
      },
      muted: false,
      solo: false,
      bypassed: false,
    };
  }

  private convertChannel(
    channel: LiveMeterUpdate["channels"][number],
    timestamp: number
  ): MonoMeterSnapshot {
    const peak = this.level(
      channel.peak,
      channel.peakDbfs,
      channel.clipped
    );

    const rms = this.level(
      channel.rms,
      channel.rmsDbfs,
      false
    );

    const peakHold = this.level(
      channel.peakHold,
      channel.peakHoldDbfs,
      channel.peakHold >= 1
    );

    return {
      channel: "mono",
      peak,
      rms,
      peakHold,
      status: this.status(channel.peakDbfs, channel.clipped),
      timestamp,
    };
  }

  private level(
    amplitude: number,
    dbfs: number,
    clipped: boolean
  ): MeterLevel {
    return { amplitude, dbfs, clipped };
  }

  private status(
    dbfs: number,
    clipped: boolean
  ): MeterStatus {
    if (clipped || dbfs >= this.clippingDbfs) {
      return "clipping";
    }

    if (dbfs >= this.warningDbfs) {
      return "warning";
    }

    return "normal";
  }
}
