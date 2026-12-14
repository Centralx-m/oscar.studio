// apps/web/src/arrangement-clip-block.tsx //

import React, { useRef } from "react";
import type { ArrangementViewClip } from "./arrangement-view-types";

export interface ArrangementClipBlockProps {
  clip: ArrangementViewClip;
  pixelsPerTick: number;
  onSelect?: (id: string, additive: boolean) => void;
  onMove?: (id: string, deltaTicks: number) => void;
  onResize?: (
    id: string,
    edge: "start" | "end",
    deltaTicks: number,
  ) => void;
}

export function ArrangementClipBlock({
  clip,
  pixelsPerTick,
  onSelect,
  onMove,
  onResize,
}: ArrangementClipBlockProps) {
  const drag = useRef<{
    startX: number;
    mode: "move" | "start" | "end";
  } | null>(null);

  const width = Math.max(12, clip.durationTicks * pixelsPerTick);

  function beginDrag(
    event: React.PointerEvent<HTMLDivElement>,
    mode: "move" | "start" | "end",
  ) {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    drag.current = {
      startX: event.clientX,
      mode,
    };

    onSelect?.(clip.id, event.shiftKey);
  }

  function finishDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;

    const deltaPixels = event.clientX - drag.current.startX;
    const deltaTicks = Math.round(deltaPixels / pixelsPerTick);

    if (drag.current.mode === "move") {
      onMove?.(clip.id, deltaTicks);
    } else {
      onResize?.(
        clip.id,
        drag.current.mode,
        deltaTicks,
      );
    }

    drag.current = null;
  }

  return (
    <div
      className={[
        "ovs-clip",
        clip.selected ? "is-selected" : "",
        clip.muted ? "is-muted" : "",
        clip.kind === "audio" ? "is-audio" : "is-midi",
      ].join(" ")}
      style={{
        left: clip.startTick * pixelsPerTick,
        width,
        background: clip.color ?? undefined,
      }}
      onPointerDown={(event) => beginDrag(event, "move")}
      onPointerUp={finishDrag}
      onPointerCancel={() => {
        drag.current = null;
      }}
      title={`${clip.name} · ${clip.durationTicks} ticks`}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          onSelect?.(clip.id, event.shiftKey);
        }
      }}
    >
      <div
        className="ovs-clip-handle left"
        onPointerDown={(event) => beginDrag(event, "start")}
        onPointerUp={finishDrag}
      />
      <span className="ovs-clip-name">{clip.name}</span>
      <div
        className="ovs-clip-handle right"
        onPointerDown={(event) => beginDrag(event, "end")}
        onPointerUp={finishDrag}
      />
      {clip.muted && <span className="ovs-clip-muted">MUTED</span>}
    </div>
  );
}
