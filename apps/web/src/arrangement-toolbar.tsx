// apps/web/src/arrangement-toolbar.tsx //

import React from "react";
import type {
  ArrangementSnap,
  ArrangementToolMode,
} from "./arrangement-view-types";

export interface ArrangementToolbarProps {
  tool: ArrangementToolMode;
  snap: ArrangementSnap;
  zoom: number;
  tempo: number;
  onToolChange?: (tool: ArrangementToolMode) => void;
  onSnapChange?: (snap: ArrangementSnap) => void;
  onZoomChange?: (zoom: number) => void;
  onTempoChange?: (tempo: number) => void;
  onAddTrack?: () => void;
  onDeleteSelected?: () => void;
  onFit?: () => void;
}

export function ArrangementToolbar({
  tool,
  snap,
  zoom,
  tempo,
  onToolChange,
  onSnapChange,
  onZoomChange,
  onTempoChange,
  onAddTrack,
  onDeleteSelected,
  onFit,
}: ArrangementToolbarProps) {
  const tools: ArrangementToolMode[] = [
    "select",
    "draw",
    "trim",
  ];

  return (
    <div className="ovs-arrangement-toolbar">
      <div className="ovs-toolbar-group">
        {tools.map((item) => (
          <button
            key={item}
            className={tool === item ? "active" : ""}
            onClick={() => onToolChange?.(item)}
            title={`${item} tool`}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="ovs-toolbar-group">
        <label>
          SNAP
          <select
            value={snap}
            onChange={(event) =>
              onSnapChange?.(event.target.value as ArrangementSnap)
            }
          >
            {["none", "1/1", "1/2", "1/4", "1/8", "1/16", "1/32"].map(
              (value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ),
            )}
          </select>
        </label>

        <label>
          BPM
          <input
            type="number"
            min="20"
            max="300"
            step="0.1"
            value={tempo}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value) && value >= 20 && value <= 300) {
                onTempoChange?.(value);
              }
            }}
          />
        </label>
      </div>

      <div className="ovs-toolbar-group ovs-toolbar-zoom">
        <button
          onClick={() => onZoomChange?.(zoom / 1.25)}
          title="Zoom out"
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => onZoomChange?.(zoom * 1.25)}
          title="Zoom in"
        >
          +
        </button>
        <button onClick={onFit}>FIT</button>
      </div>

      <div className="ovs-toolbar-group ovs-toolbar-actions">
        <button onClick={onAddTrack}>+ TRACK</button>
        <button onClick={onDeleteSelected}>DELETE</button>
      </div>
    </div>
  );
}
