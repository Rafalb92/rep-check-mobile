import type { PoseFrame } from "@/vision/pose-recorder";

import {
    lineAngleToReference,
    PORTRAIT_VERTICAL,
    type Point2D,
} from "./geometry";
import { keypointPx, SIDE_LANDMARKS, type Side } from "./landmarks";

export interface Posture {
  /** Angle of the shoulder-hip line from vertical, in degrees (0 = upright). */
  trunkLean: number;
  /** Angle of the knee-ankle line from vertical, in degrees (0 = vertical shin). */
  shinAngle: number;
}

/**
 * Trunk lean and shin angle relative to `vertical` for one frame, measured in
 * model pixel space. Returns null if any required landmark is missing or below
 * `minVisibility`, or if an angle is undefined.
 */
export function postureAt(
  frame: PoseFrame,
  side: Side,
  imageWidth: number,
  imageHeight: number,
  vertical: Point2D = PORTRAIT_VERTICAL,
  minVisibility = 0.5,
): Posture | null {
  const lm = SIDE_LANDMARKS[side];
  const px = (i: number) =>
    keypointPx(frame, i, imageWidth, imageHeight, minVisibility);

  const shoulder = px(lm.shoulder);
  const hip = px(lm.hip);
  const knee = px(lm.knee);
  const ankle = px(lm.ankle);
  if (!shoulder || !hip || !knee || !ankle) return null;

  const trunkLean = lineAngleToReference(shoulder, hip, vertical);
  const shinAngle = lineAngleToReference(knee, ankle, vertical);
  if (Number.isNaN(trunkLean) || Number.isNaN(shinAngle)) return null;

  return { trunkLean, shinAngle };
}
