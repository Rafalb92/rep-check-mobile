import type { Keypoint, PoseFrame } from "@/vision/pose-recorder";

import { makeFrame, makeRecording } from "../../test-utils/pose-fixtures";
import { segmentProportions } from "../proportions";
import type { AngleSample } from "../rep-detection";

const IMAGE_W = 640;
const IMAGE_H = 480;

const px = (x: number, y: number, visibility = 1): Partial<Keypoint> => ({
  x: x / IMAGE_W,
  y: y / IMAGE_H,
  visibility,
});

// Standing, side view. World vertical = model x axis, so segments run along x.
// torso 200 px, femur 160 px, tibia 140 px
// -> femur/tibia = 160/140 ≈ 1.143, torso/femur = 200/160 = 1.25
function standingFrame(
  t: number,
  overrides: Record<number, Partial<Keypoint>> = {},
): PoseFrame {
  return makeFrame(t, {
    11: px(100, 240), // left shoulder
    23: px(300, 240), // left hip
    25: px(460, 240), // left knee
    27: px(600, 240), // left ankle
    ...overrides,
  });
}

// Bent frame with foreshortened, misleading segment lengths
function bentFrame(t: number): PoseFrame {
  return makeFrame(t, {
    11: px(200, 300),
    23: px(300, 240),
    25: px(340, 330), // short "femur"
    27: px(450, 300),
  });
}

const angles = (values: number[]): AngleSample[] =>
  values.map((angle, i) => ({ t: i * 33, angle }));

describe("segmentProportions", () => {
  it("measures femur/tibia and torso/femur from standing frames", () => {
    const frames = Array.from({ length: 10 }, (_, i) => standingFrame(i * 33));
    const result = segmentProportions(
      makeRecording(frames),
      "left",
      angles(Array(10).fill(180)),
    );

    expect(result?.femurTibiaRatio).toBeCloseTo(160 / 140, 3);
    expect(result?.torsoFemurRatio).toBeCloseTo(200 / 160, 3);
    expect(result?.standingFrames).toBe(10);
  });

  it("ignores bent frames, where segments are foreshortened", () => {
    const frames = [
      ...Array.from({ length: 10 }, (_, i) => standingFrame(i * 33)),
      ...Array.from({ length: 10 }, (_, i) => bentFrame((10 + i) * 33)),
    ];
    const series = angles([...Array(10).fill(180), ...Array(10).fill(90)]);
    const result = segmentProportions(makeRecording(frames), "left", series);

    expect(result?.femurTibiaRatio).toBeCloseTo(160 / 140, 3);
    expect(result?.standingFrames).toBe(10);
  });

  it("uses the median, so one bad standing frame does not shift the result", () => {
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => standingFrame(i * 33)),
      standingFrame(9 * 33, { 27: px(620, 380) }), // mis-detected ankle
    ];
    const result = segmentProportions(
      makeRecording(frames),
      "left",
      angles(Array(10).fill(178)),
    );

    expect(result?.femurTibiaRatio).toBeCloseTo(160 / 140, 3);
  });

  it("skips standing frames where a required landmark is not visible", () => {
    const frames = [
      ...Array.from({ length: 8 }, (_, i) => standingFrame(i * 33)),
      standingFrame(8 * 33, { 11: px(100, 240, 0.1) }), // occluded shoulder
      standingFrame(9 * 33, { 27: px(600, 240, 0.1) }), // occluded ankle
    ];
    const result = segmentProportions(
      makeRecording(frames),
      "left",
      angles(Array(10).fill(180)),
    );

    expect(result?.standingFrames).toBe(8);
  });

  it("returns null when there are too few usable standing frames", () => {
    const frames = Array.from({ length: 3 }, (_, i) => standingFrame(i * 33));
    const result = segmentProportions(
      makeRecording(frames),
      "left",
      angles([180, 180, 180]),
      {
        minStandingFrames: 5,
      },
    );

    expect(result).toBeNull();
  });
});
