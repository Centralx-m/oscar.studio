// apps/web/src/mixer-console-store.ts //

import type {
  MixerUIChannel,
  MixerUIMaster,
} from "./mixer-ui-types";

export interface MixerConsoleSnapshot {
  channels: MixerUIChannel[];
  master: MixerUIMaster;
}

type Listener = (snapshot: MixerConsoleSnapshot) => void;

export class MixerConsoleStore {
  private snapshot: MixerConsoleSnapshot;
  private listeners = new Set<Listener>();

  constructor(initial: MixerConsoleSnapshot) {
    this.snapshot = initial;
  }

  getSnapshot = (): MixerConsoleSnapshot => this.snapshot;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  updateChannel(
    channelId: string,
    update: Partial<MixerUIChannel>,
  ): void {
    this.commit({
      ...this.snapshot,
      channels: this.snapshot.channels.map((channel) =>
        channel.id === channelId
          ? { ...channel, ...update }
          : channel,
      ),
    });
  }

  updateMaster(update: Partial<MixerUIMaster>): void {
    this.commit({
      ...this.snapshot,
      master: {
        ...this.snapshot.master,
        ...update,
      },
    });
  }

  updateMeter(
    channelId: string,
    meter: MixerUIChannel["meter"],
  ): void {
    this.updateChannel(channelId, { meter });
  }

  replaceChannels(channels: MixerUIChannel[]): void {
    this.commit({
      ...this.snapshot,
      channels,
    });
  }

  private commit(next: MixerConsoleSnapshot): void {
    this.snapshot = next;

    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }
}
