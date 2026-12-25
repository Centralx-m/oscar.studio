import { describe, expect, it } from "vitest";
import { MixerAudioGraph } from "./mixer-audio-graph";

class FakeParam {
  value = 1;
  setTargetAtTime(value: number) { this.value = value; }
}

class FakeNode {
  readonly gain = new FakeParam();
  readonly pan = new FakeParam();
  readonly connections = new Set<FakeNode>();

  constructor(readonly context: FakeContext) {}

  connect(destination: FakeNode) {
    this.connections.add(destination);
    return destination;
  }

  disconnect(destination?: FakeNode) {
    if (destination) this.connections.delete(destination);
    else this.connections.clear();
  }
}

class FakeContext {
  readonly currentTime = 0;
  readonly destination = new FakeNode(this);

  createGain() { return new FakeNode(this); }
  createStereoPanner() { return new FakeNode(this); }
}

describe("MixerAudioGraph", () => {
  it("rejects empty IDs and duplicate IDs across mixer entity types", () => {
    const context = new FakeContext();
    const graph = new MixerAudioGraph(context as unknown as AudioContext);

    expect(() => graph.addChannel("")).toThrow("channel ID is required");
    graph.addChannel("lead");
    expect(() => graph.addBus("lead")).toThrow('Mixer ID "lead" is already in use');
    expect(() => graph.addReturn("lead")).toThrow('Mixer ID "lead" is already in use');
  });

  it("rejects connections that use another AudioContext", () => {
    const context = new FakeContext();
    const otherContext = new FakeContext();
    const graph = new MixerAudioGraph(context as unknown as AudioContext);

    expect(() => graph.connect(
      "external",
      new FakeNode(otherContext) as unknown as AudioNode,
      context.destination as unknown as AudioNode,
    )).toThrow("Mixer connections must use nodes from this AudioContext");
  });

  it("removes incoming bus routes without matching similarly named buses", () => {
    const context = new FakeContext();
    const graph = new MixerAudioGraph(context as unknown as AudioContext);
    graph.addChannel("voice");
    graph.addBus("music");
    graph.addBus("music-main");

    graph.connectChannelToBus("voice", "music");
    graph.removeBus("music-main");

    expect(graph.snapshot().connections).toContain("channel:voice:bus:music");
    graph.removeBus("music");

    expect(graph.snapshot().connections).toEqual([]);
  });

  it("removes only the exact channel ID when IDs share a prefix", () => {
    const context = new FakeContext();
    const graph = new MixerAudioGraph(context as unknown as AudioContext);
    graph.addChannel("track-1");
    graph.addChannel("track-10");

    graph.connectChannelToMaster("track-1");
    graph.connectChannelToMaster("track-10");
    graph.removeChannel("track-1");

    expect(graph.snapshot().connections).toEqual(["channel:track-10:master"]);
    expect(graph.snapshot().channels).toEqual(["track-10"]);
  });
});
