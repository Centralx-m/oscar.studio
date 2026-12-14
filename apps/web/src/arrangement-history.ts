// apps/web/src/arrangement-history.ts //

export interface ArrangementCommand {
  label: string;
  execute(): void;
  undo(): void;
}

export class ArrangementHistory {
  private undoStack: ArrangementCommand[] = [];
  private redoStack: ArrangementCommand[] = [];

  constructor(private readonly maxHistory = 200) {}

  execute(command: ArrangementCommand): void {
    command.execute();

    this.undoStack.push(command);

    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }

    this.redoStack = [];
  }

  undo(): string | null {
    const command = this.undoStack.pop();
    if (!command) return null;

    command.undo();
    this.redoStack.push(command);

    return command.label;
  }

  redo(): string | null {
    const command = this.redoStack.pop();
    if (!command) return null;

    command.execute();
    this.undoStack.push(command);

    return command.label;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  getState() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      undoLabel: this.undoStack.at(-1)?.label ?? null,
      redoLabel: this.redoStack.at(-1)?.label ?? null,
    };
  }
}

export class ValueCommand<T> implements ArrangementCommand {
  constructor(
    readonly label: string,
    private readonly before: T,
    private readonly after: T,
    private readonly apply: (value: T) => void,
  ) {}

  execute(): void {
    this.apply(this.after);
  }

  undo(): void {
    this.apply(this.before);
  }
}
