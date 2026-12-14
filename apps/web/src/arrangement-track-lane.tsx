// apps/web/src/arrangement-track-lane.tsx //

import React from "react";
import type {
  ArrangementToolMode,
  ArrangementViewClip,
} from "./arrangement-view-types";
import { ArrangementClipBlock } from "./arrangement-clip-block";

export interface ArrangementTrackLaneProps {
  trackId: string;
  clips: ArrangementViewClip[];
  width: number;
  height: number;
  pixelsPerTick: number;
  tool: ArrangementToolMode;
  onClipSelect?: (id: string, additive: boolean) => void;
  onClipMove?: (id: string, deltaTicks: number) => void;
  onClipResize?: (
    id: string,
    edge: "start" | "end",
    deltaTicks: number,
  ) => void;
  onAddClip?: (trackId: string, tick: number) => void;
}

export function ArrangementTrackLane({
  trackId,
  clips,
  width,
  height,
  pixelsPerTick,
  tool,
  onClipSelect,
  onClipMove,
  onClipResize,
  onAddClip,
}: ArrangementTrackLaneProps) {
  function handleDoubleClick(
    event: React.MouseEvent<HTMLDivElement>,
  ) {
    if (tool !== "draw") return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const tick = Math.max(0, x / pixelsPerTick);

    onAddClip?.(trackId, Math.round(tick));
  }

  return (
    <div
      className="ovs-track-lane"
      style={{ width, height }}
      onDoubleClick={handleDoubleClick}
    >
      <div className="ovs-lane-grid" />
      {clips.map((clip) => (
        <ArrangementClipBlock
          key={clip.id}
          clip={clip}
          pixelsPerTick={pixelsPerTick}
          onSelect={onClipSelect}
          onMove={onClipMove}
          onResize={onClipResize}
        />
      ))}
    </div>
  );
}
