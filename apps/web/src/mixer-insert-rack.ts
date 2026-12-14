// apps/web/src/mixer-insert-rack.ts //

export interface MixerInsertProcessor {
  id: string;
  input: AudioNode;
  output: AudioNode;
  enabled: boolean;
}

type AudioEdge = [AudioNode, AudioNode];

export class MixerInsertRack {
  readonly input: GainNode;
  readonly output: GainNode;

  private inserts: MixerInsertProcessor[] = [];
  private edges: AudioEdge[] = [];
  private disposed = false;

  constructor(private readonly context: AudioContext) {
    this.input = context.createGain();
    this.output = context.createGain();

    this.rebuild();
  }

  add(insert: MixerInsertProcessor): void {
    this.assertActive();

    if (this.inserts.some((item) => item.id === insert.id)) {
      throw new Error(`Insert already exists: ${insert.id}`);
    }

    this.inserts.push(insert);
    this.rebuild();
  }

  remove(insertId: string): void {
    this.assertActive();

    this.inserts = this.inserts.filter(
      (insert) => insert.id !== insertId,
    );

    this.rebuild();
  }

  setEnabled(insertId: string, enabled: boolean): void {
    this.assertActive();

    const insert = this.inserts.find(
      (item) => item.id === insertId,
    );

    if (!insert) throw new Error(`Unknown insert: ${insertId}`);

    insert.enabled = enabled;
    this.rebuild();
  }

  move(insertId: string, targetIndex: number): void {
    this.assertActive();

    const currentIndex = this.inserts.findIndex(
      (insert) => insert.id === insertId,
    );

    if (currentIndex < 0) {
      throw new Error(`Unknown insert: ${insertId}`);
    }

    const [insert] = this.inserts.splice(currentIndex, 1);

    const safeIndex = Math.max(
      0,
      Math.min(this.inserts.length, Math.floor(targetIndex)),
    );

    this.inserts.splice(safeIndex, 0, insert);
    this.rebuild();
  }

  getInserts(): ReadonlyArray<MixerInsertProcessor> {
    return this.inserts.map((insert) => ({ ...insert }));
  }

  dispose(): void {
    if (this.disposed) return;

    this.disconnectOwnedEdges();

    this.input.disconnect();
    this.output.disconnect();

    this.inserts = [];
    this.disposed = true;
  }

  private rebuild(): void {
    this.disconnectOwnedEdges();

    const active = this.inserts.filter(
      (insert) => insert.enabled,
    );

    const chain: AudioNode[] = [
      this.input,
      ...active.flatMap((insert) => [
        insert.input,
        insert.output,
      ]),
      this.output,
    ];

    for (let index = 0; index < chain.length - 1; index++) {
      const source = chain[index];
      const destination = chain[index + 1];

      source.connect(destination);
      this.edges.push([source, destination]);
    }
  }

  private disconnectOwnedEdges(): void {
    for (const [source, destination] of this.edges) {
      source.disconnect(destination);
    }

    this.edges = [];
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("Insert rack has been disposed");
    }
  }
}
