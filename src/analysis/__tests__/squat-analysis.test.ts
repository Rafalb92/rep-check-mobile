import type { PoseFrame, PoseRecording } from "@/vision/pose-recorder";

import {
  hiddenLeg,
  legAt,
  makeFrame,
  makeRecording,
} from "../../test-utils/pose-fixtures";
import { analyzeSquat } from "../squat-analysis";

const FRAME_MS = 1000 / 30;
const STANDING = 175;

/** Linear move of the knee angle to `to` over `ms`; `hold` keeps the current angle. */
type Segment = { to: number; ms: number } | { hold: number };

interface RecordingSpec {
  segments: Segment[];
  /** Leg whose knee follows the segments; the other leg is hidden. */
  side?: "left" | "right";
  /** Frame indices where the analysed leg is hidden too. */
  hiddenFrames?: (i: number) => boolean;
}

/**
 * Builds a recording where the knee angle follows piecewise-linear segments.
 * Every segment ends exactly on a frame, so bottoms land on exact angles.
 */
function squatRecording({
  segments,
  side = "left",
  hiddenFrames = () => false,
}: RecordingSpec): PoseRecording {
  const other = side === "left" ? "right" : "left";
  const points: { t: number; angle: number }[] = [{ t: 0, angle: STANDING }];

  for (const seg of segments) {
    const from = points[points.length - 1];
    const to = "hold" in seg ? from.angle : seg.to;
    const ms = "hold" in seg ? seg.hold : seg.ms;
    const steps = Math.max(1, Math.round(ms / FRAME_MS));
    for (let k = 1; k <= steps; k++) {
      points.push({
        t: from.t + (ms * k) / steps,
        angle: from.angle + ((to - from.angle) * k) / steps,
      });
    }
  }

  const frames: PoseFrame[] = points.map(({ t, angle }, i) =>
    makeFrame(t, {
      ...hiddenLeg(other),
      ...(hiddenFrames(i) ? hiddenLeg(side) : legAt(side, angle)),
    }),
  );
  return makeRecording(frames);
}

/** One rep: down to `bottom` in `downMs`, back up in `upMs`, then a standing pause. */
const rep = (bottom: number, downMs = 1500, upMs = 1500): Segment[] => [
  { to: bottom, ms: downMs },
  { to: STANDING, ms: upMs },
  { hold: 1000 },
];

describe("analyzeSquat", () => {
  it("derives descentMs and ascentMs from the rep timestamps", () => {
    const { reps } = analyzeSquat(
      squatRecording({ segments: [{ hold: 1000 }, ...rep(90, 1500, 800), ...rep(95, 1200, 600)] }),
    );

    expect(reps).toHaveLength(2);
    for (const r of reps) {
      expect(r.descentMs).toBeCloseTo(r.bottomT - r.startT, 9);
      expect(r.ascentMs).toBeCloseTo(r.endT - r.bottomT, 9);
    }
  });

  it("measures a slow descent and fast ascent the right way round", () => {
    const { reps } = analyzeSquat(
      squatRecording({ segments: [{ hold: 1000 }, ...rep(90, 1500, 800)] }),
    );
    const [r] = reps;

    // Reps start and end at the return threshold (standing - 15° = 160°), not at
    // standing itself, so each phase covers only the part of the move below 160°.
    const expectedDescent = 1500 * (160 - 90) / (STANDING - 90); // ~1235 ms
    const expectedAscent = 800 * (160 - 90) / (STANDING - 90); // ~659 ms
    expect(Math.abs(r.descentMs - expectedDescent)).toBeLessThanOrEqual(FRAME_MS);
    expect(Math.abs(r.ascentMs - expectedAscent)).toBeLessThanOrEqual(FRAME_MS);
    expect(r.descentMs).toBeGreaterThan(r.ascentMs);
  });

  it("returns side null and no reps when no knee is visible", () => {
    const frames = Array.from({ length: 60 }, (_, i) =>
      makeFrame(i * FRAME_MS, { ...hiddenLeg("left"), ...hiddenLeg("right") }),
    );
    expect(analyzeSquat(makeRecording(frames))).toEqual({
      side: null,
      angleSeries: [],
      reps: [],
      avgDepth: null,
      depthSpread: null,
      avgDescentMs: null,
      avgAscentMs: null,
      avgTrunkShinDiff: null,
      validFrameRatio: 0,
    });
  });

  it("returns side null for an empty recording", () => {
    const result = analyzeSquat(makeRecording([]));
    expect(result.side).toBeNull();
    expect(result.reps).toEqual([]);
  });

  it("numbers reps from 1 and summarises depth across reps", () => {
    const result = analyzeSquat(
      squatRecording({ segments: [{ hold: 1000 }, ...rep(90), ...rep(100), ...rep(110)] }),
    );

    expect(result.reps.map((r) => r.index)).toEqual([1, 2, 3]);
    expect(result.reps.map((r) => r.minAngle)).toEqual([
      expect.closeTo(90, 6),
      expect.closeTo(100, 6),
      expect.closeTo(110, 6),
    ]);
    expect(result.avgDepth).toBeCloseTo(100, 6);
    expect(result.depthSpread).toBeCloseTo(20, 6);
  });

  it("averages descent and ascent times over all reps", () => {
    const { reps, avgDescentMs, avgAscentMs } = analyzeSquat(
      squatRecording({
        segments: [{ hold: 1000 }, ...rep(90, 1500, 800), ...rep(90, 900, 1200)],
      }),
    );
    expect(avgDescentMs).toBeCloseTo((reps[0].descentMs + reps[1].descentMs) / 2, 9);
    expect(avgAscentMs).toBeCloseTo((reps[0].ascentMs + reps[1].ascentMs) / 2, 9);
  });

  it("returns no reps but keeps the side when the knee never bends enough", () => {
    const result = analyzeSquat(
      squatRecording({ segments: [{ hold: 1000 }, ...rep(150)] }),
    );
    expect(result.side).toBe("left");
    expect(result.reps).toEqual([]);
    expect(result.avgDepth).toBeNull();
    expect(result.depthSpread).toBeNull();
    expect(result.avgDescentMs).toBeNull();
    expect(result.avgAscentMs).toBeNull();
  });

  it("analyses the visible leg when the other one is occluded (side view)", () => {
    const result = analyzeSquat(
      squatRecording({ side: "right", segments: [{ hold: 1000 }, ...rep(90)] }),
    );
    expect(result.side).toBe("right");
    expect(result.reps).toHaveLength(1);
  });

  it("keeps one series entry per frame and reports the share of valid frames", () => {
    const rec = squatRecording({
      segments: [{ hold: 1000 }, ...rep(90), ...rep(90)],
      hiddenFrames: (i) => i % 4 === 0,
    });
    const result = analyzeSquat(rec);

    expect(result.angleSeries).toHaveLength(rec.frames.length);
    expect(result.angleSeries.map((s) => s.t)).toEqual(rec.frames.map((f) => f.t));
    const expectedRatio =
      rec.frames.filter((_, i) => i % 4 !== 0).length / rec.frames.length;
    expect(result.validFrameRatio).toBeCloseTo(expectedRatio, 9);
    // Losing every 4th frame must not break rep detection.
    expect(result.reps).toHaveLength(2);
  });
});
