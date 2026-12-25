import React, { useEffect, useMemo, useState } from "react";
import { MixerConsole } from "./mixer-console";
import type { MixerUIChannel, MixerUIMaster, MixerChannelCallbacks } from "./mixer-ui-types";
import "./mixer-playlists.css";

export type PlaylistTrack = {
  id: string;
  title: string;
  artist: string;
  durationSeconds: number;
  audioUrl?: string;
};

export type MixerPlaylist = {
  id: string;
  name: string;
  tracks: PlaylistTrack[];
  updatedAt: string;
};

type ExportFormat = "wav" | "mp3" | "mixdown";

type Props = {
  channels: MixerUIChannel[];
  master: MixerUIMaster;
  mixerCallbacks: MixerChannelCallbacks;
  onMasterFaderChange: (value: number) => void;
  onMasterMuteChange: (muted: boolean) => void;
  availableTracks?: PlaylistTrack[];
  onPlayTrack?: (track: PlaylistTrack) => void;
  onPlayAll?: (tracks: PlaylistTrack[]) => void;
  onPause?: () => void;
  onStop?: () => void;
  onExport?: (format: ExportFormat, playlist: MixerPlaylist) => void;
  onShare?: (playlist: MixerPlaylist) => void;
  storageKey?: string;
};

const STORAGE_KEY = "ovs:mixer-playlists:v1";
const starterTracks: PlaylistTrack[] = [];
const starterPlaylists: MixerPlaylist[] = [];

