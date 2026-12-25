import { describe, expect, it } from "vitest";
import { TempoMap } from "./tempo-map";
import { TimelineMath } from "./timeline-math";

describe("TimelineMath time-signature handling", () => {
  it("converts positions using the default 4/4 signature", () => {
    const math = new TimelineMath(new TempoMap(960));

    expect(math.positionToTick({ bar: 2, beat: 3, tick: 120 })).toBe(5_880);
    expect(math.tickToPosition(5_880)).toEqual({
      bar: 2,
      beat: 3,
      tick: 120,
    });
  });

  it("starts a new bar when the time signature changes", () => {
    const tempoMap = new TempoMap(960);
    tempoMap.setTimeSignature(7_680, 3, 4);
    const math = new TimelineMath(tempoMap);

    expect(math.positionToTick({ bar: 3, beat: 3, tick: 480 })).toBe(10_080);
    expect(math.tickToPosition(10_080)).toEqual({
      bar: 3,
      beat: 3,
      tick: 480,
    });
  });

  it("uses denominator-aware beat lengths for 6/8", () => {
    const tempoMap = new TempoMap(960);
    tempoMap.setTimeSignature(7_680, 6, 8);
    const math = new TimelineMath(tempoMap);

    expect(math.positionToTick({ bar: 3, beat: 4, tick: 120 })).toBe(9_240);
    expect(math.tickToPosition(9_240)).toEqual({
      bar: 3,
      beat: 4,
      tick: 120,
    });
  });

  it("converts fractional bars across a signature change", () => {
    const tempoMap = new TempoMap(960);
    tempoMap.setTimeSignature(7_680, 3, 4);
    const math = new TimelineMath(tempoMap);

    expect(math.ticksToBars(9_120)).toBeCloseTo(2.5);
    expect(math.barsToTicks(2.5)).toBe(9_120);
  });


  it("rejects a time-signature change inside a bar", () => {
    const tempoMap = new TempoMap(960);

    expect(() => tempoMap.setTimeSignature(1_920, 3, 4)).toThrow(
      "Time-signature changes must occur at a bar boundary",
    );
  });

  it("rejects beats and sub-beat ticks outside the active signature", () => {
    const tempoMap = new TempoMap(960);
    tempoMap.setTimeSignature(7_680, 3, 4);
    const math = new TimelineMath(tempoMap);

    expect(() => math.positionToTick({ bar: 3, beat: 4, tick: 0 })).toThrow();
    expect(() => math.positionToTick({ bar: 3, beat: 1, tick: 960 })).toThrow();
  });

  it("rejects negative or non-finite tick inputs", () => {
    const math = new TimelineMath(new TempoMap(960));

    expect(() => math.ticksToBars(-1)).toThrow();
    expect(() => math.clampTick(Number.NaN)).toThrow();
  });
});
