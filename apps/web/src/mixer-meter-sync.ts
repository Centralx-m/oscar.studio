export interface MixerMeterReading {
  id: string;
  peakDb: number;
  rmsDb: number;
  clipping: boolean;
}

export type MeterSubscription = (
  listener: (reading: MixerMeterReading) => void,
) => () => void;

export type MixerMeterUpdate = (
  reading: MixerMeterReading,
) => void;

export class MixerMeterSync {
  private unsubscribe?: () => void;

  constructor(
    private readonly subscribeToMeters: MeterSubscription,
    private readonly updateMixer: MixerMeterUpdate,
  ) {}

  start(): void {
    this.stop();

    this.unsubscribe = this.subscribeToMeters(
      (reading) => {
        this.updateMixer(reading);
      },
    );
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  dispose(): void {
    this.stop();
  }
}
