import type { PoseFrame, PoseRecording } from "@/vision/pose-recorder";

import { jointAngle, toPixels } from "./geometry";

export interface KneeAngleSample {
  /** Milliseconds since recording start (copied from the frame). */
  t: number;
  /** Left knee angle in degrees, or null if unreliable/undefined in this frame. */
  left: number | null;
  /** Right knee angle in degrees, or null if unreliable/undefined in this frame. */
  right: number | null;
}

export interface AngleRange {
  min: number;
  max: number;
  /** Number of frames with a valid angle for this side. */
  validFrames: number;
}

/** BlazePose indices of a leg: hip, knee (vertex), ankle. */
type LegIndices = readonly [hip: number, knee: number, ankle: number];

const LEFT_LEG: LegIndices = [23, 25, 27];
const RIGHT_LEG: LegIndices = [24, 26, 28];

export function computeKneeAngles(
  rec: PoseRecording,
  minVisibility = 0.5,
): KneeAngleSample[] {
  const kneeAngle = (frame: PoseFrame, leg: LegIndices): number | null => {
    const [hip, knee, ankle] = leg.map((i) => frame.keypoints[i]);
    if (!hip || !knee || !ankle) return null;
    if ([hip, knee, ankle].some((k) => k.visibility < minVisibility)) {
      return null;
    }

    // Normalized x and y use different scales, so angles are only valid in pixels.
    const angle = jointAngle(
      toPixels(hip, rec.imageWidth, rec.imageHeight),
      toPixels(knee, rec.imageWidth, rec.imageHeight),
      toPixels(ankle, rec.imageWidth, rec.imageHeight),
    );
    return Number.isNaN(angle) ? null : angle;
  };

  return rec.frames.map((frame) => ({
    t: frame.t,
    left: kneeAngle(frame, LEFT_LEG),
    right: kneeAngle(frame, RIGHT_LEG),
  }));
}

/** Min/max angle for one side, skipping frames without a valid angle. */
export function kneeAngleRange(
  samples: readonly KneeAngleSample[],
  side: "left" | "right",
): AngleRange | null {
  let min = Infinity;
  let max = -Infinity;
  let validFrames = 0;

  for (const sample of samples) {
    const angle = sample[side];
    if (angle == null) continue;
    if (angle < min) min = angle;
    if (angle > max) max = angle;
    validFrames += 1;
  }

  return validFrames > 0 ? { min, max, validFrames } : null;
}