function makeId() {
  return `playlist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function totalDuration(tracks: PlaylistTrack[]) {
  return tracks.reduce((sum, track) => sum + track.durationSeconds, 0);
}

function readPlaylists(key: string): MixerPlaylist[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(key);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is MixerPlaylist =>
      Boolean(item) &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      Array.isArray(item.tracks) &&
      typeof item.updatedAt === "string" &&
      item.tracks.every((track: unknown) =>
        Boolean(track) &&
        typeof track === "object" &&
        typeof (track as PlaylistTrack).id === "string" &&
        typeof (track as PlaylistTrack).title === "string" &&
        typeof (track as PlaylistTrack).artist === "string" &&
        Number.isFinite((track as PlaylistTrack).durationSeconds) &&
        (track as PlaylistTrack).durationSeconds >= 0
      )
    );
  } catch {
    return [];
  }
}

export function MixerPlaylistsPage({
  channels,
  master,
  mixerCallbacks,
  onMasterFaderChange,
  onMasterMuteChange,
  availableTracks = starterTracks,
  onPlayTrack,
  onPlayAll,
  onPause,
  onStop,
  onExport,
  onShare,
  storageKey = STORAGE_KEY,
}: Props) {
  const [playlists, setPlaylists] = useState<MixerPlaylist[]>(() => readPlaylists(storageKey));
  const [selectedId, setSelectedId] = useState(() => readPlaylists(storageKey)[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [repeat, setRepeat] = useState<"off" | "one" | "all">("off");
  const [shuffle, setShuffle] = useState(false);
  const [notice, setNotice] = useState("Playlist workspace ready");

  const selected = playlists.find((playlist) => playlist.id === selectedId) ?? playlists[0];
  const filtered = playlists.filter((playlist) => playlist.name.toLowerCase().includes(search.toLowerCase()));
  const duration = selected ? totalDuration(selected.tracks) : 0;

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(playlists));
    } catch {
      setNotice("Could not save playlists to this browser");
    }
  }, [playlists, storageKey]);

  useEffect(() => {
    if (!selectedId && playlists[0]) setSelectedId(playlists[0].id);
    if (selectedId && !playlists.some((playlist) => playlist.id === selectedId)) {
      setSelectedId(playlists[0]?.id ?? "");
    }
  }, [playlists, selectedId]);

  const updateSelected = (updater: (playlist: MixerPlaylist) => MixerPlaylist) => {
    if (!selected) return;
    setPlaylists((current) => current.map((playlist) =>
      playlist.id === selected.id ? updater({ ...playlist, updatedAt: new Date().toISOString() }) : playlist
    ));
  };

  const createPlaylist = () => {
    const name = window.prompt("Name your new playlist", "New Playlist")?.trim();
    if (!name) return;
    const playlist: MixerPlaylist = { id: makeId(), name, tracks: [], updatedAt: new Date().toISOString() };
    setPlaylists((current) => [...current, playlist]);
    setSelectedId(playlist.id);
    setNotice(`Created “${name}”`);
  };

  const renamePlaylist = () => {
    if (!selected) return;
    const name = window.prompt("Rename playlist", selected.name)?.trim();
    if (!name) return;
    updateSelected((playlist) => ({ ...playlist, name }));
    setNotice("Playlist renamed");
  };

  const deletePlaylist = () => {
    if (!selected || !window.confirm(`Delete “${selected.name}” and its playlist order?`)) return;
    setPlaylists((current) => current.filter((playlist) => playlist.id !== selected.id));
    setNotice("Playlist deleted");
  };

  const addTrack = (track: PlaylistTrack) => {
    if (!selected) return;
    if (selected.tracks.some((item) => item.id === track.id)) {
      setNotice("That track is already in this playlist");
      return;
    }
    updateSelected((playlist) => ({ ...playlist, tracks: [...playlist.tracks, track] }));
    setNotice(`Added “${track.title}”`);
  };

  const removeTrack = (trackId: string) => {
    updateSelected((playlist) => ({ ...playlist, tracks: playlist.tracks.filter((track) => track.id !== trackId) }));
  };

  const moveTrack = (index: number, direction: -1 | 1) => {
    if (!selected) return;
    updateSelected((playlist) => {
      const next = [...playlist.tracks];
      const target = index + direction;
      if (target < 0 || target >= next.length) return playlist;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...playlist, tracks: next };
    });
  };

  const playTrack = (track: PlaylistTrack) => {
    setPlayingTrackId(track.id);
    onPlayTrack?.(track);
    setNotice(`Playing “${track.title}”`);
  };

  const playAll = () => {
    if (!selected?.tracks.length) {
      setNotice("Add tracks before starting playlist playback");
      return;
    }
    const queue = [...selected.tracks];
    if (shuffle) {
      for (let index = queue.length - 1; index > 0; index--) {
        const target = Math.floor(Math.random() * (index + 1));
        [queue[index], queue[target]] = [queue[target], queue[index]];
      }
    }
    setPlayingTrackId(queue[0].id);
    onPlayAll?.(queue);
    setNotice(shuffle ? "Shuffled playlist started" : "Playlist playback started");
  };

  const savePlaylist = () => {
    if (!selected) return;
    setPlaylists((current) => current.map((playlist) =>
      playlist.id === selected.id ? { ...playlist, updatedAt: new Date().toISOString() } : playlist
    ));
    setNotice("Playlist saved in this browser");
  };

  const nowPlaying = useMemo(
    () => selected?.tracks.find((track) => track.id === playingTrackId) ?? selected?.tracks[0] ?? null,
    [selected, playingTrackId],
  );

  return (
    <main className="ovs-playlists">
      <header className="ovs-playlists__header">
        <div className="ovs-playlists__brand">
          <span className="ovs-playlists__brand-mark">OV</span>
          <div><strong>OSCAR VIBE STUDIO</strong><small>CREATE · RECORD · MIX · MASTER</small></div>
        </div>
        <div className="ovs-playlists__powered">POWERED BY <b>TAAGC</b></div>
      </header>

      <section className="ovs-playlists__hero">
        <div><span className="ovs-playlists__eyebrow">STUDIO WORKSPACE</span><h1>Mixer Playlists</h1><p>Create, organize, mix and export your music collections.</p></div>
        <div className="ovs-playlists__hero-tags"><span>✓ Custom Playlists</span><span>✓ Smart Mixing</span><span>✓ Export & Share</span></div>
      </section>

      <div className="ovs-playlists__layout">
        <aside className="ovs-playlists__sidebar">
          <div className="ovs-playlists__section-title"><h2>Playlists</h2><button type="button" onClick={createPlaylist}>＋ New</button></div>
          <input aria-label="Search playlists" placeholder="Search playlists…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="ovs-playlists__playlist-list">
            {filtered.map((playlist) => (
              <button type="button" key={playlist.id} className={`ovs-playlists__playlist ${selected?.id === playlist.id ? "is-active" : ""}`} onClick={() => setSelectedId(playlist.id)}>
                <span className="ovs-playlists__playlist-icon">♫</span><span><b>{playlist.name}</b><small>{playlist.tracks.length} tracks · {formatTime(totalDuration(playlist.tracks))}</small></span><span className="ovs-playlists__playlist-arrow">›</span>
              </button>
            ))}
            {filtered.length === 0 && <p className="ovs-playlists__empty">No playlists match your search.</p>}
          </div>
          <div className="ovs-playlists__sidebar-footer">{playlists.length} playlists · saved on this device</div>
        </aside>

        <section className="ovs-playlists__track-panel">
          <div className="ovs-playlists__section-title">
            <div><span className="ovs-playlists__eyebrow">CURRENT PLAYLIST</span><h2>{selected?.name ?? "No playlist selected"}</h2></div>
            <div className="ovs-playlists__actions"><button type="button" onClick={renamePlaylist} disabled={!selected}>Rename</button><button type="button" onClick={savePlaylist} disabled={!selected}>Save</button><button type="button" className="is-danger" onClick={deletePlaylist} disabled={!selected}>Delete</button></div>
          </div>
          <div className="ovs-playlists__table-wrap">
            <table className="ovs-playlists__table">
              <thead><tr><th>#</th><th>Track title</th><th>Artist</th><th>Duration</th><th>Order / Actions</th></tr></thead>
              <tbody>
                {selected?.tracks.map((track, index) => (
                  <tr key={track.id} className={playingTrackId === track.id ? "is-playing" : ""}>
                    <td>{String(index + 1).padStart(2, "0")}</td>
                    <td><b>{track.title}</b></td><td>{track.artist}</td><td>{formatTime(track.durationSeconds)}</td>
                    <td className="ovs-playlists__row-actions">
                      <button type="button" aria-label={`Move ${track.title} up`} onClick={() => moveTrack(index, -1)} disabled={index === 0}>↑</button>
                      <button type="button" aria-label={`Move ${track.title} down`} onClick={() => moveTrack(index, 1)} disabled={index === (selected?.tracks.length ?? 0) - 1}>↓</button>
                      <button type="button" aria-label={`Play ${track.title}`} onClick={() => playTrack(track)} disabled={!onPlayTrack} title={onPlayTrack ? "Play track" : "Playback engine is not connected"}>▶</button>
                      <button type="button" aria-label={`Remove ${track.title}`} onClick={() => removeTrack(track.id)}>×</button>
                    </td>
                  </tr>
                ))}
                {!selected?.tracks.length && <tr><td colSpan={5} className="ovs-playlists__empty">This playlist is empty. Add tracks from the library below.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ovs-playlists__add-tracks">
            <h3>Add tracks from library</h3>
            <div className="ovs-playlists__library-list">{availableTracks.filter((track) => !selected?.tracks.some((item) => item.id === track.id)).map((track) => (
              <div key={track.id}><span><b>{track.title}</b><small>{track.artist} · {formatTime(track.durationSeconds)}</small></span><button type="button" onClick={() => addTrack(track)}>＋ Add</button></div>
            ))}</div>
          </div>
          <div className="ovs-playlists__transport">
            <button type="button" aria-label="Previous track" onClick={() => { if (!selected?.tracks.length) return; const index = selected.tracks.findIndex((track) => track.id === playingTrackId); playTrack(selected.tracks[Math.max(0, index - 1)]); }}>|◀</button>
            <button type="button" className="is-play" onClick={playAll} disabled={!onPlayAll || !selected?.tracks.length} title={onPlayAll ? "Play playlist" : "Playback engine is not connected"}>▶ Play all</button>
            <button type="button" onClick={() => { onPause?.(); setNotice(onPause ? "Playback paused" : "Pause is not connected to the audio engine"); }} disabled={!onPause}>Ⅱ Pause</button>
            <button type="button" onClick={() => { onStop?.(); setPlayingTrackId(null); setNotice(onStop ? "Playback stopped" : "Stop is not connected to the audio engine"); }} disabled={!onStop}>■ Stop</button>
            <button type="button" aria-label="Next track" onClick={() => { if (!selected?.tracks.length) return; const index = selected.tracks.findIndex((track) => track.id === playingTrackId); playTrack(selected.tracks[Math.min(selected.tracks.length - 1, index + 1)]); }}>▶|</button>
          </div>
        </section>

        <aside className="ovs-playlists__mixer-panel">
          <div className="ovs-playlists__section-title"><h2>Studio Mixer</h2><span className="ovs-playlists__live-dot">ENGINE</span></div>
          <MixerConsole channels={channels} master={master} callbacks={mixerCallbacks} onMasterFaderChange={onMasterFaderChange} onMasterMuteChange={onMasterMuteChange} />
        </aside>
      </div>

      <section className="ovs-playlists__bottom">
        <div className="ovs-playlists__now">
          <span className="ovs-playlists__eyebrow">NOW PLAYING</span>
          <h3>{nowPlaying?.title ?? "Nothing playing"}</h3><p>{nowPlaying ? `${nowPlaying.artist} · ${formatTime(nowPlaying.durationSeconds)}` : "Choose a track to begin."}</p>
          <div className="ovs-playlists__progress"><span /></div>
        </div>
        <div className="ovs-playlists__modes">
          <span className="ovs-playlists__eyebrow">PLAYLIST MODES</span>
          <div><button type="button" className={shuffle ? "is-selected" : ""} onClick={() => setShuffle((value) => !value)}>⤨ Shuffle</button><button type="button" className={repeat === "one" ? "is-selected" : ""} onClick={() => setRepeat((value) => value === "one" ? "off" : "one")}>↻ Repeat one</button><button type="button" className={repeat === "all" ? "is-selected" : ""} onClick={() => setRepeat((value) => value === "all" ? "off" : "all")}>⟲ Repeat all</button></div>
          <small>Shuffle: {shuffle ? "On" : "Off"} · Repeat: {repeat === "off" ? "Off" : repeat}</small>
        </div>
        <div className="ovs-playlists__export">
          <span className="ovs-playlists__eyebrow">EXPORT PLAYLIST</span>
          <div><button type="button" onClick={() => selected && onExport?.("wav", selected)} disabled={!selected || !onExport}>WAV</button><button type="button" onClick={() => selected && onExport?.("mp3", selected)} disabled={!selected || !onExport}>MP3</button><button type="button" onClick={() => selected && onExport?.("mixdown", selected)} disabled={!selected || !onExport}>Mixdown</button></div>
          <button type="button" className="is-share" onClick={() => selected && onShare?.(selected)} disabled={!selected || !onShare}>↗ Share playlist</button>
        </div>
      </section>
      <footer className="ovs-playlists__status"><span>● {notice}</span><span>{selected?.tracks.length ?? 0} tracks</span><span>{formatTime(duration)} total</span><b>OSCAR VIBE STUDIO — by TAAGC</b></footer>
    </main>
  );
}
