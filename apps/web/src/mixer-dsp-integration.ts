// apps/web/src/mixer-dsp-integration.ts //

import type { MixerDSPRegistry } from "./mixer-dsp-registry";
import type { MixerChannelOutputBridge } from "./mixer-channel-output-bridge";

import { MixerSoloManager } from "./mixer-solo-manager";
import { MixerChannelOutputBridge as OutputBridge } from "./mixer-channel-output-bridge";

export class MixerDSPIntegration {
  readonly soloManager = new MixerSoloManager();

  private bridges = new Map<string, MixerChannelOutputBridge>();
  private disposed = false;

  constructor(
    private readonly registry: MixerDSPRegistry,
    private readonly context: AudioContext,
  ) {}

  attachChannel(
    channelId: string,
    options: { soloSafe?: boolean } = {},
  ): MixerChannelOutputBridge {
    this.assertActive();

    if (this.bridges.has(channelId)) {
      throw new Error(`Channel already integrated: ${channelId}`);
    }

    const channel = this.registry.getChannel(channelId);

    if (!channel) {
      throw new Error(`Channel not found: ${channelId}`);
    }

    const bridge = new OutputBridge(
      this.context,
      channel.output,
      this.registry.master.input,
    );

    this.bridges.set(channelId, bridge);

    this.soloManager.register({
      id: channelId,
      soloSafe: options.soloSafe ?? false,
      setSoloGate: (audible) => {
        bridge.setSoloAudible(audible);
      },
    });

    return bridge;
  }

  getBridge(
    channelId: string,
  ): MixerChannelOutputBridge | undefined {
    return this.bridges.get(channelId);
  }

  setSolo(channelId: string, enabled: boolean): void {
    this.soloManager.setSolo(channelId, enabled);
  }

  setSoloSafe(channelId: string, enabled: boolean): void {
    this.soloManager.setSoloSafe(channelId, enabled);
  }

  removeChannel(channelId: string): void {
    const bridge = this.bridges.get(channelId);
    if (!bridge) return;

    this.soloManager.unregister(channelId);
    bridge.dispose();
    this.bridges.delete(channelId);
  }

  dispose(): void {
    if (this.disposed) return;

    for (const id of [...this.bridges.keys()]) {
      this.removeChannel(id);
    }

    this.soloManager.dispose();
    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Mixer DSP integration has been disposed");
    }
  }
}
