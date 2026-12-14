// apps/web/src/mixer-console-container.tsx //

import React, {
  useMemo,
  useSyncExternalStore,
} from "react";

import type {
  MixerChannelCallbacks,
} from "./mixer-ui-types";

import type { MixerConsoleStore } from "./mixer-console-store";
import type { MixerConsoleAdapter } from "./mixer-console-adapter";

import { MixerConsole } from "./mixer-console";

interface MixerConsoleContainerProps {
  store: MixerConsoleStore;
  adapter: MixerConsoleAdapter;
}

export function MixerConsoleContainer({
  store,
  adapter,
}: MixerConsoleContainerProps) {
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  const callbacks = useMemo<MixerChannelCallbacks>(
    () => ({
      onFaderChange: (id, value) => {
        adapter.setChannelFader(id, value);
      },

      onPanChange: (id, value) => {
        adapter.setChannelPan(id, value);
      },

      onMuteChange: (id, muted) => {
        adapter.setChannelMute(id, muted);
      },

      onSoloChange: (id, solo) => {
        const channel = store.getSnapshot().channels.find(
          (item) => item.id === id,
        );

        if (!channel) return;

        store.updateChannel(id, { solo });

        // Solo routing is handled by the mixer solo manager.
        window.dispatchEvent(
          new CustomEvent("ovs:mixer:solo-change", {
            detail: { channelId: id, solo },
          }),
        );
      },

      onInsertToggle: (channelId, insertId, enabled) => {
        adapter.setInsertEnabled(
          channelId,
          insertId,
          enabled,
        );
      },

      onSendChange: (channelId, sendId, levelDb) => {
        adapter.setSendLevel(
          channelId,
          sendId,
          levelDb,
        );
      },

      onSendToggle: (channelId, sendId, enabled) => {
        adapter.setSendEnabled(
          channelId,
          sendId,
          enabled,
        );
      },
    }),
    [adapter, store],
  );

  return (
    <MixerConsole
      channels={snapshot.channels}
      master={snapshot.master}
      callbacks={callbacks}
      onMasterFaderChange={(value) => {
        adapter.setMasterFader(value);
      }}
      onMasterMuteChange={(muted) => {
        adapter.setMasterMute(muted);
      }}
    />
  );
}
