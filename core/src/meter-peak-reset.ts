
export interface PeakIndicatorState {
  peak: number;
  clipped: boolean;
  lastUpdated: number;
}

export class MeterPeakReset {
  private readonly states =
    new Map<string, PeakIndicatorState>();

  update(
    id: string,
    amplitude: number,
    clipped: boolean,
    now = Date.now()
  ): PeakIndicatorState {
    if (!id.trim()) {
      throw new Error("Meter ID cannot be empty.");
    }

    if (
      !Number.isFinite(amplitude) ||
      amplitude < 0
    ) {
      throw new RangeError("Invalid peak amplitude.");
    }

    const previous = this.states.get(id);

    const state: PeakIndicatorState = {
      peak: Math.max(previous?.peak ?? 0, amplitude),
      clipped: (previous?.clipped ?? false) || clipped,
      lastUpdated: now,
    };

    this.states.set(id, state);

    return { ...state };
  }

  get(id: string): PeakIndicatorState | undefined {
    const state = this.states.get(id);

    return state ? { ...state } : undefined;
  }

  reset(id: string): void {
    this.states.delete(id);
  }

  resetAll(): void {
    this.states.clear();
  }

  hasClipped(id: string): boolean {
    return this.states.get(id)?.clipped ?? false;
  }

  getClippedChannels(): string[] {
    return [...this.states.entries()]
      .filter(([, state]) => state.clipped)
      .map(([id]) => id);
  }
  }
            
