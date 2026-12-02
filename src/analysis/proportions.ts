import type { PoseRecording } from "@/vision/pose-recorder";

import type { Point2D } from "./geometry";
import { keypointPx, SIDE_LANDMARKS, type Side } from "./landmarks";
import type { AngleSample } from "./rep-detection";
import { median, percentile } from "./stats";

export interface SegmentProportions {
  /** Femur (hip-knee) length divided by tibia (knee-ankle) length. */
  femurTibiaRatio: number;
  /** Torso (shoulder-hip) length divided by femur length. */
  torsoFemurRatio: number;
  /** Number of standing frames the ratios were measured on. */
  standingFrames: number;
}

export interface ProportionOptions {
  /** Percentile of knee angles used as the standing reference (0..1). */
  standingPercentile?: number;
  /** Frames within this many degrees of standing count as standing. */
  standingMarginDeg?: number;
  /** Minimum usable standing frames for a trustworthy result. */
  minStandingFrames?: number;
  minVisibility?: number;
}

const DEFAULTS: Required<ProportionOptions> = {
  standingPercentile: 0.95,
  standingMarginDeg: 10,
  minStandingFrames: 5,
  minVisibility: 0.5,
};

/**
 * Body segment proportions measured on standing frames only, where segments are
 * close to parallel with the image plane (side view). Medians across frames make
 * the result robust to single mis-detected landmarks.
 *
 * `angleSeries` must be aligned with `rec.frames` (one sample per frame, same order).
 */
export function segmentProportions(
  rec: PoseRecording,
  side: Side,
  angleSeries: readonly AngleSample[],
  options: ProportionOptions = {},
): SegmentProportions | null {
  const opts = { ...DEFAULTS, ...options };

  const validAngles: number[] = [];
  for (const s of angleSeries) {
    if (s.angle != null) validAngles.push(s.angle);
  }
  const standing = percentile(validAngles, opts.standingPercentile);
  if (standing == null) return null;
  const standingAbove = standing - opts.standingMarginDeg;

  const lm = SIDE_LANDMARKS[side];
  const femurTibia: number[] = [];
  const torsoFemur: number[] = [];

  const count = Math.min(rec.frames.length, angleSeries.length);
  for (let i = 0; i < count; i++) {
    const angle = angleSeries[i].angle;
    if (angle == null || angle < standingAbove) continue;

    const frame = rec.frames[i];
    const px = (index: number) =>
      keypointPx(
        frame,
        index,
        rec.imageWidth,
        rec.imageHeight,
        opts.minVisibility,
      );

    const shoulder = px(lm.shoulder);
    const hip = px(lm.hip);
    const knee = px(lm.knee);
    const ankle = px(lm.ankle);
    if (!shoulder || !hip || !knee || !ankle) continue;

    const torso = distance(shoulder, hip);
    const femur = distance(hip, knee);
    const tibia = distance(knee, ankle);
    if (femur === 0 || tibia === 0) continue;

    // Ratios per frame, not per-segment medians: a ratio cancels out the
    // subject's distance to the camera, which can drift during the set.
    femurTibia.push(femur / tibia);
    torsoFemur.push(torso / femur);
  }

  if (femurTibia.length < opts.minStandingFrames) return null;

  return {
    // Non-null: the arrays are non-empty once minStandingFrames >= 1 is met.
    femurTibiaRatio: median(femurTibia)!,
    torsoFemurRatio: median(torsoFemur)!,
    standingFrames: femurTibia.length,
  };
}

function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
