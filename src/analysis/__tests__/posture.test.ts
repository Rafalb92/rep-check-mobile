import type { Keypoint } from "@/vision/pose-recorder";

import { makeFrame } from "../../test-utils/pose-fixtures";
import { postureAt } from "../posture";

const IMAGE_W = 640;
const IMAGE_H = 480;

/** Pixel position in the 640x480 model image -> normalized keypoint fields. */
const px = (x: number, y: number): Partial<Keypoint> => ({
  x: x / IMAGE_W,
  y: y / IMAGE_H,
  visibility: 1,
});

// Reminder: in model pixel space the world vertical is the X axis.
// "Upright" therefore means two points differ only in x.
const UPRIGHT_LEFT = {
  11: px(200, 240), // left shoulder
  23: px(400, 240), // left hip, directly "below" the shoulder
  25: px(500, 240), // left knee
  27: px(600, 240), // left ankle, vertical shin
};

describe("postureAt", () => {
  it("returns zero lean for an upright trunk and a vertical shin", () => {
    const posture = postureAt(
      makeFrame(0, UPRIGHT_LEFT),
      "left",
      IMAGE_W,
      IMAGE_H,
    );
    expect(posture?.trunkLean).toBeCloseTo(0);
    expect(posture?.shinAngle).toBeCloseTo(0);
  });

  it("measures trunk lean in pixel space (45 deg, not ~53 deg from normalized coords)", () => {
    const frame = makeFrame(0, {
      ...UPRIGHT_LEFT,
      11: px(300, 340), // shoulder 100 px "up" and 100 px forward of the hip
    });
    expect(postureAt(frame, "left", IMAGE_W, IMAGE_H)?.trunkLean).toBeCloseTo(
      45,
      1,
    );
  });

  it("measures shin angle from vertical", () => {
    const forward = 100 * Math.tan((30 * Math.PI) / 180); // 30 deg forward knee travel
    const frame = makeFrame(0, {
      ...UPRIGHT_LEFT,
      25: px(500, 240 + forward), // knee moved forward, ankle stays
    });
    expect(postureAt(frame, "left", IMAGE_W, IMAGE_H)?.shinAngle).toBeCloseTo(
      30,
      1,
    );
  });

  it("uses the right-side indices 12/24/26/28 for the right side", () => {
    const frame = makeFrame(0, {
      12: px(300, 340), // right shoulder
      24: px(400, 240), // right hip
      26: px(500, 240), // right knee
      28: px(600, 240), // right ankle
    });
    const posture = postureAt(frame, "right", IMAGE_W, IMAGE_H);
    expect(posture?.trunkLean).toBeCloseTo(45, 1);
    expect(posture?.shinAngle).toBeCloseTo(0);
  });

  it("returns null when any of the four keypoints is poorly visible", () => {
    const frame = makeFrame(0, {
      ...UPRIGHT_LEFT,
      11: { ...px(200, 240), visibility: 0.2 }, // occluded shoulder
    });
    expect(
      postureAt(frame, "left", IMAGE_W, IMAGE_H, undefined, 0.5),
    ).toBeNull();
  });

  it("returns null when a keypoint is missing from the frame", () => {
    const frame = makeFrame(0, UPRIGHT_LEFT);
    frame.keypoints = frame.keypoints.slice(0, 26); // no left ankle (27)
    expect(postureAt(frame, "left", IMAGE_W, IMAGE_H)).toBeNull();
  });

  it("returns null instead of NaN for a zero-length segment", () => {
    const frame = makeFrame(0, {
      ...UPRIGHT_LEFT,
      27: px(500, 240), // ankle == knee
    });
    expect(postureAt(frame, "left", IMAGE_W, IMAGE_H)).toBeNull();
  });

  it("does not depend on lean direction (forward and backward give the same angle)", () => {
    const frame = makeFrame(0, {
      ...UPRIGHT_LEFT,
      11: px(300, 140), // shoulder leaning the other way
    });
    expect(postureAt(frame, "left", IMAGE_W, IMAGE_H)?.trunkLean).toBeCloseTo(
      45,
      1,
    );
  });

  it("accepts a custom vertical (e.g. from the accelerometer)", () => {
    // Phone lying in landscape: world vertical is the Y axis.
    // The same upright pose from the first test now reads as fully horizontal.
    const posture = postureAt(
      makeFrame(0, UPRIGHT_LEFT),
      "left",
      IMAGE_W,
      IMAGE_H,
      { x: 0, y: 1 },
    );
    expect(posture?.trunkLean).toBeCloseTo(90);
  });
});
