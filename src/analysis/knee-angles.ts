import type { PoseFrame, PoseRecording } from "@/vision/pose-recorder";

import { jointAngle } from "./geometry";
import { keypointPx, SIDE_LANDMARKS, type Side } from "./landmarks";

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

export function computeKneeAngles(
  rec: PoseRecording,
  minVisibility = 0.5,
): KneeAngleSample[] {
  const kneeAngle = (frame: PoseFrame, side: Side): number | null => {
    const lm = SIDE_LANDMARKS[side];
    const px = (i: number) =>
      keypointPx(frame, i, rec.imageWidth, rec.imageHeight, minVisibility);

    const hip = px(lm.hip);
    const knee = px(lm.knee);
    const ankle = px(lm.ankle);
    if (!hip || !knee || !ankle) return null;

    const angle = jointAngle(hip, knee, ankle);
    return Number.isNaN(angle) ? null : angle;
  };

  return rec.frames.map((frame) => ({
    t: frame.t,
    left: kneeAngle(frame, "left"),
    right: kneeAngle(frame, "right"),
  }));
}

/** Min/max angle for one side, skipping frames without a valid angle. */
export function kneeAngleRange(
  samples: readonly KneeAngleSample[],
  side: Side,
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
