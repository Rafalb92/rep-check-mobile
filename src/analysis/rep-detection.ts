import type { KneeAngleSample } from "./knee-angles";
import type { Side } from "./landmarks";
/** A single joint-angle signal over time; null where the angle is unreliable. */
export interface AngleSample {
  t: number;
  angle: number | null;
}

export interface Rep {
  /** Last moment the joint was near its standing angle before the descent (ms). */
  startT: number;
  /** Moment of the smallest angle, i.e. the bottom of the rep (ms). */
  bottomT: number;
  /** First moment the joint was back near its standing angle (ms). */
  endT: number;
  /** Smallest angle in the rep, in degrees (lower = deeper). */
  minAngle: number;
}

export interface RepDetectionOptions {
  /** Degrees below standing the joint must bend for a rep to count. */
  minDepthDeg?: number;
  /** A rep ends once the joint is within this many degrees of standing. */
  returnMarginDeg?: number;
  /** Shorter reps are treated as glitches (e.g. one mis-detected frame). */
  minRepMs?: number;
  /** Percentile of all angles used as the standing reference (0..1). */
  standingPercentile?: number;
}

const DEFAULTS: Required<RepDetectionOptions> = {
  minDepthDeg: 40,
  returnMarginDeg: 15,
  minRepMs: 500,
  standingPercentile: 0.95,
};

/**
 * Side with more frames that have a valid knee angle, or null if neither has any.
 * Analysing one consistent side avoids jumps when the occluded leg flickers in and out.
 */
export function pickPrimarySide(
  samples: readonly KneeAngleSample[],
): Side | null {
  let left = 0;
  let right = 0;
  for (const s of samples) {
    if (s.left != null) left += 1;
    if (s.right != null) right += 1;
  }
  if (left === 0 && right === 0) return null;
  return left >= right ? "left" : "right";
}

/** Nearest-rank percentile of a non-empty array. */
function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.round(p * (sorted.length - 1))];
}

/**
 * Splits a joint-angle signal into reps.
 *
 * Uses hysteresis: a rep starts when the angle drops below
 * `standing - minDepthDeg` and ends when it rises above
 * `standing - returnMarginDeg`. The gap between the two thresholds keeps
 * noise around a single threshold from counting one rep twice.
 * Standing comes from a high percentile rather than the max, so a single
 * outlier frame cannot shift the thresholds. Only completed reps are returned.
 */
export function detectReps(
  samples: readonly AngleSample[],
  options: RepDetectionOptions = {},
): Rep[] {
  const opts = { ...DEFAULTS, ...options };

  const signal: { t: number; angle: number }[] = [];
  for (const s of samples) {
    if (s.angle != null) signal.push({ t: s.t, angle: s.angle });
  }
  if (signal.length === 0) return [];

  const standing = percentile(
    signal.map((s) => s.angle),
    opts.standingPercentile,
  );
  const enterBelow = standing - opts.minDepthDeg;
  const exitAbove = standing - opts.returnMarginDeg;

  const reps: Rep[] = [];
  let inRep = false;
  // Null until standing is seen, so a recording that starts mid-squat
  // does not produce a partial first rep.
  let lastUpT: number | null = null;
  let bottom = signal[0];

  for (const s of signal) {
    if (!inRep) {
      if (s.angle >= exitAbove) {
        lastUpT = s.t;
      } else if (s.angle < enterBelow && lastUpT != null) {
        inRep = true;
        bottom = s;
      }
      continue;
    }

    if (s.angle < bottom.angle) bottom = s;
    if (s.angle >= exitAbove) {
      inRep = false;
      const startT = lastUpT ?? s.t; // always set: a rep starts only after standing
      if (s.t - startT >= opts.minRepMs) {
        reps.push({
          startT,
          bottomT: bottom.t,
          endT: s.t,
          minAngle: bottom.angle,
        });
      }
      lastUpT = s.t;
    }
  }

  return reps;
}
