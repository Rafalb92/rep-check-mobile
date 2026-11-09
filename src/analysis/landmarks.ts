import type { PoseFrame } from "@/vision/pose-recorder";

import { toPixels, type Point2D } from "./geometry";

export type Side = "left" | "right";

/** BlazePose indices of the landmarks used by the analysis, per body side. */
export const SIDE_LANDMARKS = {
  left: { shoulder: 11, hip: 23, knee: 25, ankle: 27, heel: 29, footIndex: 31 },
  right: {
    shoulder: 12,
    hip: 24,
    knee: 26,
    ankle: 28,
    heel: 30,
    footIndex: 32,
  },
} as const;

/**
 * Landmark position in model pixel space, or null if missing or below `minVisibility`.
 * Normalized x and y use different scales, so geometry is only valid in pixels.
 */
export function keypointPx(
  frame: PoseFrame,
  index: number,
  imageWidth: number,
  imageHeight: number,
  minVisibility: number,
): Point2D | null {
  const k = frame.keypoints[index];
  if (!k || k.visibility < minVisibility) return null;
  return toPixels(k, imageWidth, imageHeight);
}
