# OSCAR VIBE STUDIO — Pro Audio Tools

## Added processing and recording modules

- `audio-saturator.ts`: waveshaper saturation with drive and mix parameters.
- `audio-deesser.ts`: sibilance-band compression with frequency, threshold and amount controls.
- `audio-recorder.ts`: MediaRecorder-based capture of a live track or processed mixer bus.
- `audio-wav-export.ts`: 16-bit PCM WAV encoding for rendered AudioBuffer output.
- `pro-audio-tools-panel.tsx`: functional insert rack for EQ, compressor, de-esser, saturator, delay, reverb and limiter, with bypass and parameter controls.

## Host-shell connection

Mount `ProAudioToolsPanel` from the selected track or vocal channel view. Supply the same running `AudioContext` used by the mixer, the selected track's source node, and the destination bus for that track:

```tsx
<ProAudioToolsPanel
  context={audioContext}
  source={selectedTrackOutput}
  destination={mixerChannelInput}
  trackName={selectedTrack.name}
/>
```

The component inserts its chain between `source` and `destination`. Do not connect the same source to the same destination through a second parallel path, or the signal will double. The record button captures the processed chain output into a downloadable browser recording.

## Remaining host integration

The repository currently has no checked-in app entry point, router, or sidebar shell. The component is ready to mount, but the host shell must choose the selected track nodes and render this panel in the Effects & Tools view.

## Capability boundary

The current rack provides real-time EQ, compression, de-essing, saturation, delay, reverb and limiting, plus live take recording. Pitch correction needs a dedicated pitch-shifting DSP implementation; it is intentionally not represented as a fake toggle. WAV encoding is provided for an AudioBuffer after the host's offline mix render. MP3 encoding and a complete offline mixdown pipeline are not included in this change.
