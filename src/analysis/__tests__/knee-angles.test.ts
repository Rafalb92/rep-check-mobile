import type {
    Keypoint,
    PoseFrame,
    PoseRecording,
} from "@/vision/pose-recorder";

import { computeKneeAngles } from "../knee-angles";

const IMAGE_W = 640;
const IMAGE_H = 480;

/** Builds a 33-keypoint frame; unspecified keypoints are visible at origin. */
function makeFrame(
  t: number,
  overrides: Record<number, Partial<Keypoint>>,
): PoseFrame {
  const keypoints: Keypoint[] = Array.from({ length: 33 }, (_, i) => ({
    x: 0,
    y: 0,
    z: 0,
    visibility: 1,
    ...overrides[i],
  }));
  return { t, keypoints };
}

/** Converts a pixel position to normalized coordinates of the 640x480 image. */
const norm = (px: number, py: number) => ({ x: px / IMAGE_W, y: py / IMAGE_H });

function makeRecording(frames: PoseFrame[]): PoseRecording {
  return {
    cameraPosition: "back",
    imageWidth: IMAGE_W,
    imageHeight: IMAGE_H,
    startedAt: 0,
    durationMs: frames.at(-1)?.t ?? 0,
    frames,
  };
}

// Knee at (320, 240) px; hip and ankle on diagonals -> exactly 90° in PIXEL space.
// In raw normalized space the same points form ~74°, which is the aspect-ratio bug.
const LEFT_90 = {
  23: norm(220, 140), // left hip
  25: norm(320, 240), // left knee (vertex)
  27: norm(420, 140), // left ankle
};

describe("computeKneeAngles", () => {
  it("measures the angle in pixel space, not normalized space", () => {
    const [sample] = computeKneeAngles(makeRecording([makeFrame(0, LEFT_90)]));
    expect(sample.left).toBeCloseTo(90, 1);
  });

  it("computes the right knee from indices 24/26/28 independently", () => {
    const frame = makeFrame(0, {
      24: norm(320, 100), // right hip, straight above the knee
      26: norm(320, 240), // right knee
      28: norm(320, 380), // right ankle, straight below
    });
    const [sample] = computeKneeAngles(makeRecording([frame]));
    expect(sample.right).toBeCloseTo(180, 1);
  });

  it("returns null for a side when any of its three keypoints is poorly visible", () => {
    const frame = makeFrame(0, {
      ...LEFT_90,
      27: { ...norm(420, 140), visibility: 0.2 }, // occluded left ankle
    });
    const [sample] = computeKneeAngles(makeRecording([frame]), 0.5);
    expect(sample.left).toBeNull();
  });

  it("returns null instead of NaN when the angle is undefined", () => {
    const frame = makeFrame(0, {
      23: norm(320, 240),
      25: norm(320, 240), // hip == knee -> zero-length segment
      27: norm(420, 140),
    });
    const [sample] = computeKneeAngles(makeRecording([frame]));
    expect(sample.left).toBeNull();
  });

  it("returns one sample per frame and preserves timestamps", () => {
    const rec = makeRecording([
      makeFrame(0, LEFT_90),
      makeFrame(33.4, LEFT_90),
      makeFrame(71.9, LEFT_90), // uneven spacing, as on a real device
    ]);
    const samples = computeKneeAngles(rec);
    expect(samples.map((s) => s.t)).toEqual([0, 33.4, 71.9]);
  });
});
