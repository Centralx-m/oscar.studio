import { AudioChannelStrip } from "./audio-channel-strip";
import { AudioBus } from "./audio-bus";
import { AudioReturn } from "./audio-return";
import { AudioMasterBus } from "./audio-master-bus";

export class MixerAudioGraph {
  readonly master: AudioMasterBus;

  private readonly channels = new Map<string, AudioChannelStrip>();
  private readonly buses = new Map<string, AudioBus>();
  private readonly returns = new Map<string, AudioReturn>();

  private readonly edges = new Map<string, {
    source: AudioNode;
    destination: AudioNode;
  }>();

  constructor(
    readonly context: AudioContext,
    destination: AudioNode = context.destination,
  ) {
    this.master = new AudioMasterBus(context, destination);
  }

  addChannel(id: string): AudioChannelStrip {
    this.assertAvailableId(id, "channel");

    const channel = new AudioChannelStrip(this.context, id);
    this.channels.set(id, channel);
    return channel;
  }

  addBus(id: string): AudioBus {
    this.assertAvailableId(id, "bus");

    const bus = new AudioBus(this.context, id);
    this.buses.set(id, bus);
    return bus;
  }

  addReturn(id: string): AudioReturn {
    this.assertAvailableId(id, "return");

    const audioReturn = new AudioReturn(this.context, id);
    this.returns.set(id, audioReturn);
    return audioReturn;
  }

  getChannel(id: string): AudioChannelStrip | undefined {
    return this.channels.get(id);
  }

  getBus(id: string): AudioBus | undefined {
    return this.buses.get(id);
  }

  getReturn(id: string): AudioReturn | undefined {
    return this.returns.get(id);
  }

  connect(
    connectionId: string,
    source: AudioNode,
    destination: AudioNode,
  ): void {
    if (!connectionId.trim()) {
      throw new Error("Connection ID is required.");
    }
    if (this.edges.has(connectionId)) {
      throw new Error(`Connection already exists: ${connectionId}`);
    }
    if (source.context !== this.context || destination.context !== this.context) {
      throw new Error("Mixer connections must use nodes from this AudioContext.");
    }

    source.connect(destination);

    this.edges.set(connectionId, {
      source,
      destination,
    });
  }

  disconnect(connectionId: string): void {
    const edge = this.edges.get(connectionId);
    if (!edge) return;

    edge.source.disconnect(edge.destination);
    this.edges.delete(connectionId);
  }

  connectChannelToMaster(channelId: string): void {
    const channel = this.requireChannel(channelId);

    this.connect(
      `channel:${channelId}:master`,
      channel.output,
      this.master.input,
    );
  }

  connectChannelToBus(
    channelId: string,
    busId: string,
  ): void {
    const channel = this.requireChannel(channelId);
    const bus = this.requireBus(busId);

    this.connect(
      `channel:${channelId}:bus:${busId}`,
      channel.output,
      bus.input,
    );
  }

  connectBusToMaster(busId: string): void {
    const bus = this.requireBus(busId);

    this.connect(
      `bus:${busId}:master`,
      bus.output,
      this.master.input,
    );
  }

  connectReturnToMaster(returnId: string): void {
    const audioReturn = this.requireReturn(returnId);

    this.connect(
      `return:${returnId}:master`,
      audioReturn.output,
      this.master.input,
    );
  }

  removeChannel(id: string): void {
    const channel = this.channels.get(id);
    if (!channel) return;

    this.removeEdgesFor(`channel:${id}`);
    channel.dispose();
    this.channels.delete(id);
  }

  removeBus(id: string): void {
    const bus = this.buses.get(id);
    if (!bus) return;

    this.removeEdgesFor(`bus:${id}`);
    bus.dispose();
    this.buses.delete(id);
  }

  removeReturn(id: string): void {
    const audioReturn = this.returns.get(id);
    if (!audioReturn) return;

    this.removeEdgesFor(`return:${id}`);
    audioReturn.dispose();
    this.returns.delete(id);
  }

  snapshot() {
    return {
      channels: [...this.channels.keys()],
      buses: [...this.buses.keys()],
      returns: [...this.returns.keys()],
      connections: [...this.edges.keys()],
    };
  }

  dispose(): void {
    for (const id of [...this.edges.keys()]) {
      this.disconnect(id);
    }

    for (const channel of this.channels.values()) {
      channel.dispose();
    }

    for (const bus of this.buses.values()) {
      bus.dispose();
    }

    for (const audioReturn of this.returns.values()) {
      audioReturn.dispose();
    }

    this.channels.clear();
    this.buses.clear();
    this.returns.clear();

    this.master.dispose();
  }

  private assertAvailableId(id: string, kind: string): void {
    if (!id.trim()) {
      throw new Error(`${kind} ID is required.`);
    }

    if (
      this.channels.has(id) ||
      this.buses.has(id) ||
      this.returns.has(id)
    ) {
      throw new Error(`Mixer ID "${id}" is already in use.`);
    }
  }

  private requireChannel(id: string): AudioChannelStrip {
    const item = this.channels.get(id);
    if (!item) throw new Error(`Unknown channel: ${id}`);
    return item;
  }

  private requireBus(id: string): AudioBus {
    const item = this.buses.get(id);
    if (!item) throw new Error(`Unknown bus: ${id}`);
    return item;
  }

  private requireReturn(id: string): AudioReturn {
    const item = this.returns.get(id);
    if (!item) throw new Error(`Unknown return: ${id}`);
    return item;
  }

  private removeEdgesFor(prefix: string): void {
    for (const id of this.edges.keys()) {
      if (
        id.startsWith(`${prefix}:`) ||
        id.includes(`:${prefix}:`) ||
        id.endsWith(`:${prefix}`)
      ) {
        this.disconnect(id);
      }
    }
  }
}
