// apps/web/src/mixer-console.tsx //

import React from "react";

import type {
  MixerUIChannel,
  MixerUIMaster,
  MixerChannelCallbacks,
} from "./mixer-ui-types";

import { MixerChannelStrip } from "./mixer-channel-strip";
import { MixerMeterDisplay } from "./mixer-meter-display";
import { MixerFaderControl } from "./mixer-fader-control";

interface MixerConsoleProps {
  channels: MixerUIChannel[];
  master: MixerUIMaster;
  callbacks: MixerChannelCallbacks;
  onMasterFaderChange: (value: number) => void;
  onMasterMuteChange: (muted: boolean) => void;
  showChannelDetails?: boolean;
}

export function MixerConsole({
  channels,
  master,
  callbacks,
  onMasterFaderChange,
  onMasterMuteChange,
  showChannelDetails = false,
}: MixerConsoleProps) {
  return (
    <main className="ovs-mixer">
      <header className="ovs-mixer__topbar">
        <div className="ovs-mixer__brand">
          <span className="ovs-mixer__logo">OV</span>

          <div>
            <strong>OSCAR VIBE</strong>
            <span>STUDIO MIXER</span>
          </div>
        </div>

        <div className="ovs-mixer__session">
          <span className="ovs-status-dot" />
          AUDIO ENGINE
          <strong>READY</strong>
        </div>

        <div className="ovs-mixer__channel-count">
          {channels.length} CHANNELS
        </div>
      </header>

      <div className="ovs-mixer__toolbar">
        <div>
          <span className="ovs-mixer__eyebrow">
            MIXING CONSOLE
          </span>
          <h2>Audio Mixer</h2>
        </div>

        <div className="ovs-mixer__toolbar-actions">
          <button
            type="button"
            className="ovs-toolbar-button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("ovs:mixer:toggle-details"),
              );
            }}
          >
            {showChannelDetails ? "Hide details" : "Show details"}
          </button>

          <span className="ovs-mixer__sample-rate">
            WEB AUDIO
          </span>
        </div>
      </div>

      <div className="ovs-mixer__workspace">
        <section className="ovs-mixer__channels">
          {channels.length === 0 ? (
            <div className="ovs-mixer__empty">
              <strong>No mixer channels</strong>
              <span>Create a channel to start mixing.</span>
            </div>
          ) : (
            channels.map((channel) => (
              <MixerChannelStrip
                key={channel.id}
                channel={channel}
                callbacks={callbacks}
                showDetails={showChannelDetails}
              />
            ))
          )}
        </section>

        <aside className="ovs-master">
          <header className="ovs-master__header">
            <span>MASTER</span>
            <strong>STEREO OUT</strong>
          </header>

          <div className="ovs-master__meter">
            <MixerMeterDisplay
              meter={master.meter}
              label="Master stereo output meter"
            />
          </div>

          <div className="ovs-master__gain-reduction">
            <span>GAIN REDUCTION</span>
            <strong>
              {(master.gainReductionDb ?? 0).toFixed(1)} dB
            </strong>
          </div>

          <div className="ovs-master__fader">
            <MixerFaderControl
              value={master.faderDb}
              onChange={onMasterFaderChange}
              label="Master fader"
            />
          </div>

          <button
            type="button"
            className={`ovs-master__mute ${
              master.muted ? "is-active" : ""
            }`}
            onClick={() => {
              onMasterMuteChange(!master.muted);
            }}
            aria-pressed={master.muted}
          >
            {master.muted ? "MASTER MUTED" : "MASTER ACTIVE"}
          </button>

          <div className="ovs-master__output">
            <span>OUTPUT</span>
            <strong>MAIN</strong>
          </div>
        </aside>
      </div>

      <footer className="ovs-mixer__footer">
        <span>OSCAR VIBE STUDIO</span>
        <span>PROFESSIONAL MIXING ENVIRONMENT</span>
        <span>{channels.length} ACTIVE STRIPS</span>
      </footer>
    </main>
  );
}
