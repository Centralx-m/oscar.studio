
import type { MeterSnapshot } from "./meter-types";

export interface MeterHistoryEntry {
  timestamp: number;
  peakDbfs: number;
  rmsDbfs: number;
  clipped: boolean;
}

export class MeterHistory {
  private readonly history =
    new Map<string, MeterHistoryEntry[]>();

  constructor(
    private readonly maxEntries = 600
  ) {
    if (
      !Number.isInteger(maxEntries) ||
      maxEntries < 1
    ) {
      throw new RangeError(
        "maxEntries must be a positive integer."
      );
    }
  }

  record(snapshot: MeterSnapshot): void {
    const readings = snapshot.channel === "mono"
      ? [snapshot.mono!]
      : [
          snapshot.stereo!.left,
          snapshot.stereo!.right,
        ];

    const peakDbfs = Math.max(
      ...readings.map((reading) => reading.peak.dbfs)
    );

    const rmsDbfs = Math.max(
      ...readings.map((reading) => reading.rms.dbfs)
    );

    const entry: MeterHistoryEntry = {
      timestamp: Date.now(),
      peakDbfs,
      rmsDbfs,
      clipped: readings.some(
        (reading) => reading.peak.clipped
      ),
    };

    const entries = this.history.get(snapshot.id) ?? [];

    entries.push(entry);

    if (entries.length > this.maxEntries) {
      entries.splice(0, entries.length - this.maxEntries);
    }

    this.history.set(snapshot.id, entries);
  }

  get(id: string): readonly MeterHistoryEntry[] {
    return [...(this.history.get(id) ?? [])];
  }

  getLatest(
    id: string
  ): MeterHistoryEntry | undefined {
    const entries = this.history.get(id);

    return entries?.[entries.length - 1];
  }

  clear(id?: string): void {
    if (id) {
      this.history.delete(id);
    } else {
      this.history.clear();
    }
  }

  getChannelIds(): string[] {
    return [...this.history.keys()];
  }
      }
      
