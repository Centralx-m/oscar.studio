
import type { MixerSendConfig } from "./mixer-types";

export class MixerSend {
  readonly id: string;
  readonly targetId: string;

  private level: number;
  private preFader: boolean;
  private enabled: boolean;

  constructor(config: MixerSendConfig) {
    if (!config.id.trim() || !config.targetId.trim()) {
      throw new Error("Send ID and target ID are required.");
    }

    this.id = config.id;
    this.targetId = config.targetId;

    this.level = this.validateLevel(config.level);
    this.preFader = config.preFader;
    this.enabled = config.enabled;
  }

  setLevel(level: number): void {
    this.level = this.validateLevel(level);
  }

  setPreFader(preFader: boolean): void {
    this.preFader = preFader;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Calculate the send's effective linear gain.
   */
  calculateGain(channelGain: number): number {
    if (!this.enabled) return 0;

    if (!Number.isFinite(channelGain) || channelGain < 0) {
      throw new RangeError("Invalid channel gain.");
    }

    return this.preFader
      ? this.level
      : this.level * channelGain;
  }

  getConfig(): MixerSendConfig {
    return {
      id: this.id,
      targetId: this.targetId,
      level: this.level,
      preFader: this.preFader,
      enabled: this.enabled,
    };
  }

  private validateLevel(level: number): number {
    if (!Number.isFinite(level) || level < 0 || level > 2) {
      throw new RangeError(
        "Send level must be between 0 and 2."
      );
    }

    return level;
  }
}
