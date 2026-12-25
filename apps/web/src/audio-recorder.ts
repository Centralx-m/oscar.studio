export type RecordedTake = {
  id: string;
  name: string;
  blob: Blob;
  mimeType: string;
  durationMs: number;
  createdAt: string;
};

export type RecorderState = "idle" | "recording" | "stopping";

/** Records a live input or mixer bus into a reusable audio take. */
export class AudioRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;
  private state: RecorderState = "idle";

  getState(): RecorderState { return this.state; }

  static supportedMimeType(): string {
    const candidates = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm"];
    return candidates.find((type) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) ?? "";
  }

  start(source: MediaStream | MediaStreamAudioDestinationNode, name = "Recorded take"): void {
    if (this.state !== "idle") throw new Error("Recorder is already active.");
    const stream = source instanceof MediaStreamAudioDestinationNode ? source.stream : source;
    const mimeType = AudioRecorder.supportedMimeType();
    this.chunks = [];
    this.recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    this.recorder.ondataavailable = (event) => { if (event.data.size) this.chunks.push(event.data); };
    this.recorder.start(250);
    this.startedAt = performance.now();
    this.state = "recording";
    this.takeName = name;
  }

  private takeName = "Recorded take";

  stop(): Promise<RecordedTake> {
    if (!this.recorder || this.state !== "recording") {
      return Promise.reject(new Error("No active recording."));
    }
    const recorder = this.recorder;
    this.state = "stopping";
    return new Promise((resolve, reject) => {
      recorder.onerror = () => { this.state = "idle"; this.recorder = null; reject(new Error("Audio recording failed.")); };
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: recorder.mimeType || "audio/webm" });
        const take: RecordedTake = {
          id: `take-${Date.now().toString(36)}`,
          name: this.takeName,
          blob,
          mimeType: blob.type,
          durationMs: Math.max(0, performance.now() - this.startedAt),
          createdAt: new Date().toISOString(),
        };
        this.chunks = [];
        this.recorder = null;
        this.state = "idle";
        resolve(take);
      };
      recorder.stop();
    });
  }
}

export function downloadRecordedTake(take: RecordedTake): void {
  const url = URL.createObjectURL(take.blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${take.name.replace(/[^a-z0-9-_]+/gi, "-") || "recording"}.webm`;
  anchor.click();
  URL.revokeObjectURL(url);
}
