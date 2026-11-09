import type { Keypoint } from "@/vision/pose-recorder";

export interface Point2D {
  x: number;
  y: number;
}

/** Converts a normalized keypoint to pixel space of the model input image. */
export function toPixels(
  k: Keypoint,
  imageWidth: number,
  imageHeight: number,
): Point2D {
  return {
    x: k.x * imageWidth,
    y: k.y * imageHeight,
  };
}

/**
 * World vertical in model pixel space when the phone is held upright (portrait).
 * The camera sensor is mounted sideways, so screen up/down maps to the model x axis
 * (verified empirically with the nose test). Replace with a gravity vector from the
 * accelerometer to support landscape setups (e.g. push-ups) and tilted phones.
 */
export const PORTRAIT_VERTICAL: Point2D = { x: 1, y: 0 };

/**
 * Unsigned angle between the line through a and b and the reference direction,
 * in degrees (0..90). Lines have no direction, so a->b equals b->a and the sign
 * of `ref` does not matter. Returns NaN for a zero-length segment or reference.
 */
export function lineAngleToReference(
  a: Point2D,
  b: Point2D,
  ref: Point2D,
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const dot = dx * ref.x + dy * ref.y;
  const cross = dx * ref.y - dy * ref.x;
  // dot² + cross² = |d|²|ref|², so both are 0 only for a zero-length segment or reference.
  if (dot === 0 && cross === 0) return NaN;

  // abs() on both folds the result into 0..90: the line and ref are undirected.
  return (Math.atan2(Math.abs(cross), Math.abs(dot)) * 180) / Math.PI;
}

/**
 * Angle at vertex `b` between segments b→a and b→c, in degrees (0..180).
 * Returns NaN when either segment has zero length.
 */
export function jointAngle(a: Point2D, b: Point2D, c: Point2D): number {
  const baX = a.x - b.x;
  const baY = a.y - b.y;
  const bcX = c.x - b.x;
  const bcY = c.y - b.y;

  const dot = baX * bcX + baY * bcY;
  const cross = baX * bcY - baY * bcX;
  // dot² + cross² = |u|²|v|², so both are 0 only for a zero-length segment.
  if (dot === 0 && cross === 0) return NaN;

  return (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
}
