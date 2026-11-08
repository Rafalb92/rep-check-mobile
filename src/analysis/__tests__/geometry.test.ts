import { jointAngle, toPixels } from "../geometry";

describe("toPixels", () => {
  it("scales normalized coordinates by image size per axis", () => {
    const p = toPixels({ x: 0.5, y: 0.25, z: 0, visibility: 1 }, 640, 480);
    expect(p).toEqual({ x: 320, y: 120 });
  });
});

describe("jointAngle (vertex at b, result in degrees)", () => {
  const b = { x: 0, y: 0 };

  it("returns 90 for perpendicular segments", () => {
    expect(jointAngle({ x: 1, y: 0 }, b, { x: 0, y: 1 })).toBeCloseTo(90);
  });

  it("returns 180 for a straight line (fully extended joint)", () => {
    expect(jointAngle({ x: 1, y: 0 }, b, { x: -1, y: 0 })).toBeCloseTo(180);
  });

  it("returns 0 when both segments point the same way", () => {
    expect(jointAngle({ x: 1, y: 0 }, b, { x: 2, y: 0 })).toBeCloseTo(0);
  });

  it("returns 45 for a diagonal", () => {
    expect(jointAngle({ x: 1, y: 1 }, b, { x: 1, y: 0 })).toBeCloseTo(45);
  });

  it("does not depend on segment length", () => {
    expect(jointAngle({ x: 50, y: 0 }, b, { x: 0, y: 3 })).toBeCloseTo(90);
  });

  it("is symmetric: swapping a and c gives the same angle", () => {
    const a = { x: 3, y: 1 };
    const c = { x: -2, y: 4 };
    expect(jointAngle(a, b, c)).toBeCloseTo(jointAngle(c, b, a));
  });

  it("never returns NaN for nearly collinear points (float rounding)", () => {
    const angle = jointAngle({ x: 1, y: 1e-9 }, b, { x: -1, y: -1e-9 });
    expect(Number.isNaN(angle)).toBe(false);
    expect(angle).toBeCloseTo(180);
  });

  it("returns NaN when a segment has zero length (undefined angle)", () => {
    expect(jointAngle(b, b, { x: 1, y: 0 })).toBeNaN();
  });
});
