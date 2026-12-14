// apps/web/src/mixer-channel-strip.tsx //

import React from "react";
import type {
  MixerUIChannel,
  MixerChannelCallbacks,
} from "./mixer-ui-types";

import { MixerMeterDisplay } from "./mixer-meter-display";
import { MixerFaderControl } from "./mixer-fader-control";
import { MixerPanControl } from "./mixer-pan-control";
import { MixerInsertSlots } from "./mixer-insert-slots";
import { MixerSendControls } from "./mixer-send-controls";
import { MixerEffectsPanel } from "./mixer-effects-panel";

interface MixerChannelStripProps {
  channel: MixerUIChannel;
  callbacks: MixerChannelCallbacks;
  showDetails?: boolean;
}

export function MixerChannelStrip({
  channel,
  callbacks,
  showDetails = true,
}: MixerChannelStripProps) {
  return (
    <article
      className={`ovs-channel ${
        channel.muted ? "is-muted" : ""
      }`}
      style={{
        "--channel-color": channel.color ?? "#48c7a5",
      } as React.CSSProperties}
    >
      <header className="ovs-channel__header">
        <span className="ovs-channel__number">
          CH
        </span>

        <strong title={channel.name}>
          {channel.name}
        </strong>

        <span className="ovs-channel__indicator" />
      </header>

      <div className="ovs-channel__meter-area">
        <MixerMeterDisplay
          meter={channel.meter}
          label={`${channel.name} stereo meter`}
        />
      </div>

      <MixerPanControl
        value={channel.pan}
        onChange={(value) => {
          callbacks.onPanChange(channel.id, value);
        }}
      />

      <div className="ovs-channel__fader-area">
        <MixerFaderControl
          value={channel.faderDb}
          onChange={(value) => {
            callbacks.onFaderChange(channel.id, value);
          }}
          label={`${channel.name} fader`}
        />
      </div>

      <div className="ovs-channel__buttons">
        <button
          type="button"
          className={`ovs-channel__button ovs-channel__mute ${
            channel.muted ? "is-active" : ""
          }`}
          onClick={() => {
            callbacks.onMuteChange(
              channel.id,
              !channel.muted,
            );
          }}
          aria-pressed={channel.muted}
        >
          M
        </button>

        <button
          type="button"
          className={`ovs-channel__button ovs-channel__solo ${
            channel.solo ? "is-active" : ""
          }`}
          onClick={() => {
            callbacks.onSoloChange(
              channel.id,
              !channel.solo,
            );
          }}
          aria-pressed={channel.solo}
        >
          S
        </button>
      </div>

      <footer className="ovs-channel__footer">
        <span>FADER</span>
        <strong>
          {channel.faderDb <= -60
            ? "-∞"
            : channel.faderDb.toFixed(1)}
        </strong>
      </footer>

      {showDetails && (
        <div className="ovs-channel__details">
          <MixerInsertSlots
            inserts={channel.inserts}
            onToggle={(insertId, enabled) => {
              callbacks.onInsertToggle(
                channel.id,
                insertId,
                enabled,
              );
            }}
          />

          <MixerSendControls
            sends={channel.sends}
            onLevelChange={(sendId, levelDb) => {
              callbacks.onSendChange(
                channel.id,
                sendId,
                levelDb,
              );
            }}
            onToggle={(sendId, enabled) => {
              callbacks.onSendToggle(
                channel.id,
                sendId,
                enabled,
              );
            }}
          />

          <MixerEffectsPanel />
        </div>
      )}
    </article>
  );
}
