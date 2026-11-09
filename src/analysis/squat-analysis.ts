import type { PoseFrame, PoseRecording } from "@/vision/pose-recorder";

import { computeKneeAngles } from "./knee-angles";
import type { Side } from "./landmarks";
import { postureAt } from "./posture";
import {
    detectReps,
    pickPrimarySide,
    type AngleSample,
    type Rep,
} from "./rep-detection";

export interface RepMetrics extends Rep {
  /** 1-based rep number, for display. */
  index: number;
  /** Time from leaving standing to the bottom of the rep (ms). */
  descentMs: number;
  /** Time from the bottom back to standing (ms). */
  ascentMs: number;
  /** Trunk angle from vertical at the bottom, in degrees; null if not measurable. */
  trunkLean: number | null;
  /** Shin angle from vertical at the bottom, in degrees; null if not measurable. */
  shinAngle: number | null;
  /** trunkLean - shinAngle: positive = trunk more inclined than the shin. */
  trunkShinDiff: number | null;
}

export interface SquatAnalysis {
  /** Leg used for the analysis, or null if no knee was reliably visible. */
  side: Side | null;
  /** Knee angle over time for the analysed side (for charts). */
  angleSeries: AngleSample[];
  reps: RepMetrics[];
  /** Mean of per-rep minimum angles, in degrees (lower = deeper). */
  avgDepth: number | null;
  /** Max minus min of per-rep depths: how consistent the depth was. */
  depthSpread: number | null;
  avgDescentMs: number | null;
  avgAscentMs: number | null;
  /** Mean trunk-shin difference at the bottom across reps where it was measurable. */
  avgTrunkShinDiff: number | null;
  /** Share of frames with a valid angle on the analysed side (0..1). */
  validFrameRatio: number;
}

/** Mean of the non-null values, or null if there are none. */
function mean(values: readonly (number | null)[]): number | null {
  let sum = 0;
  let count = 0;
  for (const v of values) {
    if (v == null) continue;
    sum += v;
    count += 1;
  }
  return count > 0 ? sum / count : null;
}

/** Full squat analysis pipeline: knee angles -> primary side -> reps -> metrics. */
export function analyzeSquat(rec: PoseRecording): SquatAnalysis {
  const angles = computeKneeAngles(rec);
  const side = pickPrimarySide(angles);

  if (side == null) {
    return {
      side: null,
      angleSeries: [],
      reps: [],
      avgDepth: null,
      depthSpread: null,
      avgDescentMs: null,
      avgAscentMs: null,
      avgTrunkShinDiff: null,
      validFrameRatio: 0,
    };
  }

  const angleSeries: AngleSample[] = angles.map((s) => ({
    t: s.t,
    angle: s[side],
  }));
  const validFrames = angleSeries.filter((s) => s.angle != null).length;

  // Rep timestamps are copied from frames, so exact lookup by t is safe
  const frameByT = new Map<number, PoseFrame>(rec.frames.map((f) => [f.t, f]));

  const reps: RepMetrics[] = detectReps(angleSeries).map((rep, i) => {
    const bottomFrame = frameByT.get(rep.bottomT);
    const posture =
      bottomFrame == null
        ? null
        : postureAt(bottomFrame, side, rec.imageWidth, rec.imageHeight);

    return {
      ...rep,
      index: i + 1,
      descentMs: rep.bottomT - rep.startT,
      ascentMs: rep.endT - rep.bottomT,
      trunkLean: posture?.trunkLean ?? null,
      shinAngle: posture?.shinAngle ?? null,
      trunkShinDiff:
        posture == null ? null : posture.trunkLean - posture.shinAngle,
    };
  });

  const depths = reps.map((r) => r.minAngle);

  return {
    side,
    angleSeries,
    reps,
    avgDepth: mean(depths),
    depthSpread:
      depths.length > 0 ? Math.max(...depths) - Math.min(...depths) : null,
    avgDescentMs: mean(reps.map((r) => r.descentMs)),
    avgAscentMs: mean(reps.map((r) => r.ascentMs)),
    avgTrunkShinDiff: mean(reps.map((r) => r.trunkShinDiff)),
    validFrameRatio:
      angleSeries.length > 0 ? validFrames / angleSeries.length : 0,
  };
}
