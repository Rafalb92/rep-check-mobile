import type {
  Keypoint,
  PoseFrame,
  PoseRecording,
} from "../vision/pose-recorder";

// Shared builders for pose-based tests. Lives outside __tests__ because Jest
// treats every file there as a test suite.

export const IMAGE_W = 640;
export const IMAGE_H = 480;

export type KeypointOverrides = Record<number, Partial<Keypoint>>;

/** Builds a 33-keypoint frame; unspecified keypoints are visible at origin. */
export function makeFrame(t: number, overrides: KeypointOverrides): PoseFrame {
  const keypoints: Keypoint[] = Array.from({ length: 33 }, (_, i) => ({
    x: 0,
    y: 0,
    z: 0,
    visibility: 1,
    ...overrides[i],
  }));
  return { t, keypoints };
}

/** Converts a pixel position to normalized coordinates of the IMAGE_W x IMAGE_H image. */
export const norm = (px: number, py: number) => ({
  x: px / IMAGE_W,
  y: py / IMAGE_H,
});

export function makeRecording(frames: PoseFrame[]): PoseRecording {
  return {
    cameraPosition: "back",
    imageWidth: IMAGE_W,
    imageHeight: IMAGE_H,
    startedAt: 0,
    durationMs: frames.at(-1)?.t ?? 0,
    frames,
  };
}

/** BlazePose hip, knee and ankle indices per side. */
export const LEG = {
  left: { hip: 23, knee: 25, ankle: 27 },
  right: { hip: 24, knee: 26, ankle: 28 },
} as const;

const HIP_Y = 100;
const KNEE_Y = 240;
const ANKLE_Y = 380;
const LEG_X = 320;

/**
 * Keypoints for one leg with the knee bent to `angleDeg`.
 * Hip and ankle stay fixed on a vertical line; the knee moves sideways,
 * and the further it goes, the smaller the angle. With half-leg height h,
 * the angle is 180 - 2·atan(dx / h), so dx = h·tan((180 - angle) / 2).
 */
export function legAt(
  side: "left" | "right",
  angleDeg: number,
  visibility = 1,
): KeypointOverrides {
  const halfHeight = KNEE_Y - HIP_Y;
  const dx = halfHeight * Math.tan(((180 - angleDeg) / 2) * (Math.PI / 180));
  const { hip, knee, ankle } = LEG[side];
  return {
    [hip]: { ...norm(LEG_X, HIP_Y), visibility },
    [knee]: { ...norm(LEG_X + dx, KNEE_Y), visibility },
    [ankle]: { ...norm(LEG_X, ANKLE_Y), visibility },
  };
}

/** Overrides that hide one leg (visibility 0), as when it is occluded. */
export function hiddenLeg(side: "left" | "right"): KeypointOverrides {
  const { hip, knee, ankle } = LEG[side];
  return {
    [hip]: { visibility: 0 },
    [knee]: { visibility: 0 },
    [ankle]: { visibility: 0 },
  };
}
