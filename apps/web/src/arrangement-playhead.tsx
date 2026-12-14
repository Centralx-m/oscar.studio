// apps/web/src/arrangement-playhead.tsx //

import React, { useRef } from "react";

export interface ArrangementPlayheadProps {
  tick: number;
  pixelsPerTick: number;
  scrollX: number;
  height: number;
  onSeek?: (tick: number) => void;
}

export function ArrangementPlayhead({
  tick,
  pixelsPerTick,
  scrollX,
  height,
  onSeek,
}: ArrangementPlayheadProps) {
  const pointerStart = useRef<number | null>(null);

  const left = tick * pixelsPerTick - scrollX;

  return (
    <div
      className="ovs-playhead"
      style={{ left, height }}
      onPointerDown={(event) => {
        pointerStart.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (pointerStart.current === null) return;

        const rect = event.currentTarget.parentElement?.getBoundingClientRect();
        if (!rect) return;

        const x = event.clientX - rect.left;
        onSeek?.(Math.max(0, (x + scrollX) / pixelsPerTick));
      }}
      onPointerUp={() => {
        pointerStart.current = null;
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
      role="slider"
      aria-label="Arrangement playhead"
      aria-valuenow={tick}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") onSeek?.(Math.max(0, tick - 120));
        if (event.key === "ArrowRight") onSeek?.(tick + 120);
      }}
    >
      <div className="ovs-playhead-head" />
      <div className="ovs-playhead-line" />
    </div>
  );
}
