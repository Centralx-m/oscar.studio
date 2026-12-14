// apps/web/src/mixer-console-adapter.ts //

import type { MixerConsoleStore } from "./mixer-console-store";
import type { MixerDSPRegistry } from "./mixer-dsp-registry";

export class MixerConsoleAdapter {
  constructor(
    private readonly registry: MixerDSPRegistry,
    private readonly store: MixerConsoleStore,
  ) {}

  setChannelFader(channelId: string, value: number): void {
    this.registry.getChannel(channelId)?.setFaderDb(value);
    this.store.updateChannel(channelId, { faderDb: value });
  }

  setChannelPan(channelId: string, value: number): void {
    this.registry.getChannel(channelId)?.setPan(value);
    this.store.updateChannel(channelId, { pan: value });
  }

  setChannelMute(channelId: string, muted: boolean): void {
    this.registry.getChannel(channelId)?.setMuted(muted);
    this.store.updateChannel(channelId, { muted });
  }

  setMasterFader(value: number): void {
    this.registry.master.setFaderDb(value);
    this.store.updateMaster({ faderDb: value });
  }

  setMasterMute(muted: boolean): void {
    this.registry.master.setMuted(muted);
    this.store.updateMaster({ muted });
  }

  setInsertEnabled(
    channelId: string,
    insertId: string,
    enabled: boolean,
  ): void {
    const channel = this.store.getSnapshot().channels.find(
      (item) => item.id === channelId,
    );

    if (!channel) return;

    const inserts = channel.inserts.map((insert) =>
      insert.id === insertId
        ? { ...insert, enabled }
        : insert,
    );

    this.store.updateChannel(channelId, { inserts });
  }

  setSendLevel(
    channelId: string,
    sendId: string,
    levelDb: number,
  ): void {
    const channel = this.store.getSnapshot().channels.find(
      (item) => item.id === channelId,
    );

    const send = channel?.sends.find(
      (item) => item.id === sendId,
    );

    if (!send) return;

    this.registry
      .getChannel(channelId)
      ?.updateSend(sendId, levelDb, send.enabled);

    this.store.updateChannel(channelId, {
      sends: channel!.sends.map((item) =>
        item.id === sendId
          ? { ...item, levelDb }
          : item,
      ),
    });
  }

  setSendEnabled(
    channelId: string,
    sendId: string,
    enabled: boolean,
  ): void {
    const channel = this.store.getSnapshot().channels.find(
      (item) => item.id === channelId,
    );

    const send = channel?.sends.find(
      (item) => item.id === sendId,
    );

    if (!send) return;

    this.registry
      .getChannel(channelId)
      ?.updateSend(sendId, send.levelDb, enabled);

    this.store.updateChannel(channelId, {
      sends: channel!.sends.map((item) =>
        item.id === sendId
          ? { ...item, enabled }
          : item,
      ),
    });
  }
}
