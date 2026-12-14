// apps/web/src/mixer-fader-control.tsx //

import React from "react";

interface MixerFaderControlProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  label?: string;
}

function formatFaderValue(value: number): string {
  if (value <= -60) return "-∞ dB";
  return `${value.toFixed(1)} dB`;
}

export function MixerFaderControl({
  value,
  onChange,
  min = -60,
  max = 6,
  disabled = false,
  label = "Channel fader",
}: MixerFaderControlProps) {
  return (
    <div className="ovs-fader">
      <div className="ovs-fader__scale">
        <span>+6</span>
        <span>0</span>
        <span>-12</span>
        <span>-24</span>
        <span>-36</span>
        <span>-48</span>
        <span>-60</span>
      </div>

      <div className="ovs-fader__control">
        <input
          type="range"
          min={min}
          max={max}
          step={0.1}
          value={value}
          disabled={disabled}
          onChange={(event) => {
            onChange(Number(event.target.value));
          }}
          aria-label={label}
          className="ovs-fader__range"
        />
      </div>

      <output className="ovs-fader__value">
        {formatFaderValue(value)}
      </output>
    </div>
  );
}
