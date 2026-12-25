import React, { useEffect, useMemo, useState } from "react";
import { AudioEffectChain } from "./audio-effect-chain";
import { AudioEQ } from "./audio-eq";
import { AudioCompressor } from "./audio-compressor";
import { AudioDeEsser } from "./audio-deesser";
import { AudioSaturator } from "./audio-saturator";
import { AudioDelay } from "./audio-delay";
import { AudioReverb } from "./audio-reverb";
import { AudioLimiter } from "./audio-limiter";
import { AudioRecorder, downloadRecordedTake, type RecordedTake } from "./audio-recorder";
import type { AudioEffect, EffectParameter } from "./audio-effect-types";
import "./pro-audio-tools-panel.css";

type Props = {
  context: AudioContext;
  source: AudioNode;
  destination: AudioNode;
  trackName?: string;
};

type EffectRow = { id: string; label: string; effect: AudioEffect };

export function ProAudioToolsPanel({ context, source, destination, trackName = "Audio track" }: Props) {
  const [rows, setRows] = useState<EffectRow[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [parameters, setParameters] = useState<Record<string, EffectParameter[]>>({});
  const [recording, setRecording] = useState(false);
  const [take, setTake] = useState<RecordedTake | null>(null);
  const [message, setMessage] = useState("Audio tools ready");
  const recorder = useMemo(() => new AudioRecorder(), []);
  const chain = useMemo(() => new AudioEffectChain(context), [context]);
  const recordBus = useMemo(() => context.createMediaStreamDestination(), [context]);

  useEffect(() => {
    const effects: EffectRow[] = [
      { id: "eq", label: "4-band EQ", effect: new AudioEQ(context, "eq") },
      { id: "compressor", label: "Compressor", effect: new AudioCompressor(context, "compressor") },
      { id: "deesser", label: "De-esser", effect: new AudioDeEsser(context, "deesser") },
      { id: "saturator", label: "Saturator", effect: new AudioSaturator(context, "saturator") },
      { id: "delay", label: "Delay", effect: new AudioDelay(context, "delay") },
      { id: "reverb", label: "Reverb", effect: new AudioReverb(context, "reverb") },
      { id: "limiter", label: "Master limiter", effect: new AudioLimiter(context, "limiter") },
    ];
    effects.forEach(({ effect }) => chain.add(effect));
    source.connect(chain.input);
    chain.output.connect(destination);
    chain.output.connect(recordBus);
    setRows(effects);
    setEnabled(Object.fromEntries(effects.map(({ id }) => [id, true])));
    setParameters(Object.fromEntries(effects.map(({ id, effect }) => [id, effect.getParameters()])));
    return () => {
      try { source.disconnect(chain.input); } catch { /* already disconnected */ }
      try { chain.output.disconnect(destination); } catch { /* already disconnected */ }
      try { chain.output.disconnect(recordBus); } catch { /* already disconnected */ }
      chain.dispose();
      recordBus.disconnect();
    };
  }, [chain, context, destination, recordBus, source]);

  const toggle = (row: EffectRow) => {
    const next = !enabled[row.id];
    chain.setEnabled(row.id, next);
    setEnabled((current) => ({ ...current, [row.id]: next }));
  };

  const changeParameter = (row: EffectRow, parameter: EffectParameter, value: number) => {
    row.effect.setParameter(parameter.id, value);
    setParameters((current) => ({
      ...current,
      [row.id]: (current[row.id] ?? []).map((item) => item.id === parameter.id ? { ...item, value } : item),
    }));
  };

  const startRecording = () => {
    try {
      recorder.start(recordBus, trackName);
      setRecording(true);
      setTake(null);
      setMessage("Recording live processed audio");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start recording");
    }
  };

  const stopRecording = async () => {
    try {
      const nextTake = await recorder.stop();
      setTake(nextTake);
      setRecording(false);
      setMessage("Take captured — ready to download");
    } catch (error) {
      setRecording(false);
      setMessage(error instanceof Error ? error.message : "Recording failed");
    }
  };

  return (
    <section className="ovs-pro-tools" aria-label="Professional audio tools">
      <header className="ovs-pro-tools__header">
        <div><span className="ovs-pro-tools__eyebrow">OSCAR VIBE STUDIO · INSERT RACK</span><h2>Vocal & Track Processing</h2><p>Live effects are applied to the selected audio path.</p></div>
        <div className="ovs-pro-tools__record"><span className={recording ? "is-recording" : ""}>● {recording ? "REC" : "READY"}</span><button type="button" onClick={recording ? stopRecording : startRecording}>{recording ? "■ Stop" : "● Record"}</button></div>
      </header>
      <div className="ovs-pro-tools__grid">
        {rows.map((row) => (
          <article className="ovs-pro-tools__effect" key={row.id}>
            <div className="ovs-pro-tools__effect-head"><div><strong>{row.label}</strong><small>{row.id.toUpperCase()}</small></div><button type="button" className={enabled[row.id] ? "is-on" : ""} aria-pressed={!!enabled[row.id]} onClick={() => toggle(row)}>{enabled[row.id] ? "ON" : "BYPASS"}</button></div>
            <div className="ovs-pro-tools__parameters">
              {(parameters[row.id] ?? []).map((parameter) => (
                <label key={parameter.id}><span>{parameter.id.replace(/([A-Z])/g, " $1")} <b>{typeof parameter.value === "number" ? parameter.value.toFixed(parameter.max && parameter.max <= 1 ? 2 : 1) : String(parameter.value)}{parameter.unit ? ` ${parameter.unit}` : ""}</b></span><input type="range" min={parameter.min ?? 0} max={parameter.max ?? 1} step={(parameter.max ?? 1) - (parameter.min ?? 0) > 100 ? 1 : 0.1} value={Number(parameter.value)} disabled={!enabled[row.id]} onChange={(event) => changeParameter(row, parameter, Number(event.target.value))} /></label>
              ))}
            </div>
          </article>
        ))}
      </div>
      <footer className="ovs-pro-tools__footer"><span>{message}</span>{take && <button type="button" onClick={() => downloadRecordedTake(take)}>Download take ({take.mimeType.split(";")[0]})</button>}</footer>
      <p className="ovs-pro-tools__note">Pitch correction requires a dedicated pitch-shifting DSP processor; this rack does not fake tuning with a visual-only control.</p>
    </section>
  );
}
