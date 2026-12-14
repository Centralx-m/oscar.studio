export type AutomationPoint = {
  time: number;
  value: number;
  curve?: "linear" | "exponential";
};

export class AudioAutomation {
  private readonly points: AutomationPoint[] = [];

  constructor(
    readonly id: string,
    readonly parameter: AudioParam,
  ) {}

  addPoint(point: AutomationPoint): void {
    if (
      !Number.isFinite(point.time) ||
      !Number.isFinite(point.value) ||
      point.time < 0
    ) {
      throw new RangeError("Invalid automation point.");
    }

    if (
      point.curve === "exponential" &&
      point.value <= 0
    ) {
      throw new RangeError(
        "Exponential automation requires a positive value.",
      );
    }

    this.points.push({ ...point });

    this.points.sort((a, b) => a.time - b.time);
  }

  removePoint(index: number): void {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.points.length
    ) {
      throw new RangeError("Invalid automation point index.");
    }

    this.points.splice(index, 1);
  }

  clear(): void {
    this.points.length = 0;
  }

  getPoints(): AutomationPoint[] {
    return this.points.map((point) => ({ ...point }));
  }

  schedule(startTime: number): void {
    if (!Number.isFinite(startTime) || startTime < 0) {
      throw new RangeError("Invalid automation start time.");
    }

    this.parameter.cancelScheduledValues(startTime);

    if (this.points.length === 0) return;

    const first = this.points[0];

    this.parameter.setValueAtTime(
      this.parameter.value,
      startTime,
    );

    if (first.time > 0) {
      this.parameter.setValueAtTime(
        this.parameter.value,
        startTime + first.time,
      );
    }

    for (let i = 0; i < this.points.length; i++) {
      const point = this.points[i];
      const next = this.points[i + 1];

      const absoluteTime = startTime + point.time;

      if (
        next &&
        next.curve === "exponential" &&
        point.value > 0
      ) {
        this.parameter.setValueAtTime(
          point.value,
          absoluteTime,
        );

        this.parameter.exponentialRampToValueAtTime(
          next.value,
          startTime + next.time,
        );
      } else if (next) {
        this.parameter.setValueAtTime(
          point.value,
          absoluteTime,
        );

        this.parameter.linearRampToValueAtTime(
          next.value,
          startTime + next.time,
        );
      } else {
        this.parameter.setValueAtTime(
          point.value,
          absoluteTime,
        );
      }
    }
  }

  cancel(time: number): void {
    if (!Number.isFinite(time) || time < 0) {
      throw new RangeError("Invalid cancellation time.");
    }

    this.parameter.cancelScheduledValues(time);
    this.parameter.setValueAtTime(
      this.parameter.value,
      time,
    );
  }
          }
