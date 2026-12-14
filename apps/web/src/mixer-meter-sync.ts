import { MeterController } from "./meter-controller";
import { MixerController } from "./mixer-controller";

export class MixerMeterSync {
  private unsubscribe?: () => void;

  constructor(
    private readonly meters: MeterController,
    private readonly mixer: MixerController,
  ) {}

  start(): void {
    this.stop();

    this.unsubscribe = this.meters.subscribe((snapshot) => {
      const peak = snapshot.stereo
        ? Math.max(
            snapshot.stereo.left.peakDbfs,
            snapshot.stereo.right.peakDbfs,
          )
        : snapshot.mono?.peakDbfs ?? -Infinity;

      const rms = snapshot.stereo
        ? Math.max(
            snapshot.stereo.left.rmsDbfs,
            snapshot.stereo.right.rmsDbfs,
          )
        : snapshot.mono?.rmsDbfs ?? -Infinity;

      this.mixer.updateMeter(
        snapshot.id,
        {
          peakDb: peak,
          rmsDb: rms,
          clipping: snapshot.clipping,
        },
      );
    });
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  dispose(): void {
    this.stop();
  }
        }
