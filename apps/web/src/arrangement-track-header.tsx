// apps/web/src/arrangement-track-header.tsx //

import React from "react";
import type { ArrangementViewTrack } from "./arrangement-view-types";

export interface ArrangementTrackHeaderProps {
  track: ArrangementViewTrack;
  height: number;
  onMute?: (id: string, muted: boolean) => void;
  onSolo?: (id: string, solo: boolean) => void;
  onArm?: (id: string, armed: boolean) => void;
  onCollapse?: (id: string, collapsed: boolean) => void;
  onVolumeChange?: (id: string, volumeDb: number) => void;
  onPanChange?: (id: string, pan: number) => void;
}

export function ArrangementTrackHeader({
  track,
  height,
  onMute,
  onSolo,
  onArm,
  onCollapse,
  onVolumeChange,
  onPanChange,
}: ArrangementTrackHeaderProps) {
  return (
    <div
      className="ovs-track-header"
      style={{
        height,
        borderLeftColor: track.color ?? "#667085",
      }}
    >
      <div className="ovs-track-title-row">
        <button
          className="ovs-collapse-button"
          title={track.collapsed ? "Expand track" : "Collapse track"}
          onClick={() =>
            onCollapse?.(track.id, !track.collapsed)
          }
        >
          {track.collapsed ? "›" : "⌄"}
        </button>

        <strong title={track.name}>{track.name}</strong>
      </div>

      <div className="ovs-track-buttons">
        <button
          className={track.muted ? "active mute" : ""}
          onClick={() => onMute?.(track.id, !track.muted)}
          title="Mute track"
        >
          M
        </button>

        <button
          className={track.solo ? "active solo" : ""}
          onClick={() => onSolo?.(track.id, !track.solo)}
          title="Solo track"
        >
          S
        </button>

        <button
          className={track.armed ? "active arm" : ""}
          onClick={() => onArm?.(track.id, !track.armed)}
          title="Arm track for recording"
        >
          R
        </button>
      </div>

      <div className="ovs-track-controls">
        <label>
          <span>VOL</span>
          <input
            type="range"
            min="-60"
            max="6"
            step="0.1"
            value={track.volumeDb}
            onChange={(event) =>
              onVolumeChange?.(
                track.id,
                Number(event.target.value),
              )
            }
            aria-label={`${track.name} volume`}
          />
        </label>

        <label>
          <span>PAN</span>
          <input
            type="range"
            min="-1"
            max="1"
            step="0.01"
            value={track.pan}
            onChange={(event) =>
              onPanChange?.(
                track.id,
                Number(event.target.value),
              )
            }
            aria-label={`${track.name} pan`}
          />
        </label>
      </div>
    </div>
  );
}
