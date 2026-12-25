# Mixer Playlists integration

The Mixer Playlists page is implemented as a React page component and reuses the existing production mixer UI.

## Component
- `MixerPlaylistsPage` in `apps/web/src/mixer-playlists.tsx`
- Styles in `apps/web/src/mixer-playlists.css`
- Reuses `MixerConsole`, `MixerUIChannel`, `MixerUIMaster`, and `MixerChannelCallbacks`.

## Mount it in the application shell
Pass the live mixer snapshot and callbacks from the existing mixer controller/store:

```tsx
<MixerPlaylistsPage
  channels={mixerSnapshot.channels}
  master={mixerSnapshot.master}
  mixerCallbacks={mixerCallbacks}
  onMasterFaderChange={(db) => mixerAdapter.setMasterFader(db)}
  onMasterMuteChange={(muted) => mixerAdapter.setMasterMute(muted)}
  availableTracks={soundLibraryTracks}
  onPlayTrack={(track) => playbackController.play(track.audioUrl)}
  onPlayAll={(tracks) => playbackController.playQueue(tracks.map((track) => track.audioUrl))}
  onPause={() => playbackController.pause()}
  onStop={() => playbackController.stop()}
  onExport={(format, playlist) => renderController.exportPlaylist(format, playlist)}
  onShare={(playlist) => sharingService.sharePlaylist(playlist)}
/>
```

The page persists playlist names and track order in browser local storage. Audio playback, rendering/export, and sharing are intentionally injected through callbacks so the page uses the application's real playback/render/share services instead of inventing a second audio engine. Wire the component into the app router/sidebar using the route name `mixer-playlists`.

## Current repository limitation
This repository currently contains the web audio/mixer source modules but no checked-in package manifest, router, app entry point, or sidebar shell. Therefore this change provides the complete reusable page and its integration contract; the final route registration must be applied in the host application shell when that shell is present.
