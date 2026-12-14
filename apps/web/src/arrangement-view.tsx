// apps/web/src/arrangement-view.tsx //

import React, { useMemo, useRef, useState } from "react";
import type {
  ArrangementSnap,
  ArrangementToolMode,
  ArrangementViewProps,
} from "./arrangement-view-types";
import { TimelineViewport } from "./timeline-viewport";
import { TimelineRuler } from "./timeline-ruler";
import { ArrangementPlayhead } from "./arrangement-playhead";
import { ArrangementTrackLane } from "./arrangement-track-lane";
import { ArrangementTrackHeader } from "./arrangement-track-header";
import { ArrangementToolbar } from "./arrangement-toolbar";
import "./arrangement-view.css";

const HEADER_WIDTH = 220;
const DEFAULT_TICKS_PER_BEAT = 960;
const DEFAULT_BEATS_PER_BAR = 4;

export function ArrangementView(props: ArrangementViewProps) {
  const {
    tracks,
    tempo,
    timeSignature,
    playheadTick,
    selectedClipIds,
  } = props;

  const scrollRef = useRef<HTMLDivElement>(null);

  const [tool, setTool] = useState<ArrangementToolMode>("select");
  const [snap, setSnap] = useState<ArrangementSnap>("1/16");
  const [zoom, setZoom] = useState(
    props.viewport?.pixelsPerTick ?? 0.08,
  );
  const [scrollX, setScrollX] = useState(
    props.viewport?.scrollX ?? 0,
  );
  const [scrollY, setScrollY] = useState(
    props.viewport?.scrollY ?? 0,
  );

  const ticksPerBeat =
    props.viewport?.ticksPerBeat ?? DEFAULT_TICKS_PER_BEAT;

  const beatsPerBar =
    timeSignature.numerator || DEFAULT_BEATS_PER_BAR;

  const trackHeight = props.viewport?.trackHeight ?? 104;

  const viewport = useMemo(
    () =>
      new TimelineViewport({
        ...props.viewport,
        pixelsPerTick: zoom,
        scrollX,
        scrollY,
        ticksPerBeat,
        beatsPerBar,
        trackHeight,
      }),
    [
      props.viewport,
      zoom,
      scrollX,
      scrollY,
      ticksPerBeat,
      beatsPerBar,
      trackHeight,
    ],
  );

  const totalTicks = Math.max(
    ticksPerBeat * beatsPerBar * 32,
    ...tracks.flatMap((track) =>
      track.clips.map(
        (clip) => clip.startTick + clip.durationTicks,
      ),
    ),
  );

  const contentWidth = Math.max(
    3000,
    totalTicks * zoom + 300,
  );

  const contentHeight = Math.max(
    160,
    tracks.reduce(
      (height, track) =>
        height + (track.collapsed ? 52 : trackHeight),
      0,
    ),
  );

  const selected = new Set(selectedClipIds);

  function updateZoom(next: number) {
    const safeZoom = Math.max(0.005, Math.min(2, next));
    setZoom(safeZoom);
    props.onZoomChange?.(safeZoom);
  }

  function fitTimeline() {
    const width = scrollRef.current?.clientWidth ?? 1000;
    const fitted = new TimelineViewport({
      pixelsPerTick: zoom,
      scrollX,
      ticksPerBeat,
      beatsPerBar,
    });

    fitted.fitToContent(totalTicks, width - HEADER_WIDTH);
    const next = fitted.getSnapshot();

    setZoom(next.pixelsPerTick);
    setScrollX(next.scrollX);
    props.onZoomChange?.(next.pixelsPerTick);
  }

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    setScrollX(event.currentTarget.scrollLeft);
    setScrollY(event.currentTarget.scrollTop);
  }

  function seekFromRuler(tick: number) {
    props.onPlayheadChange?.(tick);
  }

  return (
    <section className="ovs-arrangement">
      <ArrangementToolbar
        tool={tool}
        snap={snap}
        zoom={zoom}
        tempo={tempo}
        onToolChange={(next) => {
          setTool(next);
          props.onToolChange?.(next);
        }}
        onSnapChange={(next) => {
          setSnap(next);
          props.onSnapChange?.(next);
        }}
        onZoomChange={updateZoom}
        onTempoChange={props.onTempoChange}
        onAddTrack={props.onAddTrack}
        onDeleteSelected={props.onDeleteSelected}
        onFit={fitTimeline}
      />

      <div className="ovs-arrangement-workspace">
        <div className="ovs-arrangement-corner">
          <span>TRACKS</span>
          <span>{tempo.toFixed(1)} BPM</span>
        </div>

        <div className="ovs-arrangement-scroll" ref={scrollRef} onScroll={handleScroll}>
          <div
            className="ovs-arrangement-content"
            style={{
              width: contentWidth,
              minHeight: contentHeight + 40,
            }}
          >
            <div
              className="ovs-ruler-row"
              style={{ width: contentWidth }}
            >
              <TimelineRuler
                width={contentWidth}
                scrollX={0}
                pixelsPerTick={zoom}
                ticksPerBeat={ticksPerBeat}
                beatsPerBar={beatsPerBar}
                onSeek={seekFromRuler}
              />
            </div>

            <div className="ovs-arrangement-tracks">
              {tracks.map((track) => {
                const height = track.collapsed ? 52 : trackHeight;

                return (
                  <div
                    className="ovs-arrangement-track-row"
                    key={track.id}
                    style={{ height }}
                  >
                    <div
                      className="ovs-track-header-dock"
                      style={{
                        position: "sticky",
                        left: 0,
                        width: HEADER_WIDTH,
                        minWidth: HEADER_WIDTH,
                        zIndex: 5,
                      }}
                    >
                      <ArrangementTrackHeader
                        track={track}
                        height={height}
                        onMute={props.onTrackMute}
                        onSolo={props.onTrackSolo}
                        onArm={props.onTrackArm}
                        onCollapse={props.onTrackCollapse}
                        onVolumeChange={props.onTrackVolumeChange}
                        onPanChange={props.onTrackPanChange}
                      />
                    </div>

                    <ArrangementTrackLane
                      trackId={track.id}
                      clips={track.collapsed ? [] : track.clips.map((clip) => ({
                        ...clip,
                        selected: selected.has(clip.id),
                      }))}
                      width={contentWidth}
                      height={height}
                      pixelsPerTick={zoom}
                      tool={tool}
                      onClipSelect={props.onClipSelect}
                      onClipMove={props.onClipMove}
                      onClipResize={props.onClipResize}
                      onAddClip={props.onAddClip}
                    />
                  </div>
                );
              })}
            </div>

            <ArrangementPlayhead
              tick={playheadTick}
              pixelsPerTick={zoom}
              scrollX={scrollX}
              height={contentHeight + 40}
              onSeek={props.onPlayheadChange}
            />
          </div>
        </div>
      </div>

      <footer className="ovs-arrangement-status">
        <span>{tracks.length} tracks</span>
        <span>{selectedClipIds.length} selected clips</span>
        <span>{timeSignature.numerator}/{timeSignature.denominator}</span>
        <span>Snap: {snap}</span>
        <span>Tool: {tool}</span>
      </footer>
    </section>
  );
}
