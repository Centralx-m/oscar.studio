import { MixerAudioGraph } from "./mixer-audio-graph";
import { MixerAudioAdapter } from "./mixer-audio-adapter";
import { MixerController } from "./mixer-controller";
import { MeterController } from "./meter-controller";
import { MixerMeterSync } from "./mixer-meter-sync";

export class MixerAudioController {
  readonly graph: MixerAudioGraph;
  readonly adapter: MixerAudioAdapter;
  readonly meterSync: MixerMeterSync;

  private initialized = false;

  constructor(
    context: AudioContext,
    mixer: MixerController,
    meters: MeterController,
  ) {
    this.graph = new MixerAudioGraph(context);
    this.adapter = new MixerAudioAdapter(
      mixer,
      this.graph,
    );

    this.meterSync = new MixerMeterSync(
      meters,
      mixer,
    );
  }

  initialize(): void {
    if (this.initialized) return;

    this.meterSync.start();
    this.initialized = true;
  }

  createChannel(id: string): void {
    this.graph.addChannel(id);
  }

  createBus(id: string): void {
    this.graph.addBus(id);
  }

  createReturn(id: string): void {
    this.graph.addReturn(id);
  }

  attachInstrument(
    channelId: string,
    instrumentOutput: AudioNode,
  ): void {
    this.adapter.attachSource(
      channelId,
      instrumentOutput,
    );
  }

  routeChannelToMaster(channelId: string): void {
    this.graph.connectChannelToMaster(channelId);
  }

  routeChannelToBus(
    channelId: string,
    busId: string,
  ): void {
    this.graph.connectChannelToBus(
      channelId,
      busId,
    );
  }

  routeBusToMaster(busId: string): void {
    this.graph.connectBusToMaster(busId);
  }

  routeReturnToMaster(returnId: string): void {
    this.graph.connectReturnToMaster(returnId);
  }

  dispose(): void {
    this.meterSync.dispose();
    this.graph.dispose();
    this.initialized = false;
  }
}
