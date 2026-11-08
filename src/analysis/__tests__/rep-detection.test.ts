import type { KneeAngleSample } from "../knee-angles";
import {
    detectReps,
    pickPrimarySide,
    type AngleSample,
} from "../rep-detection";

/** Builds an evenly spaced angle series (dt ms apart) from a list of values. */
function series(values: (number | null)[], dt = 300): AngleSample[] {
  return values.map((angle, i) => ({ t: i * dt, angle }));
}

// Standing ~175 -> thresholds: enter below 135, exit at/above 160 (defaults)
const ONE_SQUAT = [175, 170, 150, 120, 90, 80, 90, 120, 150, 170, 175];

describe("detectReps", () => {
  it("counts clean squats", () => {
    const reps = detectReps(series([...ONE_SQUAT, ...ONE_SQUAT, ...ONE_SQUAT]));
    expect(reps).toHaveLength(3);
  });

  it("reports timing and depth of a rep", () => {
    const [rep] = detectReps(series(ONE_SQUAT));
    expect(rep.startT).toBe(300); // last sample near standing (170) before descent
    expect(rep.bottomT).toBe(1500); // sample with the minimum angle (80)
    expect(rep.endT).toBe(2700); // first sample back near standing (170)
    expect(rep.minAngle).toBe(80);
  });

  it("ignores jitter around the enter threshold (hysteresis)", () => {
    const jittery = [175, 150, 137, 133, 137, 133, 137, 80, 120, 165, 175];
    expect(detectReps(series(jittery))).toHaveLength(1);
  });

  it("ignores jitter around the exit threshold (hysteresis)", () => {
    const jittery = [175, 150, 90, 80, 158, 162, 158, 162, 158, 175];
    expect(detectReps(series(jittery))).toHaveLength(1);
  });

  it("does not count bends shallower than minDepthDeg", () => {
    expect(
      detectReps(series([175, 160, 150, 145, 150, 160, 175])),
    ).toHaveLength(0);
  });

  it("filters out single-frame glitches shorter than minRepMs", () => {
    expect(detectReps(series([175, 175, 100, 175, 175], 100))).toHaveLength(0);
  });

  it("uses a percentile for standing, so one outlier frame cannot break detection", () => {
    // Typical standing is 160; a single 180 outlier would push max-based thresholds too high
    const withOutlier = [
      180, 160, 160, 160, 130, 110, 100, 110, 130, 160, 160, 160,
    ];
    expect(detectReps(series(withOutlier))).toHaveLength(1);
  });

  it("skips null samples without breaking a rep", () => {
    const reps = detectReps(series([175, 150, null, null, 90, null, 150, 170]));
    expect(reps).toHaveLength(1);
    expect(reps[0].minAngle).toBe(90);
  });

  it("does not count an unfinished rep at the end of the recording", () => {
    expect(detectReps(series([175, 150, 90, 80]))).toHaveLength(0);
  });

  it("requires starting from the standing position", () => {
    // Recording starts mid-squat: the first ascent is not a full rep
    const reps = detectReps(series([90, 120, 170, 150, 90, 170]));
    expect(reps).toHaveLength(1);
  });

  it("respects custom depth", () => {
    const reps = detectReps(series([175, 160, 150, 145, 150, 160, 175]), {
      minDepthDeg: 20,
    });
    expect(reps).toHaveLength(1);
  });
});

describe("pickPrimarySide", () => {
  const sample = (
    left: number | null,
    right: number | null,
  ): KneeAngleSample => ({
    t: 0,
    left,
    right,
  });

  it("picks the side with more valid frames", () => {
    const samples = [sample(90, null), sample(100, null), sample(110, 95)];
    expect(pickPrimarySide(samples)).toBe("left");
  });

  it("returns null when neither side has data", () => {
    expect(pickPrimarySide([sample(null, null)])).toBeNull();
  });
});
