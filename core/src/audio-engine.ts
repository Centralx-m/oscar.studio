export interface AudioEngineConfig {
  sampleRate?: number;
}

export interface AudioEngine {
  readonly state: "closed" | "ready" | "running";
  readonly audioContext: AudioContext | null;
  readonly sampleRate: number;
  initialize(config?: AudioEngineConfig): Promise<void>;
  resume(): Promise<void>;
  suspend(): Promise<void>;
  setMasterGain(gain: number): void;
  connectSource(id: string, name: string, source: AudioNode): void;
  disconnectSource(id: string): void;
  getConnectedSources(): string[];
  dispose(): Promise<void>;
}
