
export interface StereoPanGains {
  left: number;
  right: number;
}

export class MixerPan {
  private position = 0;

  setPosition(position: number): number {
    if (!Number.isFinite(position)) {
      throw new RangeError("Pan must be finite.");
    }

    this.position = Math.max(
      -1,
      Math.min(1, position)
    );

    return this.position;
  }

  getPosition(): number {
    return this.position;
  }

  /**
   * Equal-power pan law.
   * -1 = full left
   *  0 = center
   * +1 = full right
   */
  getStereoGains(): StereoPanGains {
    const angle =
      (this.position + 1) * Math.PI / 4;

    return {
      left: Math.cos(angle),
      right: Math.sin(angle),
    };
  }

  getLabel(): string {
    if (Math.abs(this.position) < 0.01) {
      return "C";
    }

    const percentage = Math.round(
      Math.abs(this.position) * 100
    );

    return this.position < 0
      ? `L${percentage}`
      : `R${percentage}`;
  }

  reset(): void {
    this.position = 0;
  }
}
