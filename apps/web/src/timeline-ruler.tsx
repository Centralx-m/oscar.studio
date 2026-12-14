// apps/web/src/timeline-ruler.tsx //

import React from "react";

export interface TimelineRulerProps {
  width: number;
  scrollX: number;
  pixelsPerTick: number;
  ticksPerBeat: number;
  beatsPerBar: number;
  height?: number;
  onSeek?: (tick: number) => void;
}

export function TimelineRuler({
  width,
  scrollX,
  pixelsPerTick,
  ticksPerBeat,
  beatsPerBar,
  height = 38,
  onSeek,
}: TimelineRulerProps) {
  const ticksPerBar = ticksPerBeat * beatsPerBar;
  const barWidth = ticksPerBar * pixelsPerTick;

  if (barWidth <= 0) return null;

  const firstBar = Math.max(
    0,
    Math.floor(scrollX / barWidth),
  );

  const lastBar = Math.ceil(
    (scrollX + width) / barWidth,
  );

  const bars = [];

  for (let bar = firstBar; bar <= lastBar; bar++) {
    const x = bar * barWidth - scrollX;

    bars.push(
      <div
        key={bar}
        className="ovs-ruler-bar"
        style={{ left: x, width: barWidth }}
        onClick={() => onSeek?.(bar * ticksPerBar)}
      >
        <span>{bar + 1}</span>
        {Array.from({ length: beatsPerBar - 1 }, (_, beat) => (
          <i
            key={beat}
            className="ovs-ruler-beat"
            style={{
              left: `${((beat + 1) / beatsPerBar) * 100}%`,
            }}
          />
        ))}
      </div>,
    );
  }

  return (
    <div
      className="ovs-timeline-ruler"
      style={{ width, height }}
    >
      {bars}
    </div>
  );
}
