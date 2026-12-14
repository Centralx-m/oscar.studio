// apps/web/src/mixer-insert-slots.tsx //

import React from "react";
import type { MixerUIInsert } from "./mixer-ui-types";

interface MixerInsertSlotsProps {
  inserts: MixerUIInsert[];
  onToggle: (insertId: string, enabled: boolean) => void;
  onAdd?: () => void;
  onSelect?: (insertId: string) => void;
}

export function MixerInsertSlots({
  inserts,
  onToggle,
  onAdd,
  onSelect,
}: MixerInsertSlotsProps) {
  return (
    <section className="ovs-inserts">
      <div className="ovs-section-heading">
        <span>INSERT EFFECTS</span>
        <span>{inserts.length}/8</span>
      </div>

      <div className="ovs-inserts__list">
        {inserts.map((insert) => (
          <div
            className={`ovs-insert ${
              insert.enabled ? "is-enabled" : "is-bypassed"
            }`}
            key={insert.id}
          >
            <button
              type="button"
              className="ovs-insert__power"
              onClick={() => {
                onToggle(insert.id, !insert.enabled);
              }}
              aria-label={`${
                insert.enabled ? "Bypass" : "Enable"
              } ${insert.name}`}
              aria-pressed={insert.enabled}
            >
              <span />
            </button>

            <button
              type="button"
              className="ovs-insert__name"
              onClick={() => onSelect?.(insert.id)}
            >
              {insert.name}
            </button>

            <span className="ovs-insert__status">
              {insert.enabled ? "ON" : "OFF"}
            </span>
          </div>
        ))}

        {inserts.length < 8 && (
          <button
            type="button"
            className="ovs-insert__add"
            onClick={onAdd}
          >
            + Add insert effect
          </button>
        )}
      </div>
    </section>
  );
}
