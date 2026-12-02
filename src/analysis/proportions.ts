import type { PoseRecording } from "@/vision/pose-recorder";

import type { Side } from "./landmarks";
import type { AngleSample } from "./rep-detection";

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
  // TODO
  throw new Error("not implemented");
}
