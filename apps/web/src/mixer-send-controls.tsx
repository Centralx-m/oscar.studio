// apps/web/src/mixer-send-controls.tsx //

import React from "react";
import type { MixerUISend } from "./mixer-ui-types";

interface MixerSendControlsProps {
  sends: MixerUISend[];
  onLevelChange: (sendId: string, levelDb: number) => void;
  onToggle: (sendId: string, enabled: boolean) => void;
}

export function MixerSendControls({
  sends,
  onLevelChange,
  onToggle,
}: MixerSendControlsProps) {
  return (
    <section className="ovs-sends">
      <div className="ovs-section-heading">
        <span>AUX SENDS</span>
        <span>{sends.length}</span>
      </div>

      {sends.length === 0 && (
        <div className="ovs-empty">
          No sends assigned
        </div>
      )}

      {sends.map((send) => (
        <div className="ovs-send" key={send.id}>
          <button
            type="button"
            className={`ovs-send__toggle ${
              send.enabled ? "is-active" : ""
            }`}
            onClick={() => {
              onToggle(send.id, !send.enabled);
            }}
            aria-pressed={send.enabled}
          >
            {send.enabled ? "ON" : "OFF"}
          </button>

          <div className="ovs-send__details">
            <div className="ovs-send__heading">
              <span>{send.name}</span>
              <span>{send.preFader ? "PRE" : "POST"}</span>
            </div>

            <input
              type="range"
              min={-60}
              max={6}
              step={0.1}
              value={send.levelDb}
              disabled={!send.enabled}
              onChange={(event) => {
                onLevelChange(
                  send.id,
                  Number(event.target.value),
                );
              }}
              aria-label={`${send.name} send level`}
            />
          </div>

          <output className="ovs-send__value">
            {send.levelDb <= -60
              ? "-∞"
              : send.levelDb.toFixed(1)}
          </output>
        </div>
      ))}
    </section>
  );
}
