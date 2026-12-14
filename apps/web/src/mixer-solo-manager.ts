// apps/web/src/mixer-solo-manager.ts //

export interface SoloChannelRegistration {
  id: string;
  soloSafe?: boolean;
  setSoloGate: (audible: boolean) => void;
}

export class MixerSoloManager {
  private channels = new Map<string, SoloChannelRegistration>();
  private soloed = new Set<string>();

  register(channel: SoloChannelRegistration): void {
    if (this.channels.has(channel.id)) {
      throw new Error(`Channel already registered: ${channel.id}`);
    }

    this.channels.set(channel.id, channel);
    this.recalculate();
  }

  unregister(channelId: string): void {
    this.channels.delete(channelId);
    this.soloed.delete(channelId);
    this.recalculate();
  }

  setSolo(channelId: string, enabled: boolean): void {
    if (!this.channels.has(channelId)) {
      throw new Error(`Unknown solo channel: ${channelId}`);
    }

    if (enabled) {
      this.soloed.add(channelId);
    } else {
      this.soloed.delete(channelId);
    }

    this.recalculate();
  }

  setSoloSafe(channelId: string, enabled: boolean): void {
    const channel = this.channels.get(channelId);
    if (!channel) throw new Error(`Unknown channel: ${channelId}`);

    this.channels.set(channelId, {
      ...channel,
      soloSafe: enabled,
    });

    this.recalculate();
  }

  clearSolo(): void {
    this.soloed.clear();
    this.recalculate();
  }

  getSoloedChannels(): string[] {
    return [...this.soloed];
  }

  isSoloActive(): boolean {
    return this.soloed.size > 0;
  }

  dispose(): void {
    this.soloed.clear();

    for (const channel of this.channels.values()) {
      channel.setSoloGate(true);
    }

    this.channels.clear();
  }

  private recalculate(): void {
    const soloActive = this.soloed.size > 0;

    for (const channel of this.channels.values()) {
      const audible =
        !soloActive ||
        this.soloed.has(channel.id) ||
        Boolean(channel.soloSafe);

      channel.setSoloGate(audible);
    }
  }
}
