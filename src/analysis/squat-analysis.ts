import type { PoseRecording } from "@/vision/pose-recorder";

import { computeKneeAngles } from "./knee-angles";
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
}

export interface SquatAnalysis {
  /** Leg used for the analysis, or null if no knee was reliably visible. */
  side: "left" | "right" | null;
  /** Knee angle over time for the analysed side (for charts). */
  angleSeries: AngleSample[];
  reps: RepMetrics[];
  /** Mean of per-rep minimum angles, in degrees (lower = deeper). */
  avgDepth: number | null;
  /** Max minus min of per-rep depths: how consistent the depth was. */
  depthSpread: number | null;
  avgDescentMs: number | null;
  avgAscentMs: number | null;
  /** Share of frames with a valid angle on the analysed side (0..1). */
  validFrameRatio: number;
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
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
      validFrameRatio: 0,
    };
  }

  const angleSeries: AngleSample[] = angles.map((s) => ({
    t: s.t,
    angle: s[side],
  }));
  const validFrames = angleSeries.filter((s) => s.angle != null).length;

  const reps: RepMetrics[] = detectReps(angleSeries).map((rep, i) => ({
    ...rep,
    index: i + 1,
    descentMs: rep.bottomT - rep.startT,
    ascentMs: rep.endT - rep.bottomT,
  }));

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
    validFrameRatio:
      angleSeries.length > 0 ? validFrames / angleSeries.length : 0,
  };
}
