// apps/web/src/mixer-effects-panel.tsx //

import React from "react";

interface MixerEffectsPanelProps {
  lowGain?: number;
  lowMidGain?: number;
  highMidGain?: number;
  highGain?: number;
  gainReductionDb?: number;
  onEQChange?: (band: string, value: number) => void;
}

export function MixerEffectsPanel({
  lowGain = 0,
  lowMidGain = 0,
  highMidGain = 0,
  highGain = 0,
  gainReductionDb = 0,
  onEQChange,
}: MixerEffectsPanelProps) {
  const reduction = Math.max(
    0,
    Math.min(24, Math.abs(gainReductionDb)),
  );

  return (
    <section className="ovs-effects-panel">
      <div className="ovs-section-heading">
        <span>CHANNEL PROCESSING</span>
        <span>DSP</span>
      </div>

      <div className="ovs-eq">
        <div className="ovs-eq__heading">
          <span>PARAMETRIC EQ</span>
          <span>4 BAND</span>
        </div>

        <svg
          className="ovs-eq__graph"
          viewBox="0 0 240 105"
          role="img"
          aria-label="Equalizer frequency response preview"
        >
          <defs>
            <pattern
              id="ovs-eq-grid"
              width="30"
              height="21"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 30 0 L 0 0 0 21"
                fill="none"
                stroke="#343a48"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>

          <rect
            width="240"
            height="105"
            fill="url(#ovs-eq-grid)"
          />

          <line
            x1="0"
            y1="52"
            x2="240"
            y2="52"
            stroke="#697386"
            strokeDasharray="3 3"
          />

          <path
            d="M0 52 C15 52 22 48 36 40 S65 35 80 52 S110 58 130 48 S155 36 175 48 S205 62 240 52"
            fill="none"
            stroke="#48c7a5"
            strokeWidth="2.5"
          />

          <circle cx="36" cy="40" r="3" fill="#48c7a5" />
          <circle cx="80" cy="52" r="3" fill="#48c7a5" />
          <circle cx="175" cy="48" r="3" fill="#48c7a5" />
        </svg>

        <div className="ovs-eq__bands">
          {[
            { id: "lowGain", label: "LOW", value: lowGain },
            { id: "lowMidGain", label: "LM", value: lowMidGain },
            { id: "highMidGain", label: "HM", value: highMidGain },
            { id: "highGain", label: "HIGH", value: highGain },
          ].map((band) => (
            <label className="ovs-eq__band" key={band.id}>
              <span>{band.label}</span>

              <input
                type="range"
                min={-24}
                max={24}
                step={0.1}
                value={band.value}
                onChange={(event) => {
                  onEQChange?.(
                    band.id,
                    Number(event.target.value),
                  );
                }}
                aria-label={`${band.label} EQ gain`}
              />

              <output>{band.value.toFixed(1)}</output>
            </label>
          ))}
        </div>
      </div>

      <div className="ovs-compressor">
        <div className="ovs-compressor__heading">
          <span>COMPRESSOR</span>
          <strong>{reduction.toFixed(1)} dB GR</strong>
        </div>

        <div
          className="ovs-compressor__track"
          role="meter"
          aria-label="Compressor gain reduction"
          aria-valuemin={0}
          aria-valuemax={24}
          aria-valuenow={reduction}
        >
          <div
            className="ovs-compressor__fill"
            style={{
              width: `${(reduction / 24) * 100}%`,
            }}
          />
        </div>

        <div className="ovs-compressor__scale">
          <span>0</span>
          <span>-6</span>
          <span>-12</span>
          <span>-18</span>
          <span>-24 dB</span>
        </div>
      </div>
    </section>
  );
}
