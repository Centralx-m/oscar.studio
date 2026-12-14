
import type {
  MixerChannelConfig,
  MixerBusConfig,
  MixerMasterState,
  MixerSnapshot,
} from "./mixer-types";

import { MixerChannel } from "./mixer-channel";
import { MixerBus } from "./mixer-bus";
import { MixerRoutingGraph } from "./mixer-routing-graph";
import { MixerSoloManager } from "./mixer-solo-manager";

import { MixerFader } from "./mixer-fader";

export class MixerEngine {
  private readonly channels =
    new Map<string, MixerChannel>();

  private readonly buses =
    new Map<string, MixerBus>();

  readonly routing = new MixerRoutingGraph();

  private readonly soloManager = new MixerSoloManager();
  private readonly masterFader = new MixerFader();

  private masterMuted = false;

  constructor() {
    this.routing.addNode("master");
  }

  addChannel(config: MixerChannelConfig): void {
    if (
      this.channels.has(config.id) ||
      this.buses.has(config.id) ||
      config.id === "master"
    ) {
      throw new Error(`Mixer ID "${config.id}" already exists.`);
    }

    const channel = new MixerChannel(config);

    this.channels.set(config.id, channel);
    this.routing.addNode(config.id);

    this.routing.connect(
      config.id,
      config.output.targetId
    );
  }

  removeChannel(id: string): void {
    if (!this.channels.has(id)) return;

    this.channels.delete(id);
    this.routing.removeNode(id);

    for (const bus of this.buses.values()) {
      bus.removeChannel(id);
    }
  }

  addBus(config: MixerBusConfig): void {
    if (
      this.channels.has(config.id) ||
      this.buses.has(config.id) ||
      config.id === "master"
    ) {
      throw new Error(`Mixer ID "${config.id}" already exists.`);
    }

    const bus = new MixerBus(config);

    this.buses.set(config.id, bus);
    this.routing.addNode(config.id);

    this.routing.connect(
      config.id,
      config.output.targetId
    );
  }

  removeBus(id: string): void {
    if (!this.buses.has(id)) return;

    this.buses.delete(id);
    this.routing.removeNode(id);
  }

  setChannelGain(id: string, gain: number): void {
    this.getChannel(id).setGain(gain);
  }

  setChannelPan(id: string, pan: number): void {
    this.getChannel(id).setPan(pan);
  }

  setChannelMute(id: string, muted: boolean): void {
    this.getChannel(id).setMute(muted);
  }

  setChannelSolo(id: string, solo: boolean): void {
    this.getChannel(id).setSolo(solo);
  }

  setMasterGain(gain: number): void {
    this.masterFader.setGain(gain);
  }

  setMasterGainDb(db: number): void {
    this.masterFader.setDb(db);
  }

  setMasterMute(muted: boolean): void {
    this.masterMuted = muted;
  }

  connect(sourceId: string, targetId: string): void {
    const channel = this.channels.get(sourceId);
    const bus = this.buses.get(sourceId);

    if (!channel && !bus) {
      throw new Error(`Source "${sourceId}" not found.`);
    }

    // Validate and remove the previous route only
    // after the new route is known to be valid.
    this.assertTargetExists(targetId);

    const previousTarget = channel
      ? channel.getConfig().output.targetId
      : bus!.getConfig().output.targetId;

    this.routing.disconnect(sourceId, previousTarget);
    this.routing.connect(sourceId, targetId);

    if (channel) {
      channel.setOutput({
        type: targetId === "master" ? "master" : "bus",
        targetId,
      });
    } else {
      bus!.setOutput({
        type: targetId === "master" ? "master" : "bus",
        targetId,
      });
    }
  }

  setMeter(
    id: string,
    peakDbfs: number,
    rmsDbfs: number
  ): void {
    this.getChannel(id).updateMeter(
      peakDbfs,
      rmsDbfs
    );
  }

  getSnapshot(): MixerSnapshot {
    const configs = [...this.channels.values()].map(
      (channel) => channel.getConfig()
    );

    const audibility = this.soloManager.getAudibility(configs);

    const channelStates = [...this.channels.values()].map(
      (channel) =>
        channel.getState(
          audibility.get(channel.id) ?? false
        )
    );

    return {
      channels: channelStates,
      buses: [...this.buses.values()].map(
        (bus) => bus.getConfig()
      ),
      master: this.getMasterState(),
      timestamp: Date.now(),
    };
  }

  getMasterState(): MixerMasterState {
    return {
      gain: this.masterFader.getGain(),
      muted: this.masterMuted,
      peakDbfs: Number.NEGATIVE_INFINITY,
      rmsDbfs: Number.NEGATIVE_INFINITY,
    };
  }

  dispose(): void {
    this.channels.clear();
    this.buses.clear();
    this.routing.clear();
  }

  private getChannel(id: string): MixerChannel {
    const channel = this.channels.get(id);

    if (!channel) {
      throw new Error(`Channel "${id}" not found.`);
    }

    return channel;
  }

  private assertTargetExists(id: string): void {
    if (
      id !== "master" &&
      !this.channels.has(id) &&
      !this.buses.has(id)
    ) {
      throw new Error(`Routing target "${id}" not found.`);
    }
  }
}
