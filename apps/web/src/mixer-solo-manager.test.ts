// apps/web/src/mixer-solo-manager.test.ts //

import { describe, expect, it, vi } from "vitest";

import { MixerSoloManager } from "./mixer-solo-manager";

describe("MixerSoloManager", () => {
  it("keeps every channel audible when solo is inactive", () => {
    const manager = new MixerSoloManager();

    const first = vi.fn();
    const second = vi.fn();

    manager.register({
      id: "channel-1",
      setSoloGate: first,
    });

    manager.register({
      id: "channel-2",
      setSoloGate: second,
    });

    expect(first).toHaveBeenLastCalledWith(true);
    expect(second).toHaveBeenLastCalledWith(true);
  });

  it("mutes non-soloed channels when solo is active", () => {
    const manager = new MixerSoloManager();

    const first = vi.fn();
    const second = vi.fn();

    manager.register({
      id: "channel-1",
      setSoloGate: first,
    });

    manager.register({
      id: "channel-2",
      setSoloGate: second,
    });

    manager.setSolo("channel-1", true);

    expect(first).toHaveBeenLastCalledWith(true);
    expect(second).toHaveBeenLastCalledWith(false);
  });

  it("supports multiple soloed channels", () => {
    const manager = new MixerSoloManager();

    const first = vi.fn();
    const second = vi.fn();
    const third = vi.fn();

    manager.register({ id: "one", setSoloGate: first });
    manager.register({ id: "two", setSoloGate: second });
    manager.register({ id: "three", setSoloGate: third });

    manager.setSolo("one", true);
    manager.setSolo("two", true);

    expect(first).toHaveBeenLastCalledWith(true);
    expect(second).toHaveBeenLastCalledWith(true);
    expect(third).toHaveBeenLastCalledWith(false);
  });

  it("keeps solo-safe channels audible", () => {
    const manager = new MixerSoloManager();

    const solo = vi.fn();
    const safe = vi.fn();
    const ordinary = vi.fn();

    manager.register({
      id: "solo",
      setSoloGate: solo,
    });

    manager.register({
      id: "safe",
      soloSafe: true,
      setSoloGate: safe,
    });

    manager.register({
      id: "ordinary",
      setSoloGate: ordinary,
    });

    manager.setSolo("solo", true);

    expect(solo).toHaveBeenLastCalledWith(true);
    expect(safe).toHaveBeenLastCalledWith(true);
    expect(ordinary).toHaveBeenLastCalledWith(false);
  });

  it("restores all channels when solo is cleared", () => {
    const manager = new MixerSoloManager();

    const first = vi.fn();
    const second = vi.fn();

    manager.register({ id: "one", setSoloGate: first });
    manager.register({ id: "two", setSoloGate: second });

    manager.setSolo("one", true);
    manager.clearSolo();

    expect(first).toHaveBeenLastCalledWith(true);
    expect(second).toHaveBeenLastCalledWith(true);
    expect(manager.isSoloActive()).toBe(false);
  });

  it("throws when attempting to solo an unknown channel", () => {
    const manager = new MixerSoloManager();

    expect(() => {
      manager.setSolo("missing", true);
    }).toThrow("Unknown solo channel: missing");
  });

  it("removes unregistered channels from the solo set", () => {
    const manager = new MixerSoloManager();
    const first = vi.fn();
    const second = vi.fn();

    manager.register({ id: "one", setSoloGate: first });
    manager.register({ id: "two", setSoloGate: second });

    manager.setSolo("one", true);
    manager.unregister("one");

    expect(manager.getSoloedChannels()).toEqual([]);
    expect(second).toHaveBeenLastCalledWith(true);
  });
});
