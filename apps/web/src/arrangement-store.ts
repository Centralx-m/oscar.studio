// apps/web/src/arrangement-store.ts //

import type {
  ArrangementClip,
  ArrangementMarker,
  ArrangementSnapshot,
  ArrangementTrack,
  TempoChange,
  TimeSignatureChange,
  ArrangementLoop,
} from "./arrangement-types";

type Listener = () => void;

export class ArrangementStore {
  private state: ArrangementSnapshot;
  private listeners = new Set<Listener>();

  constructor(initial: ArrangementSnapshot) {
    this.validateSnapshot(initial);
    this.state = this.clone(initial);
  }

  getSnapshot = (): ArrangementSnapshot => this.clone(this.state);

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  addTrack(track: ArrangementTrack): void {
    if (this.state.tracks.some((item) => item.id === track.id)) {
      throw new Error(`Duplicate track ID: ${track.id}`);
    }

    this.commit({
      ...this.state,
      tracks: [...this.state.tracks, { ...track }],
    });
  }

  updateTrack(
    trackId: string,
    update: Partial<ArrangementTrack>,
  ): void {
    const exists = this.state.tracks.some(
      (track) => track.id === trackId,
    );

    if (!exists) throw new Error(`Unknown track: ${trackId}`);

    this.commit({
      ...this.state,
      tracks: this.state.tracks.map((track) =>
        track.id === trackId
          ? { ...track, ...update, id: track.id }
          : track,
      ),
    });
  }

  removeTrack(trackId: string): void {
    this.commit({
      ...this.state,
      tracks: this.state.tracks.filter(
        (track) => track.id !== trackId,
      ),
      clips: this.state.clips.filter(
        (clip) => clip.trackId !== trackId,
      ),
    });
  }

  addClip(clip: ArrangementClip): void {
    if (this.state.clips.some((item) => item.id === clip.id)) {
      throw new Error(`Duplicate clip ID: ${clip.id}`);
    }

    if (!this.state.tracks.some((track) => track.id === clip.trackId)) {
      throw new Error(`Unknown clip track: ${clip.trackId}`);
    }

    this.validateClip(clip);

    this.commit({
      ...this.state,
      clips: [...this.state.clips, { ...clip }],
    });
  }

  updateClip(
    clipId: string,
    update: Partial<ArrangementClip>,
  ): void {
    const existing = this.state.clips.find(
      (clip) => clip.id === clipId,
    );

    if (!existing) throw new Error(`Unknown clip: ${clipId}`);

    const updated = {
      ...existing,
      ...update,
      id: existing.id,
    };

    this.validateClip(updated);

    if (!this.state.tracks.some((track) => track.id === updated.trackId)) {
      throw new Error(`Unknown clip track: ${updated.trackId}`);
    }

    this.commit({
      ...this.state,
      clips: this.state.clips.map((clip) =>
        clip.id === clipId ? updated : clip,
      ),
    });
  }

  removeClip(clipId: string): void {
    this.commit({
      ...this.state,
      clips: this.state.clips.filter(
        (clip) => clip.id !== clipId,
      ),
    });
  }

  setTempoChanges(changes: TempoChange[]): void {
    if (!changes.length || changes[0].tick !== 0) {
      throw new Error("Tempo map must begin at tick zero");
    }

    this.commit({
      ...this.state,
      tempoChanges: changes.map((item) => ({ ...item })),
    });
  }

  setTimeSignatures(changes: TimeSignatureChange[]): void {
    if (!changes.length || changes[0].tick !== 0) {
      throw new Error("Time signature map must begin at tick zero");
    }

    this.commit({
      ...this.state,
      timeSignatures: changes.map((item) => ({ ...item })),
    });
  }

  setLoop(loop: ArrangementLoop): void {
    if (
      !Number.isFinite(loop.startTick) ||
      !Number.isFinite(loop.endTick) ||
      loop.startTick < 0 ||
      loop.endTick <= loop.startTick
    ) {
      throw new Error("Invalid loop range");
    }

    this.commit({
      ...this.state,
      loop: { ...loop },
    });
  }

  addMarker(marker: ArrangementMarker): void {
    if (this.state.markers.some((item) => item.id === marker.id)) {
      throw new Error(`Duplicate marker ID: ${marker.id}`);
    }

    if (!Number.isFinite(marker.tick) || marker.tick < 0) {
      throw new Error("Invalid marker position");
    }

    this.commit({
      ...this.state,
      markers: [...this.state.markers, { ...marker }],
    });
  }

  updateMarker(
    markerId: string,
    update: Partial<ArrangementMarker>,
  ): void {
    if (!this.state.markers.some((marker) => marker.id === markerId)) {
      throw new Error(`Unknown marker: ${markerId}`);
    }

    const markers = this.state.markers.map((marker) =>
      marker.id === markerId
        ? { ...marker, ...update, id: marker.id }
        : marker,
    );

    const changed = markers.find((marker) => marker.id === markerId)!;

    if (!Number.isFinite(changed.tick) || changed.tick < 0) {
      throw new Error("Invalid marker position");
    }

    this.commit({ ...this.state, markers });
  }

  removeMarker(markerId: string): void {
    this.commit({
      ...this.state,
      markers: this.state.markers.filter(
        (marker) => marker.id !== markerId,
      ),
    });
  }

  replace(snapshot: ArrangementSnapshot): void {
    this.validateSnapshot(snapshot);

    this.state = this.clone({
      ...snapshot,
      revision: this.state.revision + 1,
    });

    this.emit();
  }

  private commit(next: ArrangementSnapshot): void {
    this.validateSnapshot(next);

    this.state = this.clone({
      ...next,
      revision: this.state.revision + 1,
    });

    this.emit();
  }

  private validateClip(clip: ArrangementClip): void {
    if (
      !Number.isFinite(clip.startTick) ||
      clip.startTick < 0 ||
      !Number.isFinite(clip.durationTicks) ||
      clip.durationTicks <= 0 ||
      !Number.isFinite(clip.sourceOffsetTicks) ||
      clip.sourceOffsetTicks < 0
    ) {
      throw new Error("Invalid clip data");
    }
  }

  private validateSnapshot(snapshot: ArrangementSnapshot): void {
    if (!snapshot.id || !snapshot.name || snapshot.ppq <= 0) {
      throw new Error("Invalid arrangement metadata");
    }

    const trackIds = new Set(snapshot.tracks.map((item) => item.id));
    const clipIds = new Set(snapshot.clips.map((item) => item.id));
    const markerIds = new Set(snapshot.markers.map((item) => item.id));

    if (trackIds.size !== snapshot.tracks.length) {
      throw new Error("Duplicate track IDs");
    }

    if (clipIds.size !== snapshot.clips.length) {
      throw new Error("Duplicate clip IDs");
    }

    if (markerIds.size !== snapshot.markers.length) {
      throw new Error("Duplicate marker IDs");
    }

    for (const clip of snapshot.clips) {
      if (!trackIds.has(clip.trackId)) {
        throw new Error(`Clip references missing track: ${clip.trackId}`);
      }

      this.validateClip(clip);
    }
  }

  private clone(value: ArrangementSnapshot): ArrangementSnapshot {
    return {
      ...value,
      tempoChanges: value.tempoChanges.map((item) => ({ ...item })),
      timeSignatures: value.timeSignatures.map((item) => ({ ...item })),
      tracks: value.tracks.map((item) => ({ ...item })),
      clips: value.clips.map((item) => ({ ...item })),
      markers: value.markers.map((item) => ({ ...item })),
      loop: { ...value.loop },
    };
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
