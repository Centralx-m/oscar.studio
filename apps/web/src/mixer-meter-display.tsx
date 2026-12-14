// apps/web/src/mixer-meter-display.tsx //

import React from "react";
import type { MixerUIMeter } from "./mixer-ui-types";

interface MixerMeterDisplayProps {
  meter: MixerUIMeter;
  compact?: boolean;
  label?: string;
}

function meterHeight(db: number): number {
  if (!Number.isFinite(db)) return 0;

  const normalized = (db + 60) / 60;
  return Math.max(0, Math.min(1, normalized)) * 100;
}

function formatDb(db: number): string {
  if (!Number.isFinite(db) || db <= -60) return "-∞";
  return `${db.toFixed(1)}`;
}

export function MixerMeterDisplay({
  meter,
  compact = false,
  label,
}: MixerMeterDisplayProps) {
  const leftHeight = meterHeight(meter.left);
  const rightHeight = meterHeight(meter.right);

  const leftPeak = meterHeight(meter.peakLeft ?? meter.left);
  const rightPeak = meterHeight(meter.peakRight ?? meter.right);

  return (
    <div
      className={`ovs-meter ${compact ? "ovs-meter--compact" : ""}`}
      role="meter"
      aria-label={label ?? "Stereo audio level"}
      aria-valuemin={-60}
      aria-valuemax={0}
      aria-valuenow={Math.max(meter.left, meter.right)}
    >
      <div className="ovs-meter__channels">
        {[
          {
            name: "L",
            level: meter.left,
            height: leftHeight,
            peak: leftPeak,
          },
          {
            name: "R",
            level: meter.right,
            height: rightHeight,
            peak: rightPeak,
          },
        ].map((channel) => (
          <div className="ovs-meter__channel" key={channel.name}>
            <div className="ovs-meter__track">
              <div
                className="ovs-meter__fill"
                style={{ height: `${channel.height}%` }}
              />

              <div
                className="ovs-meter__peak"
                style={{ bottom: `${channel.peak}%` }}
              />
            </div>

            {!compact && (
              <span className="ovs-meter__channel-label">
                {channel.name}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="ovs-meter__readout">
        <span>{formatDb(meter.left)}</span>
        <span>{formatDb(meter.right)}</span>
      </div>

      {meter.clipping && (
        <div className="ovs-meter__clip">
          CLIP
        </div>
      )}
    </div>
  );
}
