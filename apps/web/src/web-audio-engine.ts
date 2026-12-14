
/**
 * Oscar Vibe Studio — Web Audio Engine
 *
 * Browser audio engine implementation.
 *
 * Features:
 * - AudioContext lifecycle
 * - Master output gain
 * - Audio source routing
 * - Parallel AudioWorklet metering
 * - Real-time meter callbacks
 *
 * The metering branch does not interrupt the audio signal.
 */

import type {
  AudioEngine,
  AudioEngineConfig,
} from "../../../core/src/audio-engine";

export interface LiveMeterChannel {
  channel: number;
  peak: number;
  rms: number;
  peakDbfs: number;
  rmsDbfs: number;
  peakHold: number;
  peakHoldDbfs: number;
  clipped: boolean;
}

export interface LiveMeterUpdate {
  type: "meter-update";
  sequence: number;
  sampleFrame: number;
  sampleRate: number;
  channels: LiveMeterChannel[];
}

export type MeterUpdateCallback = (
  sourceId: string,
  sourceName: string,
  update: LiveMeterUpdate
) => void;

export interface WebAudioEngineOptions {
  workletUrl: string;
  updateRate?: number;
  peakHoldMs?: number;
  onMeterUpdate?: MeterUpdateCallback;
}

interface ConnectedSource {
  source: AudioNode;
  meterNode: AudioWorkletNode;
  name: string;
}

export class WebAudioEngine implements AudioEngine {
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private readonly sources = new Map<
    string,
    ConnectedSource
  >();

  private readonly options: WebAudioEngineOptions;

  private initialized = false;
  private disposed = false;

  constructor(options: WebAudioEngineOptions) {
    if (!options.workletUrl) {
      throw new Error("An AudioWorklet URL is required.");
    }

    this.options = {
      updateRate: 30,
      peakHoldMs: 1500,
      ...options,
    };
  }

  get state(): "closed" | "ready" | "running" {
    if (!this.context || this.context.state === "closed") {
      return "closed";
    }

    return this.context.state === "running"
      ? "running"
      : "ready";
  }

  get audioContext(): AudioContext | null {
    return this.context;
  }

  get sampleRate(): number {
    return this.context?.sampleRate ?? 0;
  }

  /**
   * Initialize the browser audio engine.
   */
  async initialize(
    config: AudioEngineConfig = {}
  ): Promise<void> {
    this.assertNotDisposed();

    if (this.initialized) return;

    const context = new AudioContext({
      sampleRate: config.sampleRate,
      latencyHint: "interactive",
    });

    try {
      await context.audioWorklet.addModule(
        this.options.workletUrl
      );

      this.context = context;
      this.masterGain = context.createGain();

      this.masterGain.gain.value = 1;
      this.masterGain.connect(context.destination);

      this.initialized = true;
    } catch (error) {
      await context.close();

      throw new Error(
        `Audio engine initialization failed: ${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      );
    }
  }

  /**
   * Resume audio playback.
   *
   * Call this from a user interaction such as Play.
   */
  async resume(): Promise<void> {
    this.assertInitialized();

    if (this.context?.state === "suspended") {
      await this.context.resume();
    }
  }

  /**
   * Suspend audio playback.
   */
  async suspend(): Promise<void> {
    this.assertInitialized();

    if (this.context?.state === "running") {
      await this.context.suspend();
    }
  }

  /**
   * Set master output gain.
   */
  setMasterGain(gain: number): void {
    this.assertInitialized();

    if (!Number.isFinite(gain) || gain < 0 || gain > 4) {
      throw new RangeError(
        "Master gain must be between 0 and 4."
      );
    }

    this.masterGain!.gain.setTargetAtTime(
      gain,
      this.context!.currentTime,
      0.01
    );
  }

  /**
   * Connect an audio source to the master output
   * and create a parallel metering branch.
   *
   * The source remains audible even if meter
   * updates are delayed.
   */
  connectSource(
    id: string,
    name: string,
    source: AudioNode
  ): void {
    this.assertInitialized();

    if (!id.trim()) {
      throw new Error("Source ID cannot be empty.");
    }

    if (this.sources.has(id)) {
      throw new Error(
        `Audio source "${id}" is already connected.`
      );
    }

    const context = this.context!;

    if (source.context !== context) {
      throw new Error(
        "Audio source belongs to a different AudioContext."
      );
    }

    const meterNode = new AudioWorkletNode(
      context,
      "oscar-meter-processor",
      {
        numberOfInputs: 1,
        numberOfOutputs: 0,
        channelCount: 2,
        channelCountMode: "max",
        channelInterpretation: "speakers",
        processorOptions: {
          updateRate: this.options.updateRate,
          peakHoldMs: this.options.peakHoldMs,
        },
      }
    );

    meterNode.port.onmessage = (event: MessageEvent) => {
      const update = event.data as LiveMeterUpdate;

      if (
        update?.type !== "meter-update" ||
        !Array.isArray(update.channels)
      ) {
        return;
      }

      this.options.onMeterUpdate?.(
        id,
        name,
        update
      );
    };

    // Main audio path.
    source.connect(this.masterGain!);

    // Parallel analysis path.
    source.connect(meterNode);

    this.sources.set(id, {
      source,
      meterNode,
      name,
    });
  }

  /**
   * Disconnect a source from the master output
   * and its metering branch.
   */
  disconnectSource(id: string): void {
    const connected = this.sources.get(id);

    if (!connected) return;

    connected.source.disconnect(this.masterGain!);
    connected.source.disconnect(connected.meterNode);

    connected.meterNode.port.onmessage = null;
    connected.meterNode.port.close();
    connected.meterNode.disconnect();

    this.sources.delete(id);
  }

  /**
   * Update the display name associated with a source.
   */
  getConnectedSources(): string[] {
    return Array.from(this.sources.keys());
  }

  /**
   * Dispose of the engine and close AudioContext.
   */
  async dispose(): Promise<void> {
    if (this.disposed) return;

    for (const id of this.sources.keys()) {
      this.disconnectSource(id);
    }

    this.masterGain?.disconnect();
    this.masterGain = null;

    if (this.context) {
      await this.context.close();
      this.context = null;
    }

    this.initialized = false;
    this.disposed = true;
  }

  private assertInitialized(): void {
    this.assertNotDisposed();

    if (!this.initialized || !this.context) {
      throw new Error(
        "Audio engine is not initialized."
      );
    }
  }

  private assertNotDisposed(): void {
    if (this.disposed) {
      throw new Error(
        "Audio engine has been disposed."
      );
    }
  }
}
