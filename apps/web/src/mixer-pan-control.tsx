// apps/web/src/mixer-pan-control.tsx //

import React from "react";

interface MixerPanControlProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

function formatPan(value: number): string {
  if (Math.abs(value) < 0.01) return "C";

  const percentage = Math.round(Math.abs(value) * 100);

  return value < 0
    ? `L ${percentage}`
    : `R ${percentage}`;
}

export function MixerPanControl({
  value,
  onChange,
  disabled = false,
}: MixerPanControlProps) {
  return (
    <div className="ovs-pan">
      <div className="ovs-pan__labels">
        <span>L</span>
        <span>C</span>
        <span>R</span>
      </div>

      <input
        className="ovs-pan__range"
        type="range"
        min={-1}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
        aria-label="Stereo pan"
      />

      <output className="ovs-pan__value">
        {formatPan(value)}
      </output>
    </div>
  );
}
